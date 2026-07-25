// Beden Pasaportu veri katmanı (Faz 4). HASSAS veri — yalnızca satır sahibi
// için okunur/yazılır (RLS zorluyor: bkz. db/body_passports.sql). Bu veriler
// hiçbir public response'a, başka kullanıcıya veya satıcıya SIZMAZ.
import { supabase } from "@/app/utils/supabase";

// 5 nötr geometri adı — "ideal/sorun" dili YOK, yalnızca ölçü ilişkisi.
// (profiles.body_type 4 tiplidir; pasaport ek olarak 'elma'yı da destekler.)
export type PassportBodyType =
  | "kum_saati"
  | "armut"
  | "elma"
  | "dikdortgen"
  | "ters_ucgen";

export type FitPreference = "dar_severim" | "tam_beden" | "bol_severim";
export type Verdict = "dar_geldi" | "tam_oldu" | "bol_geldi";

export type UsualSizes = {
  ust?: string;
  alt?: string;
  ayakkabi?: string;
};

export type ReferenceGarment = {
  brand: string;
  category: string;
  size: string;
  verdict: Verdict;
};

export type BodyPassport = {
  height_cm: number | null;
  weight_kg: number | null;
  body_type: PassportBodyType | null;
  fit_preference: FitPreference;
  usual_sizes: UsualSizes | null;
  reference_garments: ReferenceGarment[] | null;
};

export const MAX_REFERENCE_GARMENTS = 5;

export const BODY_TYPE_OPTIONS: {
  value: PassportBodyType;
  label: string;
  description: string;
}[] = [
  { value: "kum_saati", label: "Kum Saati", description: "Omuz ve kalça dengeli, bel ince." },
  { value: "armut", label: "Armut", description: "Kalça, omuzdan biraz daha belirgin." },
  { value: "elma", label: "Elma", description: "Orta bölge, omuz ve kalçadan daha belirgin." },
  { value: "dikdortgen", label: "Dikdörtgen", description: "Omuz, bel ve kalça birbirine yakın." },
  { value: "ters_ucgen", label: "Ters Üçgen", description: "Omuzlar, kalçadan daha belirgin." },
];

export const FIT_PREFERENCE_OPTIONS: { value: FitPreference; label: string }[] = [
  { value: "dar_severim", label: "Dar severim" },
  { value: "tam_beden", label: "Tam beden" },
  { value: "bol_severim", label: "Bol severim" },
];

export const VERDICT_OPTIONS: { value: Verdict; label: string }[] = [
  { value: "dar_geldi", label: "Dar geldi" },
  { value: "tam_oldu", label: "Tam oldu" },
  { value: "bol_geldi", label: "Bol geldi" },
];

// Serbest metin marka alanına yardımcı öneriler (bağlayıcı değil).
export const POPULAR_BRANDS = [
  "Zara", "Mango", "H&M", "Bershka", "Pull&Bear", "Stradivarius",
  "LC Waikiki", "Koton", "DeFacto", "Uniqlo", "Nike", "Adidas",
];

export function emptyPassport(): BodyPassport {
  return {
    height_cm: null,
    weight_kg: null,
    body_type: null,
    fit_preference: "tam_beden",
    usual_sizes: null,
    reference_garments: [],
  };
}

type Row = {
  height_cm: number | null;
  weight_kg: number | null;
  body_type: PassportBodyType | null;
  fit_preference: FitPreference | null;
  usual_sizes: UsualSizes | null;
  reference_garments: ReferenceGarment[] | null;
};

// Kendi pasaportunu oku (RLS: yalnızca auth.uid() satırı döner).
export async function loadPassport(
  userId: string,
): Promise<BodyPassport | null> {
  const { data, error } = await supabase
    .from("body_passports")
    .select(
      "height_cm, weight_kg, body_type, fit_preference, usual_sizes, reference_garments",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as Row;
  return {
    height_cm: row.height_cm,
    weight_kg: row.weight_kg,
    body_type: row.body_type,
    fit_preference: row.fit_preference ?? "tam_beden",
    usual_sizes: row.usual_sizes,
    reference_garments: row.reference_garments ?? [],
  };
}

// usual_sizes'ta boş alanları temizle (null'a indir).
function cleanSizes(s: UsualSizes | null): UsualSizes | null {
  if (!s) return null;
  const out: UsualSizes = {};
  if (s.ust?.trim()) out.ust = s.ust.trim();
  if (s.alt?.trim()) out.alt = s.alt.trim();
  if (s.ayakkabi?.trim()) out.ayakkabi = s.ayakkabi.trim();
  return Object.keys(out).length ? out : null;
}

export async function savePassport(
  userId: string,
  passport: BodyPassport,
): Promise<{ error: string | null }> {
  const refs = (passport.reference_garments ?? [])
    .filter((r) => r.brand.trim() && r.category && r.size.trim())
    .slice(0, MAX_REFERENCE_GARMENTS)
    .map((r) => ({
      brand: r.brand.trim(),
      category: r.category,
      size: r.size.trim(),
      verdict: r.verdict,
    }));

  const { error } = await supabase.from("body_passports").upsert({
    user_id: userId,
    height_cm: passport.height_cm,
    weight_kg: passport.weight_kg,
    body_type: passport.body_type,
    fit_preference: passport.fit_preference,
    usual_sizes: cleanSizes(passport.usual_sizes),
    reference_garments: refs.length ? refs : null,
    updated_at: new Date().toISOString(),
  });
  return { error: error ? error.message : null };
}

// "Verilerimi sil" — hard delete.
export async function deletePassport(
  userId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("body_passports")
    .delete()
    .eq("user_id", userId);
  return { error: error ? error.message : null };
}

// Öneri güveni için doluluk oranı (0-1). Aşama 3 confidence'ı buna dayanır.
export function passportCompleteness(p: BodyPassport): number {
  let filled = 0;
  const total = 5;
  if (p.height_cm) filled++;
  if (p.body_type) filled++;
  if (p.usual_sizes && Object.keys(p.usual_sizes).length) filled++;
  if (p.fit_preference) filled++;
  if (p.reference_garments && p.reference_garments.length) filled++;
  return filled / total;
}
