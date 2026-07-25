"use client";

import { useState } from "react";
import Image from "next/image";
import { RotateCcw, Bookmark, ShoppingBag, Check } from "lucide-react";
import { supabase } from "../utils/supabase";
import { notifyCartUpdated } from "../utils/cart";

export type ResultItem = {
  source: "wardrobe" | "marketplace";
  role: string;
  id: string;
  title: string;
  image_url: string | null;
  price: number | null;
};

export type ResultOutfit = {
  title: string;
  reasoning_tr: string;
  weather_note_tr: string | null;
  missing_roles: string[];
  items: ResultItem[];
};

async function sendFeedback(token: string | null, requestId: number | string | null, type: "save" | "cart") {
  if (!token || requestId == null) return;
  try {
    await fetch("/api/outfit/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ request_id: requestId, type }),
    });
  } catch {
    // Analitik best-effort — kullanıcı akışını etkilemez.
  }
}

export default function ResultStep({
  outfits,
  onRegenerate,
  regenerating,
  wardrobeEmpty = false,
  token = null,
  requestId = null,
}: {
  outfits: ResultOutfit[];
  onRegenerate: () => void;
  regenerating: boolean;
  wardrobeEmpty?: boolean;
  token?: string | null;
  requestId?: number | string | null;
}) {
  return (
    <div className="flex flex-col gap-6">
      {wardrobeEmpty && (
        <p className="text-xs text-gray-500 bg-dark-2 border border-dark-3 rounded-md px-3 py-2">
          Dolabına parça ekledikçe önerilerim sana özelleşir.
        </p>
      )}
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl text-ink">Senin için 3 kombin</h2>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={regenerating}
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wide text-gray-400 hover:text-primary transition-colors disabled:opacity-50"
        >
          <RotateCcw size={14} /> Yenile
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory -mx-6 px-6 pb-2">
        {outfits.map((outfit, i) => (
          <OutfitCard key={i} outfit={outfit} token={token} requestId={requestId} />
        ))}
      </div>
    </div>
  );
}

function OutfitCard({
  outfit,
  token,
  requestId,
}: {
  outfit: ResultOutfit;
  token: string | null;
  requestId: number | string | null;
}) {
  const [cartDone, setCartDone] = useState(false);
  const [saved, setSaved] = useState(false);
  const marketItems = outfit.items.filter((it) => it.source === "marketplace");

  async function addToCart(productId: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data: existing } = await supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("user_id", user.id)
      .eq("product_id", productId)
      .maybeSingle();
    if (existing) {
      await supabase
        .from("cart_items")
        .update({ quantity: existing.quantity + 1 })
        .eq("id", existing.id);
    } else {
      await supabase.from("cart_items").insert([{ user_id: user.id, product_id: productId, quantity: 1 }]);
    }
    notifyCartUpdated();
  }

  async function addMissingToCart() {
    for (const it of marketItems) await addToCart(it.id);
    void sendFeedback(token, requestId, "cart");
    setCartDone(true);
    setTimeout(() => setCartDone(false), 1500);
  }

  async function saveOutfit() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const cover = outfit.items.find((it) => it.image_url)?.image_url ?? null;
    await supabase.from("personal_outfits").insert([
      {
        user_id: user.id,
        photo_url: cover,
        note: `${outfit.title} — ${outfit.reasoning_tr}`.slice(0, 500),
        compatibility_score: null,
      },
    ]);
    void sendFeedback(token, requestId, "save");
    setSaved(true);
  }

  return (
    <article className="snap-start shrink-0 w-[85vw] max-w-sm bg-surface border border-neutral-200 flex flex-col">
      <div className="p-4 flex flex-col gap-3">
        {outfit.weather_note_tr && (
          <p className="text-xs text-primary">☂ {outfit.weather_note_tr}</p>
        )}
        <h3 className="text-base font-semibold text-ink">{outfit.title}</h3>

        <div className="flex flex-col gap-3">
          {outfit.items.map((it) => (
            <div key={`${it.source}:${it.id}`} className="flex items-center gap-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden border border-neutral-200 bg-dark-2">
                {it.image_url ? (
                  <Image src={it.image_url} alt={it.title} fill sizes="64px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-ink truncate">{it.title}</p>
                <p className="text-[11px] uppercase tracking-wide text-gray-500">{it.role}</p>
                {it.source === "wardrobe" ? (
                  <span className="inline-block mt-1 text-[10px] uppercase tracking-wide text-dark bg-primary px-2 py-0.5">
                    Dolabından
                  </span>
                ) : (
                  <div className="mt-1 flex items-center gap-2">
                    {it.price != null && (
                      <span className="text-sm font-semibold text-accent-yellow">
                        {it.price.toLocaleString("tr-TR")} ₺
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => addToCart(it.id)}
                      className="text-[10px] uppercase tracking-wide border border-neutral-300 text-gray-600 px-2 py-0.5 hover:border-primary hover:text-ink transition-colors"
                    >
                      Sepete ekle
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {outfit.missing_roles.length > 0 && (
          <p className="text-[11px] text-gray-500">
            Bu roller için öneri bulunamadı: {outfit.missing_roles.join(", ")}
          </p>
        )}

        <p className="text-xs text-gray-600 leading-relaxed">{outfit.reasoning_tr}</p>
      </div>

      <div className="mt-auto flex flex-col gap-2 border-t border-neutral-200 p-4">
        {marketItems.length > 0 && (
          <button
            type="button"
            onClick={addMissingToCart}
            className="btn-primary w-full inline-flex items-center justify-center gap-1.5"
          >
            {cartDone ? <Check size={15} /> : <ShoppingBag size={15} />}
            {cartDone ? "Sepete eklendi" : "Eksikleri sepete ekle"}
          </button>
        )}
        <button
          type="button"
          onClick={saveOutfit}
          disabled={saved}
          className="w-full inline-flex items-center justify-center gap-1.5 border border-neutral-300 text-gray-300 text-xs uppercase tracking-wide px-3 py-2.5 hover:border-primary hover:text-ink transition-colors disabled:opacity-60"
        >
          {saved ? <Check size={14} /> : <Bookmark size={14} />}
          {saved ? "Kaydedildi" : "Bu kombini kaydet"}
        </button>
      </div>
    </article>
  );
}
