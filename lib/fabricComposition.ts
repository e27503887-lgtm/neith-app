// Satıcının bildirdiği kumaş & kalıp bilgisi için sabitler ve yardımcılar.
// Bu modül lib/fabric.ts'ten (kombin motorunun katmanlama sözlüğü) ayrıdır:
// buradaki veriler kullanıcıdan toplanır, orada sabit bir eşlemedir.

// Kompozisyon malzemeleri (dropdown seçenekleri).
export type CompositionMaterial =
  | "pamuk"
  | "polyester"
  | "elastan"
  | "viskon"
  | "keten"
  | "yun"
  | "akrilik"
  | "naylon"
  | "ipek"
  | "deri"
  | "suni-deri"
  | "denim"
  | "diger";

export const MATERIAL_OPTIONS: { value: CompositionMaterial; label: string }[] = [
  { value: "pamuk", label: "Pamuk" },
  { value: "polyester", label: "Polyester" },
  { value: "elastan", label: "Elastan" },
  { value: "viskon", label: "Viskon" },
  { value: "keten", label: "Keten" },
  { value: "yun", label: "Yün" },
  { value: "akrilik", label: "Akrilik" },
  { value: "naylon", label: "Naylon" },
  { value: "ipek", label: "İpek" },
  { value: "deri", label: "Deri" },
  { value: "suni-deri", label: "Suni Deri" },
  { value: "denim", label: "Denim" },
  { value: "diger", label: "Diğer" },
];

export const MATERIAL_LABELS: Record<CompositionMaterial, string> = MATERIAL_OPTIONS.reduce(
  (acc, o) => {
    acc[o.value] = o.label;
    return acc;
  },
  {} as Record<CompositionMaterial, string>
);

// products.fabric_composition satırının şekli.
export type CompositionEntry = {
  material: CompositionMaterial;
  percent: number;
};

// Esneme payı: 0-4.
export type StretchLevel = 0 | 1 | 2 | 3 | 4;

export const STRETCH_OPTIONS: { value: StretchLevel; label: string }[] = [
  { value: 0, label: "Hiç esnemez" },
  { value: 1, label: "Az" },
  { value: 2, label: "Orta" },
  { value: 3, label: "Esnek" },
  { value: 4, label: "Çok esnek" },
];

// Kumaş kalınlığı / gramaj hissi.
export type FabricWeightFeel = "ince" | "orta" | "kalin";

export const FABRIC_WEIGHT_OPTIONS: { value: FabricWeightFeel; label: string }[] = [
  { value: "ince", label: "İnce" },
  { value: "orta", label: "Orta" },
  { value: "kalin", label: "Kalın" },
];

// Opaklık uç etiketleri (1-5 skala).
export const OPACITY_MIN_LABEL = "Şeffaf";
export const OPACITY_MAX_LABEL = "Tamamen opak";

// Elastan yüzdesinden esneme payı önerisi (yalnızca ön-doldurma):
// %0 → 0-1, %1-3 → 2, %3-5 → 3, %5+ → 4. Sınır çakışmalarında alt kümeyi seçer.
export function suggestStretchFromElastane(percent: number | null): StretchLevel | null {
  if (percent == null || Number.isNaN(percent)) return null;
  if (percent <= 0) return 0;
  if (percent <= 3) return 2;
  if (percent <= 5) return 3;
  return 4;
}

// Kompozisyonu tek satır etikete çevirir: "%95 Pamuk · %5 Elastan".
// Geçersiz/boş satırları ayıklar; hiç geçerli satır yoksa null döner.
export function formatComposition(
  entries: CompositionEntry[] | null | undefined
): string | null {
  if (!entries || entries.length === 0) return null;
  const parts = entries
    .filter((e) => Number.isFinite(e.percent) && e.percent > 0 && e.material in MATERIAL_LABELS)
    .map((e) => `%${e.percent} ${MATERIAL_LABELS[e.material]}`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

// Kompozisyon içindeki toplam elastan yüzdesini bulur.
export function elastanePercent(entries: CompositionEntry[]): number | null {
  const rows = entries.filter((e) => e.material === "elastan");
  if (rows.length === 0) return null;
  return rows.reduce((sum, e) => sum + (Number.isFinite(e.percent) ? e.percent : 0), 0);
}
