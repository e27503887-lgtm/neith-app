// Beden önerisi — DETERMİNİSTİK kural motoru (Faz 4, Aşama 3).
// Burada LLM YOK: beden KARARI tamamen kuraldan çıkar. LLM yalnızca bu çıktının
// açıklama cümlesini üretir (app/api/size-advice). Hem client hem server'da
// çalışır (saf fonksiyon, supabase/fetch içermez).
import {
  passportCompleteness,
  type BodyPassport,
  type Verdict,
} from "@/lib/bodyPassport";

export type ReviewSignal = {
  size_signal: "buyuk" | "kucuk" | "tam" | "karisik";
  size_ratio: number; // 0-1
  sample_count: number;
} | null;

export type SizeProduct = {
  category: string | null;
  fit: string | null; // products.fit: "dar" | "normal" | "bol" | "oversize"
  stretch_level: number | null;
};

export type Confidence = "yuksek" | "orta" | "dusuk";

export type SizeRecommendation = {
  // ok: öneri var · need_more: pasaport var ama yeterli veri yok · no_passport:
  // pasaport yok · skip: bu kategoride beden önerisi anlamsız (çanta/aksesuar)
  status: "ok" | "need_more" | "no_passport" | "skip";
  recommendedSize: string | null;
  confidence: Confidence;
  anchorText: string | null; // "Zara M tam oldu" — LLM'e bağlam ipucu
  reasonCodes: string[];
};

const LETTER_SCALE = ["XS", "S", "M", "L", "XL", "XXL"];

type Axis = "ust" | "alt" | "ayakkabi" | null;

function sizeAxis(category: string | null): Axis {
  switch (category) {
    case "ust_giyim":
    case "elbise":
    case "dis_giyim":
    case "diger":
      return "ust";
    case "alt_giyim":
      return "alt";
    case "ayakkabi":
      return "ayakkabi";
    default:
      return null; // canta, aksesuar → beden önerisi yok
  }
}

// Bedeni delta adım kaydır. Harf ekseni XS..XXL; sayısal alt 2'şer; ayakkabı 1'er.
function stepSize(size: string, delta: number, axis: Axis): string {
  const trimmed = size.trim().toUpperCase();
  const letterIdx = LETTER_SCALE.indexOf(trimmed);
  if (letterIdx !== -1) {
    const next = Math.min(LETTER_SCALE.length - 1, Math.max(0, letterIdx + delta));
    return LETTER_SCALE[next];
  }
  const num = parseInt(size, 10);
  if (!Number.isNaN(num)) {
    const step = axis === "ayakkabi" ? 1 : 2;
    return String(num + delta * step);
  }
  return size; // çözülemeyen beden → olduğu gibi
}

const VERDICT_DELTA: Record<Verdict, number> = {
  tam_oldu: 0,
  dar_geldi: 1, // o beden dar geldiyse bir büyük öner
  bol_geldi: -1,
};

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function isEmptyPassport(p: BodyPassport): boolean {
  return (
    !p.height_cm &&
    !p.weight_kg &&
    !p.body_type &&
    !(p.usual_sizes && Object.keys(p.usual_sizes).length) &&
    !(p.reference_garments && p.reference_garments.length)
  );
}

export function recommendSize(
  passport: BodyPassport | null,
  product: SizeProduct,
  review: ReviewSignal = null,
): SizeRecommendation {
  const base: SizeRecommendation = {
    status: "no_passport",
    recommendedSize: null,
    confidence: "dusuk",
    anchorText: null,
    reasonCodes: [],
  };

  const axis = sizeAxis(product.category);
  if (axis === null) return { ...base, status: "skip" };

  if (!passport || isEmptyPassport(passport)) return base;

  const reasons: string[] = [];

  // 1) Anchor: önce aynı kategoride referans giysi, sonra usual_sizes.
  let anchorSize: string | null = null;
  let verdictDelta = 0;
  let anchorText: string | null = null;
  let hasCategoryRef = false;

  const ref = (passport.reference_garments ?? []).find(
    (r) => r.category === product.category,
  );
  if (ref) {
    anchorSize = ref.size;
    verdictDelta = VERDICT_DELTA[ref.verdict];
    anchorText = `${ref.brand} ${ref.size} (${ref.verdict.replace("_", " ")})`;
    hasCategoryRef = true;
    reasons.push(`ref:${ref.brand}:${ref.verdict}`);
  } else {
    const usual = passport.usual_sizes?.[axis];
    if (usual) {
      anchorSize = usual;
      reasons.push(`usual:${axis}`);
    }
  }

  if (!anchorSize) {
    // Pasaport var ama bu eksen için beden çıpası yok → daha fazla veri iste.
    return { ...base, status: "need_more", confidence: "dusuk", reasonCodes: reasons };
  }

  // 2) Düzeltmeler
  let adj = verdictDelta;

  const pref = passport.fit_preference;
  if (product.fit === "dar" && pref === "bol_severim") {
    adj += 1;
    reasons.push("fit:dar+bol_severim:+1");
  } else if ((product.fit === "oversize" || product.fit === "bol") && pref === "dar_severim") {
    adj -= 1;
    reasons.push("fit:bol+dar_severim:-1");
  }

  if ((product.stretch_level ?? 0) >= 3) {
    adj -= 1;
    reasons.push("stretch>=3:-1");
  }

  if (review && review.size_ratio >= 0.5) {
    if (review.size_signal === "buyuk") {
      adj -= 1;
      reasons.push("review:buyuk:-1");
    } else if (review.size_signal === "kucuk") {
      adj += 1;
      reasons.push("review:kucuk:+1");
    }
  }

  // Net düzeltme ±1 ile sınırlı (aşırı sıçrama yok).
  adj = clamp(adj, -1, 1);

  const recommendedSize = stepSize(anchorSize, adj, axis);

  // 3) Güven
  const completeness = passportCompleteness(passport);
  let confidence: Confidence;
  if (hasCategoryRef && completeness >= 0.6) confidence = "yuksek";
  else if (passport.usual_sizes?.[axis] || completeness >= 0.4) confidence = "orta";
  else confidence = "dusuk";

  return {
    status: "ok",
    recommendedSize,
    confidence,
    anchorText,
    reasonCodes: reasons,
  };
}
