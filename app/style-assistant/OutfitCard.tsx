"use client";

import { ShoppingBag } from "lucide-react";
import Button from "../components/ui/Button";
import ProductCard from "./ProductCard";
import type { AssistantProduct } from "./products";

/**
 * Tek bir kombin önerisi: başlık + açıklama, 2x2 ürün ızgarası, alt CTA.
 *
 * Akış sırasında kısmi veriyle çağrılabilir — `title` gelmiş ama `productIds`
 * henüz gelmemiş olabilir. Bu yüzden her alan ayrı ayrı korunuyor ve ürünler
 * çözülene kadar yerlerinde iskelet duruyor; kart hiçbir aşamada boş
 * görünmüyor ve yükseklik atlaması (CLS) yapmıyor.
 */
export default function OutfitCard({
  title,
  description,
  aiReasoning,
  products,
  expectedCount,
  onAddLook,
}: {
  title?: string;
  description?: string;
  aiReasoning?: string;
  products: AssistantProduct[];
  /** Modelin bildirdiği parça sayısı — ürünler çözülmeden iskelet sayısı için. */
  expectedCount: number;
  onAddLook?: (ids: string[]) => void;
}) {
  const pending = Math.max(0, expectedCount - products.length);

  return (
    <article className="rounded-2xl border border-white/6 bg-white/4 p-5 md:p-6">
      <header className="mb-5">
        {title ? (
          <h3 className="text-h3">{title}</h3>
        ) : (
          <div className="skeleton h-6 w-48" />
        )}
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">{description}</p>
        ) : (
          <div className="skeleton mt-3 h-4 w-full max-w-md" />
        )}
      </header>

      <div className="grid grid-cols-2 gap-3 md:gap-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} aiReasoning={aiReasoning} />
        ))}
        {Array.from({ length: pending }).map((_, i) => (
          <div key={`pending-${i}`} className="skeleton aspect-[3/4] rounded-2xl" />
        ))}
      </div>

      {aiReasoning && (
        <p className="mt-5 border-t border-white/6 pt-4 text-sm leading-relaxed text-fg-muted">
          <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
            Neden
          </span>
          {aiReasoning}
        </p>
      )}

      <Button
        variant="primary"
        className="mt-5 w-full"
        disabled={products.length === 0}
        onClick={() => onAddLook?.(products.map((p) => p.id))}
      >
        <ShoppingBag size={16} strokeWidth={1.75} aria-hidden />
        Kombini Sepete Ekle
      </Button>
    </article>
  );
}
