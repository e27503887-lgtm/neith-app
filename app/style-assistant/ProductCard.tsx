"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Info, Plus } from "lucide-react";
import type { AssistantProduct } from "./products";

/**
 * Asistan kanvasındaki ürün kartı.
 *
 * Kart tek bir Link DEĞİL: içinde "Hızlı Ekle" butonu ve ipucu tetikleyicisi
 * var. `<a>` içine `<button>` yuvalamak geçersiz HTML olurdu, o yüzden
 * tıklama hedefi yalnızca görsel + başlık; aksiyonlar kardeş elemanlar.
 */
export default function ProductCard({
  product,
  aiReasoning,
  onQuickAdd,
}: {
  product: AssistantProduct;
  aiReasoning?: string;
  onQuickAdd?: (id: string) => void;
}) {
  const [tipOpen, setTipOpen] = useState(false);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/6 bg-white/4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6">
      <div className="relative aspect-[3/4] overflow-hidden">
        <Link href={`/product/${product.id}`} className="block h-full w-full">
          <Image
            src={product.image_url}
            alt={product.title}
            fill
            sizes="(min-width: 1024px) 20vw, (min-width: 768px) 30vw, 45vw"
            className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out group-hover:brightness-100"
          />
        </Link>

        <span className="pointer-events-none absolute left-2 top-2 rounded-lg bg-gradient-to-r from-primary to-indigo-400 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-ink">
          AI Match
        </span>

        {aiReasoning && (
          <div className="absolute right-2 top-2">
            <button
              type="button"
              aria-label="Bu parça neden seçildi?"
              aria-expanded={tipOpen}
              onClick={() => setTipOpen((v) => !v)}
              onBlur={() => setTipOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-black/50 text-fg backdrop-blur-md transition-colors duration-150 hover:border-white/16"
            >
              <Info size={14} strokeWidth={1.75} aria-hidden />
            </button>

            {/* İpucu: hover değil tıklama ile açılır — dokunmatik cihazlarda
                hover diye bir şey yok, salt-hover ipucu erişilemez olurdu. */}
            {tipOpen && (
              <p
                role="tooltip"
                className="animate-fade-in absolute right-0 top-10 z-20 w-56 rounded-xl border border-white/10 bg-canvas-raised/95 p-3 text-xs leading-relaxed text-fg-body backdrop-blur-xl"
              >
                {aiReasoning}
              </p>
            )}
          </div>
        )}

        {/* Hızlı Ekle: hover'da belirir, ama klavyeyle odaklanınca da görünür
            (focus-within) — aksi halde yalnızca fare kullanıcılarına açık olurdu. */}
        {onQuickAdd && (
          <div className="absolute inset-x-2 bottom-2 opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              type="button"
              onClick={() => onQuickAdd(product.id)}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-xs font-medium text-primary-ink transition-colors duration-150 hover:bg-primary-hover"
            >
              <Plus size={14} strokeWidth={2} aria-hidden />
              Hızlı Ekle
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        {product.username && (
          <p className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
            @{product.username}
          </p>
        )}
        <Link
          href={`/product/${product.id}`}
          className="truncate text-sm leading-snug tracking-[-0.011em] text-fg transition-colors duration-150 hover:text-primary"
        >
          {product.title}
        </Link>
        <p data-numeric className="mt-auto pt-1 text-sm font-semibold text-fg">
          {product.price.toLocaleString("tr-TR")} ₺
        </p>
      </div>
    </article>
  );
}
