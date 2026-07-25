// Marketplace aday seçimi (pre-filter) — SERVER-SIDE ONLY.
// LLM'e tüm katalog gönderilmez; etkinlik + bütçe + hava + modest tercihine
// göre daraltılmış ~30 ürün kompakt JSON olarak motora geçer.

import type { SupabaseClient } from "@supabase/supabase-js";
import { COLOR_GROUP_LABELS, type ColorGroup } from "@/lib/colors";
import type { CompactItem } from "./outfit-engine";

const MAX_PER_CATEGORY = 8;
const MAX_TOTAL = 30;
const WARM_TEMP = 22;
const COLD_TEMP = 12;

const ALL_GARMENT = [
  "ust_giyim",
  "alt_giyim",
  "elbise",
  "dis_giyim",
  "ayakkabi",
  "canta",
  "aksesuar",
];

// Etkinlik → ilgili kategoriler (onaylanan eşleme).
const OCCASION_CATEGORIES: Record<string, string[]> = {
  dugun_nisan: ["elbise", "dis_giyim", "ayakkabi", "canta", "aksesuar"],
  is_gorusme: ["ust_giyim", "alt_giyim", "dis_giyim", "ayakkabi", "canta"],
  ilk_bulusma: ["elbise", "ust_giyim", "alt_giyim", "ayakkabi", "aksesuar"],
  okul_kampus: ["ust_giyim", "alt_giyim", "ayakkabi", "canta"],
  gunluk: ["ust_giyim", "alt_giyim", "dis_giyim", "ayakkabi"],
  ozel_gun: ["elbise", "dis_giyim", "ayakkabi", "canta", "aksesuar"],
};

export function categoriesForOccasion(occasion: string): string[] {
  return OCCASION_CATEGORIES[occasion] ?? ALL_GARMENT;
}

export type CandidateParams = {
  occasion: string;
  budget?: number | null;
  tempMax?: number | null;
  modestOnly?: boolean;
  // Beden Pasaportu (Faz 4, Aşama 5): kalıbı sert çelişen ürünleri eler.
  // null/tam_beden → filtre yok (mevcut davranış korunur).
  fitPreference?: "dar_severim" | "tam_beden" | "bol_severim" | null;
};

type ProductRow = {
  id: number | string;
  category: string | null;
  dominant_color: string | null;
  color_group: ColorGroup | null;
  price: number | null;
  fabric: string | null;
  fabric_weight: string | null;
  modest_score: number | null;
  fit: string | null;
};

// Kalıp tercihiyle sert çelişen ürünü ele: dar sevene oversize, bol sevene dar.
function fitConflicts(
  fit: string | null,
  pref: CandidateParams["fitPreference"],
): boolean {
  if (!fit || !pref || pref === "tam_beden") return false;
  if (pref === "dar_severim") return fit === "oversize";
  if (pref === "bol_severim") return fit === "dar";
  return false;
}

function toCompact(row: ProductRow): CompactItem {
  return {
    item_id: String(row.id),
    kategori: row.category,
    renk: row.color_group ? COLOR_GROUP_LABELS[row.color_group] : null,
    kumas: row.fabric ?? null,
    fiyat: row.price,
  };
}

// Aday havuzu: etkinlik kategorileri + bütçe + hava + modest filtreleri.
// Rol/kategori başına en fazla 8, toplam ~30 ürün.
export async function selectCandidates(
  supabase: SupabaseClient,
  params: CandidateParams
): Promise<CompactItem[]> {
  const categories = [...categoriesForOccasion(params.occasion)];

  // Soğuk havada dış giyimi mutlaka havuza al.
  const cold = params.tempMax != null && params.tempMax <= COLD_TEMP;
  if (cold && !categories.includes("dis_giyim")) categories.push("dis_giyim");

  let query = supabase
    .from("products")
    .select("id, category, dominant_color, color_group, price, fabric, fabric_weight, modest_score, fit")
    .or("is_sold.is.null,is_sold.eq.false")
    .in("category", categories)
    .order("created_at", { ascending: false });

  if (params.budget != null) query = query.lte("price", params.budget);
  if (params.modestOnly) query = query.gte("modest_score", 4);

  // Sıcak havada kalın kumaşları ele (null kumaş ağırlığı elenmez).
  const warm = params.tempMax != null && params.tempMax >= WARM_TEMP;
  if (warm) query = query.or("fabric_weight.is.null,fabric_weight.neq.kalin");

  const { data } = await query.limit(200);
  const rows = (data ?? []) as ProductRow[];

  // Kategori başına 8 ile sınırla, toplam 30'da kes.
  const perCategory = new Map<string, number>();
  const selected: CompactItem[] = [];
  for (const row of rows) {
    if (selected.length >= MAX_TOTAL) break;
    if (fitConflicts(row.fit, params.fitPreference)) continue;
    const cat = row.category ?? "diger";
    const count = perCategory.get(cat) ?? 0;
    if (count >= MAX_PER_CATEGORY) continue;
    perCategory.set(cat, count + 1);
    selected.push(toCompact(row));
  }

  return selected;
}

// ── Colormind renk uyumu (opsiyonel güçlendirme) ────────────────────────────

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const int = parseInt(m[1], 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

function rgbDistance(a: number[], b: number[]): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

// Kombindeki renklerin uyum skoru (0-1). Colormind, verilen renkleri kilitli
// tutarak uyumlu bir palet önerir; önerilen palet girdiye ne kadar yakınsa
// renkler o kadar uyumludur. Colormind erişilemezse null döner (adım atlanır).
export async function checkColorHarmony(hexes: string[]): Promise<number | null> {
  const rgbs = hexes.map(hexToRgb).filter((v): v is [number, number, number] => v !== null);
  if (rgbs.length < 2) return null;

  // Colormind girdisi tam 5 eleman ister; bilinen renkler kilitlenir, kalan "N".
  const input: (number[] | "N")[] = [];
  for (let i = 0; i < 5; i++) input.push(i < rgbs.length ? rgbs[i] : "N");

  try {
    const res = await fetch("http://colormind.io/api/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "default", input }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const palette = json?.result;
    if (!Array.isArray(palette)) return null;

    // Sağlanan renklerin önerilen palete ortalama uzaklığı → yakınlık skoru.
    let total = 0;
    for (let i = 0; i < rgbs.length; i++) {
      const suggested = palette[i];
      if (Array.isArray(suggested)) total += rgbDistance(rgbs[i], suggested);
    }
    const avg = total / rgbs.length;
    // 0 uzaklık → 1.0; ~200+ uzaklık → 0.0.
    return Math.max(0, Math.min(1, 1 - avg / 200));
  } catch {
    return null;
  }
}
