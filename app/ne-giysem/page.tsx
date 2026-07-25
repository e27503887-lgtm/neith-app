"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../utils/supabase";
import OccasionStep, { type OutfitRequestPayload } from "./OccasionStep";
import ResultStep, { type ResultOutfit } from "./ResultStep";

export default function NeGiysemPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const [loading, setLoading] = useState(false);
  const [outfits, setOutfits] = useState<ResultOutfit[] | null>(null);
  const [requestId, setRequestId] = useState<number | string | null>(null);
  const [wardrobeEmpty, setWardrobeEmpty] = useState(false);
  const [error, setError] = useState<"rate_limit" | "generic" | null>(null);
  const [lastPayload, setLastPayload] = useState<OutfitRequestPayload | null>(null);
  // Dolabım'dan "bu parçayla ne giyerim?" ile gelindiyse zorunlu parça.
  const [lockedItemIds, setLockedItemIds] = useState<string[]>([]);

  useEffect(() => {
    const lock = new URLSearchParams(window.location.search).get("lock");
    if (lock) setLockedItemIds([lock]);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.push("/login");
        return;
      }
      setToken(data.session.access_token);
      setChecking(false);
    });
  }, [router]);

  async function generate(payload: OutfitRequestPayload) {
    if (!token) return;
    setLoading(true);
    setError(null);
    setLastPayload(payload);
    try {
      const res = await fetch("/api/outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...payload, lockedItemIds }),
      });
      if (res.status === 429) {
        setError("rate_limit");
        return;
      }
      if (!res.ok) {
        setError("generic");
        return;
      }
      const data = await res.json();
      setOutfits(data.outfits as ResultOutfit[]);
      setRequestId(data.request_id ?? null);
      setWardrobeEmpty(data.wardrobe_empty === true);
    } catch {
      setError("generic");
    } finally {
      setLoading(false);
    }
  }

  if (checking || !token) return null;

  return (
    <main className="min-h-screen bg-paper pt-24 pb-24 px-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <p className="text-xs uppercase tracking-[0.24em] text-neutral-500 mb-2">Neith Stil</p>
          <h1 className="font-serif text-4xl tracking-tight text-ink">Ne Giysem?</h1>
        </div>

        {error === "rate_limit" ? (
          <div className="bg-surface border border-neutral-200 p-8 text-center flex flex-col items-center gap-4">
            <p className="text-ink">Bugünlük stil hakkın doldu, yarın devam ✨</p>
            <Link href="/outfits" className="btn-primary">
              Kombinlere göz at
            </Link>
          </div>
        ) : loading ? (
          <LoadingState />
        ) : outfits ? (
          <ResultStep
            outfits={outfits}
            regenerating={loading}
            wardrobeEmpty={wardrobeEmpty}
            token={token}
            requestId={requestId}
            onRegenerate={() => lastPayload && generate(lastPayload)}
          />
        ) : (
          <>
            {lockedItemIds.length > 0 && (
              <p className="mb-4 text-xs text-primary bg-dark-2 border border-primary/40 rounded-md px-3 py-2">
                Dolabından seçtiğin parça her kombinde yer alacak.
              </p>
            )}
            <OccasionStep token={token} submitting={loading} onSubmit={generate} />
          </>
        )}

        {error === "generic" && (
          <p className="mt-4 text-sm text-red-500">Bir şeyler ters gitti, tekrar dener misin?</p>
        )}
      </div>
    </main>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-primary">Stilini düşünüyorum...</p>
      <div className="flex gap-4 overflow-hidden">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="shrink-0 w-[85vw] max-w-sm h-96 bg-dark-2 border border-dark-3 animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
