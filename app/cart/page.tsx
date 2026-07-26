"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2 } from "lucide-react";
import { supabase } from "../utils/supabase";
import { CART_UPDATED_EVENT, notifyCartUpdated } from "../utils/cart";
import EmptyState from "../components/EmptyState";

type CartItem = {
  id: number;
  product_id: number | string;
  quantity: number;
  product: {
    id: number | string;
    title: string;
    price: number;
    image_url: string;
    username: string;
    seller_type: string | null;
  } | null;
};

export default function CartPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<CartItem[]>([]);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id ?? null;

      if (!uid) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("cart_items")
        .select("id, product_id, quantity, product:products!cart_items_product_id_fkey(id, title, price, image_url, username, seller_type)")
        .eq("user_id", uid)
        .order("id", { ascending: true });

      if (!active) return;

      if (!error) {
        setItems(
          (data ?? []).map((row: any) => ({
            id: row.id,
            product_id: row.product_id,
            quantity: row.quantity,
            product: row.product
              ? {
                  id: row.product.id,
                  title: row.product.title,
                  price: row.product.price,
                  image_url: row.product.image_url,
                  username: row.product.username,
                  seller_type: row.product.seller_type,
                }
              : null,
          }))
        );
      }

      setLoading(false);
    }

    load();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    function handleCartChange() {
      setPendingAction(null);
    }

    window.addEventListener(CART_UPDATED_EVENT, handleCartChange);
    return () => window.removeEventListener(CART_UPDATED_EVENT, handleCartChange);
  }, []);

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => {
      if (!item.product) return sum;
      return sum + item.product.price * item.quantity;
    }, 0);
  }, [items]);

  async function updateQuantity(itemId: number, nextQuantity: number) {
    const current = items.find((entry) => entry.id === itemId);
    if (!current) return;

    const optimistic = items.map((entry) => (entry.id === itemId ? { ...entry, quantity: nextQuantity } : entry));
    setItems(optimistic);

    if (nextQuantity <= 0) {
      const confirmed = window.confirm("Bu ürünü sepetten kaldırmak istiyor musun?");
      if (!confirmed) {
        setItems(items);
        return;
      }
      const { error } = await supabase.from("cart_items").delete().eq("id", itemId);
      if (!error) {
        setItems((prev) => prev.filter((entry) => entry.id !== itemId));
        notifyCartUpdated();
      }
      return;
    }

    const { error } = await supabase.from("cart_items").update({ quantity: nextQuantity }).eq("id", itemId);
    if (!error) {
      notifyCartUpdated();
    } else {
      setItems(items);
    }
  }

  async function removeItem(itemId: number) {
    const confirmed = window.confirm("Bu ürünü sepetten kaldırmak istiyor musun?");
    if (!confirmed) return;

    setItems((prev) => prev.filter((entry) => entry.id !== itemId));
    const { error } = await supabase.from("cart_items").delete().eq("id", itemId);
    if (!error) {
      notifyCartUpdated();
    } else {
      setItems(items);
    }
  }

  if (loading) {
    return <div className="min-h-screen bg-canvas px-4 pt-20 md:px-6 md:pt-24" />;
  }

  return (
    <main className="min-h-screen bg-canvas px-4 pb-24 pt-20 md:px-6 md:pt-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="border-b border-white/6 pb-6">
          <p className="text-xs uppercase tracking-[0.24em] text-fg-muted">Sepet</p>
          <h1 className="mt-2 text-4xl text-fg">Sepetiniz</h1>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-white/6 bg-white/4">
            <EmptyState
              illustration="frame"
              title="Sepetin boş"
              description="Gözüne kestirdiğin parçaları buraya taşı."
              ctaLabel="Ürünleri Keşfet"
              ctaHref="/listings"
            />
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.6fr_0.8fr]">
            <div className="space-y-4">
              {items.map((item) => {
                if (!item.product) return null;
                return (
                  <div key={item.id} className="flex flex-col gap-4 rounded-2xl border border-white/6 bg-white/4 p-4 sm:flex-row sm:items-center">
                    <Link href={`/product/${item.product.id}`} className="relative h-24 w-full shrink-0 overflow-hidden rounded border border-white/6 sm:w-24">
                      <Image src={item.product.image_url} alt={item.product.title} fill className="object-cover" />
                    </Link>

                    <div className="flex-1">
                      <Link href={`/product/${item.product.id}`} className="text-sm font-medium text-fg transition-colors duration-150 hover:text-primary">
                        {item.product.title}
                      </Link>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-fg-muted">{item.product.username}</p>
                      <p className="mt-2 text-lg font-semibold tracking-[-0.02em] text-fg">{item.product.price.toLocaleString("tr-TR")} ₺</p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:ml-auto sm:flex-col sm:items-end">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Azalt"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/6 bg-white/4 transition-colors duration-150 ease-in-out hover:border-white/12 hover:bg-white/6"
                        >
                          <Minus size={14} strokeWidth={1.5} />
                        </button>
                        <span className="min-w-8 text-center text-sm text-fg">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Arttır"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/6 bg-white/4 transition-colors duration-150 ease-in-out hover:border-white/12 hover:bg-white/6"
                        >
                          <Plus size={14} strokeWidth={1.5} />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <p className="text-lg font-semibold tracking-[-0.02em] text-fg">{(item.product.price * item.quantity).toLocaleString("tr-TR")} ₺</p>
                        <button
                          type="button"
                          aria-label="Kaldır"
                          onClick={() => removeItem(item.id)}
                          className="text-fg-muted transition-colors duration-150 hover:text-primary"
                        >
                          <Trash2 size={16} strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="rounded-2xl border border-white/6 bg-white/4 p-6 md:p-8">
              <h2 className="text-2xl text-fg">Özet</h2>
              <div className="mt-4 flex items-center justify-between border-b border-white/6 pb-4 text-sm text-fg-muted">
                <span>Ara Toplam</span>
                <span className="text-lg font-semibold tracking-[-0.02em] text-fg">{subtotal.toLocaleString("tr-TR")} ₺</span>
              </div>
              <button
                type="button"
                disabled
                className="mt-6 w-full cursor-not-allowed bg-white/6 px-4 py-3 text-sm uppercase tracking-[0.2em] text-fg-muted opacity-50"
              >
                Ödemeye Geç
              </button>
              <p className="mt-3 text-center text-xs uppercase tracking-[0.2em] text-fg-muted">
                Ödeme sistemi yakında aktif olacak.
              </p>
              <p className="mt-4 border-t border-white/6 pt-4 text-xs text-fg-muted leading-5">
                Satıcılar genellikle 3 iş günü içinde kargolar. Gecikme olursa mesajla iletişime
                geçebilirsin.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
