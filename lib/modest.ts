// Modest / Kapalı Giyim katmanı — kesim parametreleri için sabitler, kategori
// görünürlük kuralları ve etiketler. modest_score'u Postgres trigger'ı
// hesaplar; buradaki helper'lar yalnızca form görünürlüğü + UI etiketleri
// içindir (kod içi İngilizce, UI Türkçe).

export type LiningType = "yok" | "kismi" | "tam_boy";
export type SleeveLength = "kolsuz" | "kisa" | "trucek" | "uzun" | "uzun_manset";
export type GarmentLength =
  | "mini"
  | "diz_ustu"
  | "diz_alti"
  | "midi"
  | "maksi"
  | "yerde";
export type SlitPosition = "on" | "arka" | "yan";
export type HemPosition = "diz_ustu" | "diz" | "baldir" | "bilek" | "yerde";

export type SlitInfo = {
  exists: boolean;
  position: SlitPosition | null;
  depth_cm: number | null;
};

export const LINING_OPTIONS: { value: LiningType; label: string }[] = [
  { value: "yok", label: "Astarsız" },
  { value: "kismi", label: "Kısmi astar" },
  { value: "tam_boy", label: "Tam boy astar" },
];

export const SLEEVE_OPTIONS: { value: SleeveLength; label: string }[] = [
  { value: "kolsuz", label: "Kolsuz" },
  { value: "kisa", label: "Kısa" },
  { value: "trucek", label: "3/4 kol" },
  { value: "uzun", label: "Uzun" },
  { value: "uzun_manset", label: "Uzun manşetli" },
];

export const GARMENT_LENGTH_OPTIONS: { value: GarmentLength; label: string }[] = [
  { value: "mini", label: "Mini" },
  { value: "diz_ustu", label: "Diz üstü" },
  { value: "diz_alti", label: "Diz altı" },
  { value: "midi", label: "Midi" },
  { value: "maksi", label: "Maksi" },
  { value: "yerde", label: "Yerde" },
];

export const SLIT_POSITION_OPTIONS: { value: SlitPosition; label: string }[] = [
  { value: "on", label: "Ön" },
  { value: "arka", label: "Arka" },
  { value: "yan", label: "Yan" },
];

export const HEM_POSITION_OPTIONS: { value: HemPosition; label: string }[] = [
  { value: "diz_ustu", label: "Diz üstü" },
  { value: "diz", label: "Diz" },
  { value: "baldir", label: "Baldır" },
  { value: "bilek", label: "Bilek" },
  { value: "yerde", label: "Yerde" },
];

export const LINING_LABELS = labelMap(LINING_OPTIONS);
export const SLEEVE_LABELS = labelMap(SLEEVE_OPTIONS);
export const GARMENT_LENGTH_LABELS = labelMap(GARMENT_LENGTH_OPTIONS);
export const SLIT_POSITION_LABELS = labelMap(SLIT_POSITION_OPTIONS);
export const HEM_POSITION_LABELS = labelMap(HEM_POSITION_OPTIONS);

function labelMap<T extends string>(options: { value: T; label: string }[]): Record<T, string> {
  return options.reduce((acc, o) => {
    acc[o.value] = o.label;
    return acc;
  }, {} as Record<T, string>);
}

// Giyim dışı kategoriler — kesim/modest kriterleri anlamsız.
const NON_GARMENT = new Set(["ayakkabi", "canta", "aksesuar", "diger"]);

// Kategori seçili değilken (null) tüm giyim alanları gösterilir; kullanıcı
// engellenmez. Görünürlük, Aşama 1 skorlama eşlemesiyle uyumludur.
export function isGarmentCategory(category: string | null): boolean {
  return !category || !NON_GARMENT.has(category);
}

export function showLining(category: string | null): boolean {
  return isGarmentCategory(category);
}

export function showSlit(category: string | null): boolean {
  return !category || category === "alt_giyim" || category === "elbise";
}

export function showSleeve(category: string | null): boolean {
  return (
    !category || category === "ust_giyim" || category === "elbise" || category === "dis_giyim"
  );
}

// Ürün boyu: elbise/etek/tunik odaklı (etek=alt_giyim, tunik=ust_giyim).
export function showGarmentLength(category: string | null): boolean {
  return (
    !category ||
    category === "elbise" ||
    category === "alt_giyim" ||
    category === "ust_giyim"
  );
}

// ── Güvence Rozeti ──────────────────────────────────────────────────────────

// Rozetin göründüğü modest_score eşiği.
export const MODEST_BADGE_MIN = 4;

export function qualifiesForModestBadge(score: number | null | undefined): boolean {
  return score != null && score >= MODEST_BADGE_MIN;
}

export type LengthReference = {
  model_height_cm?: number | null;
  hem_position?: HemPosition | null;
  touches_ground?: boolean | null;
};

export type ModestFields = {
  opacity_score?: number | null;
  lining_type?: LiningType | null;
  slit_info?: SlitInfo | null;
  sleeve_length?: SleeveLength | null;
  length_reference?: LengthReference | null;
};

// Rozet açılımı için insan-okunur satırlar üretir. Yalnızca mevcut/olumlu
// veriyi gösterir; eksik alanlar hakkında olumsuz ifade yazmaz.
export function formatModestBreakdown(fields: ModestFields): string[] {
  const lines: string[] = [];

  if (fields.opacity_score != null) {
    lines.push(
      fields.opacity_score >= 4
        ? `Opaklık ${fields.opacity_score}/5 — iç göstermez`
        : `Opaklık ${fields.opacity_score}/5`
    );
  }

  if (fields.lining_type === "tam_boy") lines.push("Tam boy astarlı");
  else if (fields.lining_type === "kismi") lines.push("Kısmi astarlı");

  const slit = fields.slit_info;
  if (!slit || slit.exists === false) {
    lines.push("Yırtmaç yok");
  } else if (slit.exists) {
    const pos = slit.position ? SLIT_POSITION_LABELS[slit.position] : null;
    const depth = typeof slit.depth_cm === "number" ? `${slit.depth_cm} cm` : null;
    lines.push([pos, "yırtmaç", depth].filter(Boolean).join(" "));
  }

  if (fields.sleeve_length === "uzun") lines.push("Uzun kollu");
  else if (fields.sleeve_length === "uzun_manset") lines.push("Uzun manşetli kollu");

  const ref = fields.length_reference;
  if (ref && (typeof ref.model_height_cm === "number" || ref.hem_position)) {
    const parts: string[] = [];
    if (typeof ref.model_height_cm === "number" && ref.model_height_cm > 0) {
      parts.push(`Model ${(ref.model_height_cm / 100).toFixed(2)} boyunda`);
    }
    if (ref.hem_position) {
      parts.push(`etek ucu ${HEM_POSITION_LABELS[ref.hem_position].toLocaleLowerCase("tr")}`);
    }
    if (parts.length > 0) lines.push(parts.join(", "));
  }

  return lines;
}
