"use client";

// "Senin Bedenin" kartı (Faz 4, Aşama 3) — Kumaş & Kalıp kartının ÜSTÜNDE.
// Beden KARARI deterministik kuraldan (lib/ai/size-advisor); açıklama cümlesi
// /api/size-advice'tan (LLM, anonim). Pasaport kullanıcının kendi verisi (RLS).
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../utils/supabase";
import { loadPassport } from "@/lib/bodyPassport";
import { recommendSize, type ReviewSignal, type SizeRecommendation } from "@/lib/ai/size-advisor";
import type { CompositionEntry } from "@/lib/fabricComposition";

type FitFeedback = {
  size_signal?: string;
  size_ratio?: number;
  sample_count?: number;
} | null;

export type SizeAdvisorProduct = {
  id: string;
  category: string | null;
  fit: string | null;
  stretch_level: number | null;
  fabric_composition: CompositionEntry[] | null;
  fit_feedback: FitFeedback;
};

const SIGNAL_LABEL: Record<string, string> = {
  buyuk: "büyük",
  kucuk: "küçük",
  tam: "tam",
  karisik: "karışık",
};

const CONFIDENCE_LABEL: Record<string, string> = {
  yuksek: "yüksek güven",
  orta: "orta güven",
  dusuk: "düşük güven",
};

export default function SizeAdvisorCard({ product }: { product: SizeAdvisorProduct }) {
  const [rec, setRec] = useState<SizeRecommendation | null>(null);
  const [sentence, setSentence] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  const review: ReviewSignal =
    product.fit_feedback && typeof product.fit_feedback.size_ratio === "number"
      ? {
          size_signal:
            (product.fit_feedback.size_signal as "buyuk" | "kucuk" | "tam" | "karisik") ??
            "karisik",
          size_ratio: product.fit_feedback.size_ratio,
          sample_count: product.fit_feedback.sample_count ?? 0,
        }
      : null;

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (cancelled) return;

      if (!user) {
        setLoggedIn(false);
        setRec(recommendSize(null, product, review));
        return;
      }
      setLoggedIn(true);

      const passport = await loadPassport(user.id);
      if (cancelled) return;

      const result = recommendSize(passport, product, review);
      setRec(result);

      if (result.status !== "ok") return;

      // Öneriyi logla (model iyileştirme ölçümü).
      supabase.from("size_recommendations").insert({
        user_id: user.id,
        product_id: product.id,
        recommended_size: result.recommendedSize,
        confidence: result.confidence,
      });

      // Açıklama cümlesini anonim olarak iste.
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) return;

      try {
        const res = await fetch("/api/size-advice", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            recommendedSize: result.recommendedSize,
            productFit: product.fit,
            stretchLevel: product.stretch_level,
            fabric: (product.fabric_composition ?? []).map(
              (c) => `${c.material} %${c.percent}`,
            ),
            fitPreference: passport?.fit_preference ?? null,
            anchorText: result.anchorText,
            reviewSignal: review
              ? { size_signal: review.size_signal, ratio: review.size_ratio }
              : null,
          }),
        });
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (!cancelled && json?.sentence) setSentence(json.sentence as string);
      } catch {
        /* sessiz — kart yine de öneriyi gösterir */
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  if (!rec || rec.status === "skip") return null;

  const showReviewLine = review && review.sample_count >= 5;
  const reviewLine = showReviewLine ? (
    <p className="mt-4 text-sm text-gray-600">
      🗣 Yorumcuların %{Math.round(review!.size_ratio * 100)}&apos;ı kalıbı{" "}
      {SIGNAL_LABEL[review!.size_signal] ?? review!.size_signal} buluyor
    </p>
  ) : null;

  return (
    <div className="bg-surface border border-neutral-200 p-6 md:p-8">
      <h2 className="text-lg font-bold tracking-tight mb-4">Senin Bedenin</h2>

      {rec.status === "ok" && (
        <>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-primary">{rec.recommendedSize}</span>
            <span className="text-xs uppercase tracking-wide text-gray-500">
              {CONFIDENCE_LABEL[rec.confidence]}
            </span>
          </div>
          <p className="mt-3 text-sm text-gray-700 leading-6">
            {sentence ?? "Sana en uygun bedeni hesapladık."}
          </p>
          {rec.confidence === "dusuk" && (
            <p className="mt-3 text-sm">
              <Link href="/profile/beden-pasaportu" className="text-primary hover:underline">
                Pasaportuna referans giysi eklersen önerim netleşir →
              </Link>
            </p>
          )}
        </>
      )}

      {rec.status === "need_more" && (
        <p className="text-sm">
          <Link href="/profile/beden-pasaportu" className="text-primary hover:underline">
            Pasaportuna referans giysi eklersen sana özel beden önerelim →
          </Link>
        </p>
      )}

      {rec.status === "no_passport" && (
        <p className="text-sm text-gray-700">
          Sana özel beden önerisi için{" "}
          <Link href="/profile/beden-pasaportu" className="text-primary hover:underline">
            {loggedIn === false ? "giriş yap ve Beden Pasaportu oluştur" : "Beden Pasaportu oluştur"}
          </Link>
          .
        </p>
      )}

      {reviewLine}
    </div>
  );
}
