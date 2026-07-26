"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useObject } from "@ai-sdk/react";
import { Sparkles, X } from "lucide-react";
import { outfitResponseSchema } from "./schema";
import type { AssistantProduct } from "./products";
import OutfitCard from "./OutfitCard";
import ChatInput from "./ChatInput";
import Button from "../components/ui/Button";
import { notifyCartUpdated } from "../utils/cart";
import { supabase } from "../utils/supabase";

type Turn = { role: "user" | "assistant"; text: string };

export default function StyleAssistantClient() {
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [products, setProducts] = useState<Map<string, AssistantProduct>>(new Map());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cartNote, setCartNote] = useState("");
  const resolvedRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /**
   * Endpoint oturum istiyor. Token'ı `headers` ile veremeyiz: o değer hook
   * kurulurken bir kez okunur, oysa token asenkron gelir ve yenilenir.
   * Bunun yerine her istekte taze token ekleyen bir `fetch` veriyoruz.
   */
  const authedFetch = useCallback<typeof fetch>(async (input, init) => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const headers = new Headers(init?.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  }, []);

  const { object, submit, stop, isLoading, error } = useObject({
    api: "/api/style-assistant/outfits",
    schema: outfitResponseSchema,
    fetch: authedFetch,
  });

  const outfits = useMemo(() => object?.outfits ?? [], [object]);

  /**
   * Akış sırasında beliren ürün id'lerini ürün verisine çevirir.
   *
   * `resolvedRef` daha önce istenmiş id'leri tutar: `object` her JSON
   * parçasında yeni bir referans ürettiği için bu olmadan aynı ürünler için
   * onlarca istek atılırdı.
   *
   * DİKKAT — buradaki isteğin ömrü effect'e BAĞLANMAMALI. Effect her akış
   * parçasında yeniden çalışır; temizleyicide isteği iptal edersek, uçuştaki
   * çözümleme bir sonraki parça geldiği anda düşer ve `resolvedRef` tekrar
   * denemeyi engellediği için ürünler ASLA gelmez (kartlar sonsuza kadar
   * iskelet kalır). Bu yüzden geçerlilik, effect çalışmasına değil
   * component'in kendisine bağlı.
   */
  useEffect(() => {
    const missing = outfits
      .flatMap((o) => o?.productIds ?? [])
      .filter((id): id is string => typeof id === "string" && id.length > 0)
      .filter((id) => !resolvedRef.current.has(id));

    if (missing.length === 0) return;
    missing.forEach((id) => resolvedRef.current.add(id));

    fetch(`/api/style-assistant/products?ids=${missing.join(",")}`)
      .then((r) => r.json())
      .then((data: { products?: AssistantProduct[] }) => {
        if (!mountedRef.current || !data.products) return;
        setProducts((prev) => {
          const next = new Map(prev);
          data.products!.forEach((p) => next.set(p.id, p));
          return next;
        });
      })
      .catch(() => {
        // Başarısız id'ler kayıttan düşer ki sonraki parçada tekrar denensin.
        missing.forEach((id) => resolvedRef.current.delete(id));
      });
  }, [outfits]);

  // Üretim bitince asistanın özet cevabını transkripte ekle.
  const lastCountRef = useRef(0);
  useEffect(() => {
    if (isLoading || outfits.length === 0) return;
    if (lastCountRef.current === outfits.length) return;
    lastCountRef.current = outfits.length;
    setTurns((prev) => {
      if (prev[prev.length - 1]?.role === "assistant") return prev;
      return [...prev, { role: "assistant", text: `${outfits.length} kombin hazırladım.` }];
    });
  }, [isLoading, outfits.length]);

  const handleSubmit = useCallback(() => {
    const prompt = input.trim();
    if (!prompt) return;
    setTurns((prev) => [...prev, { role: "user", text: prompt }]);
    setInput("");
    setSheetOpen(false);
    resolvedRef.current.clear();
    lastCountRef.current = 0;
    setProducts(new Map());
    submit({ prompt });
  }, [input, submit]);

  const addLook = useCallback(async (ids: string[]) => {
    const { data } = await supabase.auth.getUser();
    const uid = data.user?.id;
    if (!uid) {
      window.location.href = "/login";
      return;
    }

    await Promise.all(
      ids.map((id) =>
        supabase.from("cart_items").insert([{ user_id: uid, product_id: id, quantity: 1 }])
      )
    );
    notifyCartUpdated();
    setCartNote(`${ids.length} parça sepete eklendi.`);
    window.setTimeout(() => setCartNote(""), 2500);
  }, []);

  const transcript = (
    <div className="flex flex-col gap-3">
      {turns.length === 0 && !isLoading && (
        <p className="text-sm leading-relaxed text-fg-muted">
          Ne giymek istediğini yaz — ortam, hava, ruh hâli. Katalogdaki gerçek
          ürünlerden kombin kurayım.
        </p>
      )}
      {turns.map((turn, i) => (
        <p
          key={i}
          className={
            turn.role === "user"
              ? "self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-ink"
              : "self-start rounded-2xl rounded-bl-md border border-white/6 bg-white/4 px-3.5 py-2 text-sm text-fg-body"
          }
        >
          {turn.text}
        </p>
      ))}
      {isLoading && (
        <p className="self-start rounded-2xl rounded-bl-md border border-white/6 bg-white/4 px-3.5 py-2 text-sm text-fg-muted">
          Kombinler kuruluyor…
        </p>
      )}
      {/* Hata mesajı ayırt edici olmalı: "giriş yap" ile "hakkın bitti"
          farklı eylemler gerektiriyor, ikisine de aynı şeyi demek
          kullanıcıyı çıkmaza sokar. */}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {/rate_limit|429/.test(error.message) ? (
            "Saatlik deneme hakkın doldu. Biraz sonra tekrar dene."
          ) : /401|Giriş/.test(error.message) ? (
            <>
              Bu özellik için giriş yapmalısın.{" "}
              <Link href="/login" className="underline underline-offset-4">
                Giriş yap
              </Link>
            </>
          ) : (
            "Bir şeyler ters gitti. Tekrar dener misin?"
          )}
        </p>
      )}
    </div>
  );

  const canvas = (
    <div className="flex flex-col gap-5">
      {outfits.length === 0 && isLoading && (
        <>
          <div className="skeleton h-64 rounded-2xl" />
          <div className="skeleton h-64 rounded-2xl" />
        </>
      )}

      {outfits.length === 0 && !isLoading && (
        <div className="rounded-2xl border border-white/6 bg-white/4 p-8 text-center md:p-12">
          <Sparkles size={20} strokeWidth={1.5} aria-hidden className="mx-auto text-primary" />
          <h2 className="mt-4 text-h3">Kombinlerin burada belirecek</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-fg-muted">
            Soldaki alana bir istek yaz ya da hazır bir kısayola dokun.
          </p>
        </div>
      )}

      {outfits.map((outfit, i) => (
        <OutfitCard
          key={i}
          title={outfit?.title}
          description={outfit?.description}
          aiReasoning={outfit?.aiReasoning}
          expectedCount={outfit?.productIds?.length ?? 2}
          products={
            (outfit?.productIds ?? [])
              .map((id) => (typeof id === "string" ? products.get(id) : undefined))
              .filter((p): p is AssistantProduct => Boolean(p))
          }
          onAddLook={addLook}
        />
      ))}
    </div>
  );

  return (
    <main className="min-h-screen bg-canvas pt-14 lg:mx-auto lg:flex lg:max-w-[100rem]">
      {/* Kanvas ve giriş TEK KEZ render edilir. Önceki sürümde masaüstü ve
          mobil için iki ayrı ağaç vardı; bu, her kombin kartını ve her ürün
          görselini DOM'da ikiye katlıyordu (biri gizli). Tek ağaç + CSS ile
          hem düzen korunuyor hem de gereksiz DOM/görsel yok. */}

      {/* Sol sütun (masaüstü) / alt katman (mobil) */}
      <aside className="lg:sticky lg:top-14 lg:flex lg:h-[calc(100vh-3.5rem)] lg:w-[35%] lg:flex-col lg:border-r lg:border-white/6 lg:px-6 lg:py-8">
        <header className="px-4 pb-2 pt-6 lg:px-0 lg:pb-0 lg:pt-0">
          <p className="section-label">Yapay Zeka</p>
          <h1 className="mt-3 text-h2 lg:mt-4">Stil Asistanı</h1>
        </header>

        {/* Sohbet dökümü: masaüstünde sütun içinde akar, mobilde alt sayfada. */}
        <div className="hidden lg:my-6 lg:block lg:flex-1 lg:overflow-y-auto">
          {transcript}
        </div>

        {/* Giriş: masaüstünde sütunun dibinde, mobilde ekrana sabit. */}
        <div
          className="fixed inset-x-0 z-50 px-4 lg:static lg:z-auto lg:px-0"
          style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom))" }}
        >
          {turns.length > 0 && !sheetOpen && (
            <Button
              variant="pill"
              onClick={() => setSheetOpen(true)}
              className="mb-2 bg-canvas-raised/95 backdrop-blur-xl lg:hidden"
            >
              Sohbeti göster ({turns.length})
            </Button>
          )}
          <ChatInput
            value={input}
            onChange={setInput}
            onSubmit={handleSubmit}
            onStop={stop}
            isLoading={isLoading}
          />
        </div>
      </aside>

      {/* Sağ sütun: kaydırılabilir kanvas */}
      <section
        className="px-4 pb-40 lg:w-[65%] lg:px-6 lg:pb-8 lg:pt-8"
        aria-label="Kombin önerileri"
      >
        {canvas}
      </section>

      {/* Mobil sohbet alt sayfası */}
      {sheetOpen && (
        <div className="lg:hidden">
          <button
            type="button"
            aria-label="Kapat"
            onClick={() => setSheetOpen(false)}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
          />
          <div className="animate-rise-in fixed inset-x-0 bottom-32 z-40 max-h-[50vh] overflow-y-auto px-4">
            <div className="rounded-2xl border border-white/8 bg-canvas-raised/95 p-4 backdrop-blur-xl">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
                  Sohbet
                </p>
                <button
                  type="button"
                  aria-label="Kapat"
                  onClick={() => setSheetOpen(false)}
                  className="text-fg-muted transition-colors duration-150 hover:text-fg"
                >
                  <X size={16} strokeWidth={1.75} aria-hidden />
                </button>
              </div>
              {transcript}
            </div>
          </div>
        </div>
      )}

      {cartNote && (
        <p
          role="status"
          className="animate-fade-in fixed bottom-24 left-1/2 z-[90] -translate-x-1/2 rounded-xl border border-white/10 bg-canvas-raised/95 px-5 py-2.5 text-sm text-fg backdrop-blur-md lg:bottom-8"
        >
          {cartNote}
        </p>
      )}

      {/* --- V2 için ayrılmış alanlar (MVP kapsamı dışı) ---
          - Görsel Arama: kullanıcı fotoğrafı yükler, embedding ile eşleşen
            ürünler bulunur. `products` tablosuna `embedding vector` kolonu ve
            bir `match_products` RPC'si gerekir.
          - Sanal Deneme: seçilen kombinin kullanıcı avatarı üzerinde
            gösterimi.
      */}
    </main>
  );
}
