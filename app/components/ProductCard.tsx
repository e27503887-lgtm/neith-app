"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import LikeButton from "./LikeButton";
import SaveButton from "./SaveButton";
import BrandBadge from "./BrandBadge";
import SellerRating from "./SellerRating";
import ModestBadge from "./product/fabric/ModestBadge";
import { supabase } from "../utils/supabase";
import { notifyCartUpdated } from "../utils/cart";

type Product = {
  id: number | string;
  title: string;
  price: number;
  image_url: string;
  username: string;
  avatar_url?: string | null;
  comment_count?: number;
  account_type?: string | null;
  seller_type?: string | null;
  user_id?: string | null;
  modest_score?: number | null;
};

export default function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const [showToast, setShowToast] = useState(false);
  const [buttonLabel, setButtonLabel] = useState("Sepete Ekle");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  async function handleCartClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (product.seller_type !== "brand") {
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id ?? null;
    if (!uid) {
      router.push("/login");
      return;
    }

    const { data: existing } = await supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("user_id", uid)
      .eq("product_id", product.id)
      .maybeSingle();

    if (existing) {
      await supabase.from("cart_items").update({ quantity: existing.quantity + 1 }).eq("id", existing.id);
    } else {
      await supabase.from("cart_items").insert([{ user_id: uid, product_id: product.id, quantity: 1 }]);
    }

    setShowToast(true);
    setButtonLabel("Eklendi ✓");
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setShowToast(false);
      setButtonLabel("Sepete Ekle");
    }, 200);
    notifyCartUpdated();
  }

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-white/6 bg-white/4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6">
      <div className="relative">
        <Link href={`/product/${product.id}`} className="block">
          <div className="relative aspect-[4/5] overflow-hidden sm:aspect-[3/4]">
            <Image
              src={product.image_url}
              alt={product.title}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              priority={priority}
              /* Yaylanma/ölçek yok: hover'da yalnızca parlaklık yükselir.
                 Transform tetiklemediği için mobil scroll'da jank üretmez. */
              className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out group-hover:brightness-100"
            />
          </div>

          <div className="px-4 pt-4">
            <h2 className="line-clamp-2 text-sm leading-snug tracking-[-0.011em] text-fg">
              {product.title}
            </h2>
          </div>
        </Link>

        {/* Satıcı satırı ürün link'inin DIŞINDA durur: `<a>` içinde `<a>`
            geçersiz HTML'dir ve her yüklemede hydration hatası veriyordu. */}
        <Link
          href={`/profile/${product.username}`}
          className="mx-4 mt-2 mb-3 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle transition-colors duration-150 hover:text-fg-muted"
        >
          <span className="truncate">@{product.username}</span>
          {product.account_type === "brand" && <BrandBadge />}
          {product.user_id && <SellerRating sellerId={product.user_id} className="ml-1" />}
        </Link>

        {product.modest_score != null && product.modest_score >= 4 && (
          <div className="pointer-events-none absolute left-3 top-3">
            <ModestBadge score={product.modest_score} />
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-end gap-1.5 p-2.5">
          <div onClick={(event) => event.stopPropagation()}>
            <LikeButton
              productId={product.id}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-black/50 p-0 text-fg backdrop-blur-md transition-colors duration-150 hover:border-white/16 hover:bg-black/70"
              showCount={false}
              iconSize={17}
            />
          </div>
          <div onClick={(event) => event.stopPropagation()}>
            <SaveButton
              productId={product.id}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-black/50 p-0 text-fg backdrop-blur-md transition-colors duration-150 hover:border-white/16 hover:bg-black/70"
            />
          </div>
        </div>

        {/* Fiyat veridir, dönüşüm hedefi değil — aksan rengi almaz.
            Tabular rakamlar kart ızgarasında fiyatları dikey hizalar. */}
        <div className="flex items-center justify-between gap-3 border-t border-white/6 px-4 pb-4 pt-3">
          <p data-numeric className="text-lg font-semibold tracking-[-0.02em] text-fg">
            {product.price.toLocaleString("tr-TR")} ₺
          </p>
          {product.seller_type === "brand" && (
            <button
              type="button"
              aria-label="Sepete ekle"
              onClick={handleCartClick}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-ink transition-colors duration-150 hover:bg-primary-hover"
            >
              <ShoppingBag size={17} strokeWidth={1.75} aria-hidden />
            </button>
          )}
        </div>
      </div>

      {showToast && (
        <p
          role="status"
          className="animate-fade-in absolute bottom-16 left-1/2 -translate-x-1/2 rounded-lg border border-white/10 bg-canvas-raised/95 px-3 py-1.5 text-xs text-fg backdrop-blur-md"
        >
          {buttonLabel}
        </p>
      )}
    </article>
  );
}
