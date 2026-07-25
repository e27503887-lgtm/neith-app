// Ximilar Fashion Tagging entegrasyonu — SERVER-SIDE ONLY.
// Bu modül yalnızca route handler'dan çağrılır; API token'ı asla client'a
// sızmamalıdır. Ximilar freemium/limitli olduğu için tüm akış XIMILAR_ENABLED
// bayrağı arkasındadır ve hata/limit durumunda sessizce manuel akışa düşer.

import type { CompositionMaterial } from "./fabricComposition";

export const XIMILAR_ENDPOINT = "https://api.ximilar.com/tagging/fashion/v2/tags";

// Ximilar'ın döndürebileceği materyal etiketlerini (EN/TR) bizim kompozisyon
// malzemelerimize eşler. Bilinmeyen etiketler yok sayılır.
const MATERIAL_MAP: Record<string, CompositionMaterial> = {
  cotton: "pamuk",
  pamuk: "pamuk",
  polyester: "polyester",
  elastane: "elastan",
  spandex: "elastan",
  lycra: "elastan",
  elastan: "elastan",
  viscose: "viskon",
  rayon: "viskon",
  viskon: "viskon",
  linen: "keten",
  keten: "keten",
  wool: "yun",
  "yün": "yun",
  yun: "yun",
  acrylic: "akrilik",
  akrilik: "akrilik",
  nylon: "naylon",
  polyamide: "naylon",
  naylon: "naylon",
  silk: "ipek",
  ipek: "ipek",
  leather: "deri",
  deri: "deri",
  "faux leather": "suni-deri",
  denim: "denim",
  jean: "denim",
};

// Ximilar kategori etiketlerini bizim kategori değerlerimize eşler.
const CATEGORY_MAP: Record<string, string> = {
  top: "ust_giyim",
  tops: "ust_giyim",
  shirt: "ust_giyim",
  "t-shirt": "ust_giyim",
  blouse: "ust_giyim",
  sweater: "ust_giyim",
  knitwear: "ust_giyim",
  bottom: "alt_giyim",
  bottoms: "alt_giyim",
  pants: "alt_giyim",
  trousers: "alt_giyim",
  jeans: "alt_giyim",
  skirt: "alt_giyim",
  dress: "elbise",
  dresses: "elbise",
  shoes: "ayakkabi",
  footwear: "ayakkabi",
  bag: "canta",
  bags: "canta",
  handbag: "canta",
  accessory: "aksesuar",
  accessories: "aksesuar",
  outerwear: "dis_giyim",
  coat: "dis_giyim",
  jacket: "dis_giyim",
};

export type XimilarSuggestion = {
  category: string | null;
  materials: CompositionMaterial[];
  // Satıcıya gösterilecek insan-okunur öneri metni ("Pamuklu üst" gibi).
  summary: string | null;
};

type RawTag = { name?: string; prob?: number } | string;

// Bir Ximilar kaydındaki etiketleri düz bir listeye indirger. Yanıt şekli
// sürümlere göre değişebildiği için savunmacı gezinir.
function collectTagNames(record: unknown): string[] {
  if (!record || typeof record !== "object") return [];
  const names: string[] = [];

  const pushTag = (t: RawTag) => {
    const name = typeof t === "string" ? t : t?.name;
    if (name) names.push(name.toLowerCase().trim());
  };

  const rec = record as Record<string, unknown>;

  // _tags: { "Category": [...], "Material": [...] } veya düz dizi olabilir.
  const tags = rec["_tags"];
  if (Array.isArray(tags)) {
    tags.forEach((t) => pushTag(t as RawTag));
  } else if (tags && typeof tags === "object") {
    Object.values(tags as Record<string, unknown>).forEach((group) => {
      if (Array.isArray(group)) group.forEach((t) => pushTag(t as RawTag));
    });
  }

  // _tags_simple: düz string dizisi.
  const simple = rec["_tags_simple"];
  if (Array.isArray(simple)) simple.forEach((t) => pushTag(t as RawTag));

  return names;
}

// Ximilar ham yanıtını bizim öneri modelimize çevirir. Eşleşme bulunamazsa
// ilgili alan null/boş kalır (öneri yoksa form dokunulmaz).
export function parseXimilarResponse(json: unknown): XimilarSuggestion {
  const records = (json as { records?: unknown[] })?.records;
  const first = Array.isArray(records) ? records[0] : undefined;
  const names = collectTagNames(first);

  const materials: CompositionMaterial[] = [];
  for (const name of names) {
    const mapped = MATERIAL_MAP[name];
    if (mapped && !materials.includes(mapped)) materials.push(mapped);
  }

  let category: string | null = null;
  for (const name of names) {
    if (CATEGORY_MAP[name]) {
      category = CATEGORY_MAP[name];
      break;
    }
  }

  const summaryParts: string[] = [];
  if (materials.length > 0) summaryParts.push(materials.join(" · "));
  if (category) summaryParts.push(category);
  const summary = summaryParts.length > 0 ? summaryParts.join(" — ") : null;

  return { category, materials, summary };
}

// Ximilar Fashion Tagging'e base64 görsel gönderir. Başarısızlık/limitte
// null döner (çağıran taraf sessizce manuel akışa düşer). Ham yanıtı da
// döndürür ki auto_tags kolonuna kaydedilebilsin.
export async function fetchXimilarTags(
  imageBase64: string,
  token: string
): Promise<{ suggestion: XimilarSuggestion; raw: unknown } | null> {
  try {
    const res = await fetch(XIMILAR_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify({ records: [{ _base64: imageBase64 }] }),
    });

    if (!res.ok) {
      console.error("[ximilar] non-ok response", res.status);
      return null;
    }

    const json = await res.json();
    return { suggestion: parseXimilarResponse(json), raw: json };
  } catch (err) {
    console.error("[ximilar] request failed", err);
    return null;
  }
}
