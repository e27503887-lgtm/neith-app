"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { supabase } from "../utils/supabase";
import ProductCard from "../components/ProductCard";
import PageHeader from "../components/ui/PageHeader";
import SkeletonGrid from "../components/SkeletonGrid";
import { CATEGORIES } from "@/lib/categories";
import { SLEEVE_OPTIONS, GARMENT_LENGTH_OPTIONS } from "@/lib/modest";

const PAGE_SIZE = 20;

type Product = {
  id: number | string;
  title: string;
  price: number;
  image_url: string;
  username: string;
  seller_type: string | null;
  category: string | null;
  fit: string | null;
  stretch_level: number | null;
  opacity_score: number | null;
  lining_type: string | null;
  sleeve_length: string | null;
  garment_length: string | null;
  modest_score: number | null;
  created_at: string;
  avatar_url: string | null;
  account_type: string | null;
  comment_count: number;
};

type Tab = "all" | "user" | "brand";
type Sort = "newest" | "price_asc" | "price_desc" | "popular";

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "Tümü" },
  { key: "user", label: "Kullanıcı İlanları" },
  { key: "brand", label: "Marka Ürünleri" },
];

// Kalıp filtresi — mevcut `fit` kolonu değerleri; "bol" kullanıcıya "Rahat".
const FIT_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "dar", label: "Dar" },
  { value: "normal", label: "Normal" },
  { value: "bol", label: "Rahat" },
  { value: "oversize", label: "Oversize" },
];

export default function ListingsPage() {
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [popularityById, setPopularityById] = useState<Map<number | string, number>>(new Map());

  const [tab, setTab] = useState<Tab>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [stretchOnly, setStretchOnly] = useState(false);
  const [fitFilter, setFitFilter] = useState<string[]>([]);
  const [modestOnly, setModestOnly] = useState(false);
  const [opaqueOnly, setOpaqueOnly] = useState(false);
  const [linedOnly, setLinedOnly] = useState(false);
  const [sleeveFilter, setSleeveFilter] = useState<string[]>([]);
  const [lengthFilter, setLengthFilter] = useState<string[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  function toggleFit(value: string) {
    setFitFilter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  function toggleSleeve(value: string) {
    setSleeveFilter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  function toggleLength(value: string) {
    setLengthFilter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  // "Uzun boylar" kısayolu: midi ve üstü hepsi seçili değilse hepsini seçer,
  // seçiliyse temizler.
  const LONG_LENGTHS = ["midi", "maksi", "yerde"];
  const allLongSelected = LONG_LENGTHS.every((v) => lengthFilter.includes(v));
  function toggleLongLengths() {
    setLengthFilter((prev) =>
      allLongSelected
        ? prev.filter((v) => !LONG_LENGTHS.includes(v))
        : [...new Set([...prev, ...LONG_LENGTHS])]
    );
  }

  useEffect(() => {
    let active = true;

    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      if (active) setCurrentUserId(userData.user?.id ?? null);

      const { data: productRows } = await supabase
        .from("products")
        .select("*")
        .or("is_sold.is.null,is_sold.eq.false")
        .order("created_at", { ascending: false });

      const usernames = [...new Set((productRows ?? []).map((p) => p.username))];
      const productIds = (productRows ?? []).map((p) => p.id);

      const [{ data: profileRows }, { data: commentRows }, { data: popularRows }] = await Promise.all([
        usernames.length
          ? supabase.from("profiles").select("username, avatar_url, account_type").in("username", usernames)
          : Promise.resolve({ data: [] as { username: string; avatar_url: string | null; account_type: string | null }[] }),
        productIds.length
          ? supabase.from("comments").select("product_id").in("product_id", productIds)
          : Promise.resolve({ data: [] as { product_id: number | string }[] }),
        supabase.from("popular_products").select("id, popularity_score"),
      ]);

      if (!active) return;

      const profileByUsername = new Map((profileRows ?? []).map((p) => [p.username, p]));

      const commentCountByProduct = new Map<number | string, number>();
      (commentRows ?? []).forEach((c) => {
        commentCountByProduct.set(c.product_id, (commentCountByProduct.get(c.product_id) ?? 0) + 1);
      });

      setProducts(
        (productRows ?? []).map((p) => ({
          ...p,
          avatar_url: profileByUsername.get(p.username)?.avatar_url ?? null,
          account_type: profileByUsername.get(p.username)?.account_type ?? null,
          comment_count: commentCountByProduct.get(p.id) ?? 0,
        }))
      );

      setPopularityById(new Map((popularRows ?? []).map((r) => [r.id, r.popularity_score as number])));
      setLoading(false);
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  // Keşfet kısayolundan gelen ?modest=1 filtreyi baştan aktifleştirir.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("modest") === "1") setModestOnly(true);
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    tab,
    sort,
    categoryFilter,
    minPrice,
    maxPrice,
    stretchOnly,
    fitFilter,
    modestOnly,
    opaqueOnly,
    linedOnly,
    sleeveFilter,
    lengthFilter,
  ]);

  const filteredAndSorted = useMemo(() => {
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;

    const filtered = products.filter((p) => {
      if (tab === "user" && p.seller_type === "brand") return false;
      if (tab === "brand" && p.seller_type !== "brand") return false;
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (min !== null && p.price < min) return false;
      if (max !== null && p.price > max) return false;
      if (stretchOnly && !(p.stretch_level != null && p.stretch_level >= 3)) return false;
      if (fitFilter.length > 0 && !(p.fit && fitFilter.includes(p.fit))) return false;
      if (modestOnly && !(p.modest_score != null && p.modest_score >= 4)) return false;
      if (opaqueOnly && !(p.opacity_score != null && p.opacity_score >= 4)) return false;
      if (linedOnly && !(p.lining_type && p.lining_type !== "yok")) return false;
      if (sleeveFilter.length > 0 && !(p.sleeve_length && sleeveFilter.includes(p.sleeve_length)))
        return false;
      if (lengthFilter.length > 0 && !(p.garment_length && lengthFilter.includes(p.garment_length)))
        return false;
      return true;
    });

    const sorted = [...filtered];
    if (sort === "price_asc") {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sort === "price_desc") {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sort === "popular") {
      sorted.sort((a, b) => (popularityById.get(b.id) ?? 0) - (popularityById.get(a.id) ?? 0));
    } else {
      sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return sorted;
  }, [
    products,
    tab,
    sort,
    categoryFilter,
    minPrice,
    maxPrice,
    stretchOnly,
    fitFilter,
    modestOnly,
    opaqueOnly,
    linedOnly,
    sleeveFilter,
    lengthFilter,
    popularityById,
  ]);

  const visibleProducts = filteredAndSorted.slice(0, visibleCount);
  const hasMore = visibleCount < filteredAndSorted.length;

  return (
    <main className="min-h-screen bg-canvas px-4 pb-24 pt-20 md:px-6 md:pt-24">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          eyebrow="Vitrin"
          title="İlanlar"
          description={loading ? "Yükleniyor…" : `${filteredAndSorted.length} ilan listeleniyor`}
        />

        <div className="flex gap-6 border-b border-white/6 mb-6 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`pb-3 -mb-px border-b-2 text-sm font-medium whitespace-nowrap transition-colors ${
                tab === t.key ? "border-primary text-fg" : "border-transparent text-fg-muted hover:text-primary"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-4 mb-10">
          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">Sırala</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="min-h-11 rounded-xl border border-white/8 bg-white/4 px-3 text-sm transition-colors duration-150 focus:border-primary focus:outline-none"
            >
              <option value="newest">En Yeni</option>
              <option value="price_asc">Fiyat: Düşükten Yükseğe</option>
              <option value="price_desc">Fiyat: Yüksekten Düşüğe</option>
              <option value="popular">Popüler</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">Kategori</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-11 rounded-xl border border-white/8 bg-white/4 px-3 text-sm transition-colors duration-150 focus:border-primary focus:outline-none"
            >
              <option value="">Tüm Kategoriler</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">Min Fiyat</label>
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
              className="w-full min-w-0 min-h-11 rounded-xl border border-white/8 bg-white/4 px-3 text-sm transition-colors duration-150 focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">Max Fiyat</label>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="∞"
              className="w-full min-w-0 min-h-11 rounded-xl border border-white/8 bg-white/4 px-3 text-sm transition-colors duration-150 focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
              Kalıp
            </label>
            <div className="flex flex-wrap gap-2">
              {FIT_FILTER_OPTIONS.map((option) => {
                const selected = fitFilter.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => toggleFit(option.value)}
                    className={`text-xs uppercase tracking-wide px-3 py-2 border transition-colors duration-150 ${
                      selected
                        ? "bg-primary text-primary-ink border-primary"
                        : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
              Kumaş
            </label>
            <button
              type="button"
              onClick={() => setStretchOnly((v) => !v)}
              aria-pressed={stretchOnly}
              className={`text-xs uppercase tracking-wide px-3 py-2 border transition-colors duration-150 ${
                stretchOnly
                  ? "bg-primary text-primary-ink border-primary"
                  : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
              }`}
            >
              Esnek kumaşlar
            </button>
          </div>

          <div className="w-full basis-full">
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
              Kesim &amp; Güvence
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setModestOnly((v) => !v)}
                aria-pressed={modestOnly}
                className={`text-xs uppercase tracking-wide px-3 py-2 border transition-colors duration-150 ${
                  modestOnly
                    ? "bg-primary text-primary-ink border-primary"
                    : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                }`}
              >
                Kapalı Giyim Güvencesi
              </button>
              <button
                type="button"
                onClick={() => setOpaqueOnly((v) => !v)}
                aria-pressed={opaqueOnly}
                className={`text-xs uppercase tracking-wide px-3 py-2 border transition-colors duration-150 ${
                  opaqueOnly
                    ? "bg-primary text-primary-ink border-primary"
                    : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                }`}
              >
                İç göstermez (4+)
              </button>
              <button
                type="button"
                onClick={() => setLinedOnly((v) => !v)}
                aria-pressed={linedOnly}
                className={`text-xs uppercase tracking-wide px-3 py-2 border transition-colors duration-150 ${
                  linedOnly
                    ? "bg-primary text-primary-ink border-primary"
                    : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                }`}
              >
                Astarlı
              </button>
            </div>

            <p className="text-[11px] uppercase tracking-wide text-fg-muted mt-3 mb-1.5">
              Kol uzunluğu
            </p>
            <div className="flex flex-wrap gap-2">
              {SLEEVE_OPTIONS.map((option) => {
                const selected = sleeveFilter.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => toggleSleeve(option.value)}
                    className={`text-xs uppercase tracking-wide px-3 py-1.5 border transition-colors duration-150 ${
                      selected
                        ? "bg-primary text-primary-ink border-primary"
                        : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] uppercase tracking-wide text-fg-muted mt-3 mb-1.5">
              Ürün boyu
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleLongLengths}
                aria-pressed={allLongSelected}
                className={`text-xs uppercase tracking-wide px-3 py-1.5 border transition-colors duration-150 ${
                  allLongSelected
                    ? "bg-primary text-primary-ink border-primary"
                    : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                }`}
              >
                Uzun boylar
              </button>
              {GARMENT_LENGTH_OPTIONS.map((option) => {
                const selected = lengthFilter.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => toggleLength(option.value)}
                    className={`text-xs uppercase tracking-wide px-3 py-1.5 border transition-colors duration-150 ${
                      selected
                        ? "bg-primary text-primary-ink border-primary"
                        : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {(categoryFilter ||
            minPrice ||
            maxPrice ||
            stretchOnly ||
            fitFilter.length > 0 ||
            modestOnly ||
            opaqueOnly ||
            linedOnly ||
            sleeveFilter.length > 0 ||
            lengthFilter.length > 0) && (
            <button
              onClick={() => {
                setCategoryFilter("");
                setMinPrice("");
                setMaxPrice("");
                setStretchOnly(false);
                setFitFilter([]);
                setModestOnly(false);
                setOpaqueOnly(false);
                setLinedOnly(false);
                setSleeveFilter([]);
                setLengthFilter([]);
              }}
              className="text-xs uppercase tracking-wide text-fg-muted underline underline-offset-4 hover:text-primary transition-colors pb-2"
            >
              Filtreleri Temizle
            </button>
          )}
        </div>

        {loading ? (
          <SkeletonGrid />
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center text-center py-20 gap-3">
            <ShoppingBag size={28} strokeWidth={1} className="text-fg-subtle" />
            <p className="text-fg-muted text-sm">Henüz ilan yok.</p>
            {currentUserId && (
              <Link
                href="/sell"
                className="text-xs uppercase tracking-wide text-primary underline underline-offset-4 hover:text-fg transition-colors"
              >
                İlan Ver
              </Link>
            )}
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <p className="text-sm text-fg-muted">Bu filtrelerle eşleşen ilan bulunamadı.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center mt-12">
                <button
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="btn-primary"
                >
                  Daha Fazla Yükle
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
