// "Ne Giysem?" LLM kombin motoru — SERVER-SIDE ONLY.
// Groq → OpenRouter → kural tabanlı fallback zinciri. API anahtarları yalnızca
// burada okunur; client bundle'a asla girmez (route handler'dan çağrılır).
//
// Bu modül saf motordur: hazır kompakt aday listeleri alır, kombin döndürür.
// Auth, rate limit, aday seçimi ve loglama route handler'ın sorumluluğudur.

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.1-8b-instant";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_MODEL = "meta-llama/llama-3.1-8b-instruct:free";

const OUTFIT_COUNT = 3;
const ROLE_ORDER = ["üst", "alt", "dış", "ayakkabı", "aksesuar"] as const;
const REQUIRED_ROLES = ["üst", "alt", "ayakkabı"];

// Kategori → kombin rolü (kural tabanlı fallback ve rol doğrulaması için).
const CATEGORY_ROLE: Record<string, (typeof ROLE_ORDER)[number]> = {
  ust_giyim: "üst",
  elbise: "üst",
  alt_giyim: "alt",
  dis_giyim: "dış",
  ayakkabi: "ayakkabı",
  canta: "aksesuar",
  aksesuar: "aksesuar",
};

export type CompactItem = {
  item_id: string;
  kategori: string | null;
  renk: string | null;
  kumas?: string | null;
  kalip?: string | null;
  fiyat?: number | null;
};

export type OutfitItem = {
  source: "wardrobe" | "marketplace";
  item_id: string;
  role: string;
};

export type Outfit = {
  title: string;
  reasoning_tr: string;
  items: OutfitItem[];
  weather_note_tr: string | null;
  missing_roles: string[];
};

export type EngineName = "groq" | "openrouter" | "rules";

export type GenerateResult = { outfits: Outfit[]; engine: EngineName };

export type GenerateParams = {
  occasion: string;
  dressCode?: string | null;
  weatherSummary?: string | null;
  budget?: number | null;
  bodyType?: string | null;
  lockedItemIds?: (string | number)[];
  wardrobe: CompactItem[];
  marketplace: CompactItem[];
};

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

// ── Prompt oluşturma ────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `Sen Neith'in stil danışmanısın. Kullanıcının etkinliğine, hava durumuna ve bütçesine göre, ÖNCE dolabındaki parçaları kullanarak baştan ayağa kombinler öneriyorsun. Eksik rolleri yalnızca sana verilen marketplace adaylarından tamamlarsın.

KURALLAR:
- SADECE sana verilen listelerdeki item_id'leri kullan. Asla ürün, id, marka veya fiyat UYDURMA.
- Fiyat, indirim veya stok hakkında HİÇBİR şey yazma; bunları sistem gösterir.
- Her kombinde önce "wardrobe" parçalarını tercih et; eksik rol kalırsa "marketplace" adaylarından ekle.
- Bir rolü hiç dolduramıyorsan o rolü missing_roles'a yaz.
- Hava durumunu dikkate al (soğuksa dış giyim ekle, yağış olasılığı yüksekse not düş). weather_note_tr'yi buna göre yaz, yoksa null bırak.
- reasoning_tr en fazla 2 cümle, sıcak ve öz Türkçe.
- ÇIKTIYI YALNIZCA geçerli JSON olarak ver. Markdown, açıklama, kod bloğu YOK.

Tam olarak 3 kombin üret. JSON şeması:
{
  "outfits": [
    {
      "title": "string",
      "reasoning_tr": "string (1-2 cümle)",
      "items": [
        { "source": "wardrobe" | "marketplace", "item_id": "string", "role": "üst|alt|dış|ayakkabı|aksesuar" }
      ],
      "weather_note_tr": "string | null",
      "missing_roles": ["string"]
    }
  ]
}`;

function buildUserMessage(params: GenerateParams): string {
  const dressCodeLine = params.dressCode ? ` (dress code: ${params.dressCode})` : "";
  const weatherSummary = params.weatherSummary ?? "bilgi yok";
  const budgetLine =
    params.budget != null ? `${params.budget} TL'ye kadar` : "yalnızca dolabımdakiler";
  const bodyTypeLine = params.bodyType ?? "belirtilmemiş";
  const lockedLine =
    params.lockedItemIds && params.lockedItemIds.length > 0
      ? `ZORUNLU PARÇALAR (her kombinde MUTLAKA olacak): ${params.lockedItemIds.join(", ")}`
      : "";

  return [
    `ETKİNLİK: ${params.occasion}${dressCodeLine}`,
    `TARİH & HAVA: ${weatherSummary}`,
    `BÜTÇE: ${budgetLine}`,
    `VÜCUT TİPİ: ${bodyTypeLine}`,
    lockedLine,
    "",
    "DOLABIMDAKİ PARÇALAR (öncelikli kullan):",
    JSON.stringify(params.wardrobe),
    "",
    "MARKETPLACE ADAYLARI (yalnızca eksik rolleri tamamla):",
    JSON.stringify(params.marketplace),
    "",
    "Yukarıdaki parçalardan 3 kombin üret ve şemaya birebir uyan JSON döndür.",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

// ── LLM çağrıları ───────────────────────────────────────────────────────────

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function extractContent(json: unknown): string | null {
  const content = (json as { choices?: { message?: { content?: string } }[] })?.choices?.[0]
    ?.message?.content;
  return typeof content === "string" ? content : null;
}

// Groq: 429/5xx'te exponential backoff ile 1 retry.
async function callGroq(messages: ChatMessage[]): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages,
          temperature: 0.7,
          response_format: { type: "json_object" },
        }),
      });
      if (res.ok) return extractContent(await res.json());
      if (res.status === 429 || res.status >= 500) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }
      return null;
    } catch {
      await sleep(500 * Math.pow(2, attempt));
    }
  }
  return null;
}

async function callOpenRouter(messages: ChatMessage[]): Promise<string | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages,
        temperature: 0.7,
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) return null;
    return extractContent(await res.json());
  } catch {
    return null;
  }
}

// ── JSON parse + doğrulama ──────────────────────────────────────────────────

function stripFences(text: string): string {
  return text
    .replace(/```(?:json)?/gi, "")
    .replace(/```/g, "")
    .trim();
}

function parseOutfits(text: string | null): Outfit[] | null {
  if (!text) return null;
  try {
    const json = JSON.parse(stripFences(text));
    const outfits = json?.outfits;
    return Array.isArray(outfits) ? (outfits as Outfit[]) : null;
  } catch {
    return null;
  }
}

// Bir sağlayıcıyı dener; parse edilemezse 1 kez düzeltme mesajıyla yeniden
// dener. Sağlayıcı tümüyle düşerse null döner (çağıran bir sonrakine geçer).
async function tryProvider(
  call: (messages: ChatMessage[]) => Promise<string | null>,
  messages: ChatMessage[]
): Promise<Outfit[] | null> {
  const first = await call(messages);
  if (first === null) return null;

  const parsed = parseOutfits(first);
  if (parsed) return parsed;

  const corrected = await call([
    ...messages,
    { role: "assistant", content: first },
    { role: "user", content: "Sadece geçerli JSON döndür, başka hiçbir metin ekleme." },
  ]);
  return parseOutfits(corrected);
}

// Ortak sohbet zinciri (Faz 4 beden danışmanı gibi başka görevler için
// yeniden kullanılır — kopyalama YOK). Groq → OpenRouter sırayla denenir;
// ham içerik + hangi motorun ürettiği döner. Çağıran kendi parse'ını yapar.
export type ChatResult = { text: string; engine: EngineName } | null;

export async function runChat(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
): Promise<ChatResult> {
  const groq = await callGroq(messages);
  if (groq !== null) return { text: groq, engine: "groq" };
  const openrouter = await callOpenRouter(messages);
  if (openrouter !== null) return { text: openrouter, engine: "openrouter" };
  return null;
}

// Guardrail: LLM metninden fiyat/indirim/stok iddialarını temizler. Fiyat
// YALNIZCA veritabanından render edilir; model metninden asla.
export function sanitizeOutfitText(text: string | null): string | null {
  if (text == null) return null;
  const cleaned = text
    .replace(/₺\s*\d[\d.,]*/gi, "")
    .replace(/\b\d[\d.,]*\s*(tl|₺|lira)\b/gi, "")
    .replace(/%\s*\d+/g, "")
    .replace(
      /\b(indirimli|indirim|kampanya|stokta|stok|tükeniyor|fırsat|ucuz|son\s+\d+\s+adet)\b/gi,
      ""
    )
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,!?])/g, "$1")
    .trim();
  return cleaned;
}

// Halüsinasyon koruması: LLM'in döndürdüğü her item_id gerçek listeyle
// doğrulanır. Listede olmayan item atılır, rolü missing_roles'a eklenir.
function validateOutfits(
  outfits: Outfit[],
  wardrobeIds: Set<string>,
  marketIds: Set<string>
): Outfit[] {
  return outfits.slice(0, OUTFIT_COUNT).map((outfit) => {
    const items: OutfitItem[] = [];
    const missing = new Set<string>(
      Array.isArray(outfit.missing_roles) ? outfit.missing_roles.map(String) : []
    );

    for (const item of Array.isArray(outfit.items) ? outfit.items : []) {
      const id = String(item?.item_id ?? "");
      const valid =
        item?.source === "wardrobe"
          ? wardrobeIds.has(id)
          : item?.source === "marketplace"
            ? marketIds.has(id)
            : false;
      if (valid) {
        items.push({ source: item.source, item_id: id, role: String(item.role ?? "") });
      } else if (item?.role) {
        missing.add(String(item.role));
      }
    }

    return {
      title: sanitizeOutfitText(typeof outfit.title === "string" ? outfit.title : "Kombin") || "Kombin",
      reasoning_tr:
        sanitizeOutfitText(typeof outfit.reasoning_tr === "string" ? outfit.reasoning_tr : "") ?? "",
      items,
      weather_note_tr: sanitizeOutfitText(
        typeof outfit.weather_note_tr === "string" ? outfit.weather_note_tr : null
      ),
      missing_roles: [...missing],
    };
  });
}

// ── Kural tabanlı fallback ──────────────────────────────────────────────────
// LLM zinciri tümüyle düşerse: adayları role göre gruplayıp deterministik
// kombinler kurar. Hiçbir harici çağrı yapmaz.

function roleOf(item: CompactItem): (typeof ROLE_ORDER)[number] | null {
  return item.kategori ? (CATEGORY_ROLE[item.kategori] ?? null) : null;
}

function buildRuleBasedOutfits(params: GenerateParams): Outfit[] {
  const byRole = new Map<string, OutfitItem[]>();
  const add = (item: CompactItem, source: "wardrobe" | "marketplace") => {
    const role = roleOf(item);
    if (!role) return;
    const list = byRole.get(role) ?? [];
    list.push({ source, item_id: item.item_id, role });
    byRole.set(role, list);
  };
  params.wardrobe.forEach((i) => add(i, "wardrobe")); // önce dolap
  params.marketplace.forEach((i) => add(i, "marketplace"));

  const tops = byRole.get("üst") ?? [];
  const count = Math.min(OUTFIT_COUNT, Math.max(1, tops.length));
  const outfits: Outfit[] = [];

  for (let i = 0; i < count; i++) {
    const items: OutfitItem[] = [];
    const pick = (role: string) => {
      const list = byRole.get(role);
      if (list && list.length > 0) items.push(list[i % list.length]);
    };
    pick("üst");
    pick("alt");
    pick("ayakkabı");
    pick("dış");
    pick("aksesuar");

    const present = new Set(items.map((it) => it.role));
    const missing = REQUIRED_ROLES.filter((r) => !present.has(r));

    outfits.push({
      title: `${params.occasion} için kombin ${i + 1}`,
      reasoning_tr: "Dolabındaki parçalardan dengeli bir kombin hazırladım.",
      items,
      weather_note_tr: null,
      missing_roles: missing,
    });
  }

  return outfits;
}

// ── Ana giriş ───────────────────────────────────────────────────────────────

export async function generateOutfits(params: GenerateParams): Promise<GenerateResult> {
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildUserMessage(params) },
  ];

  const wardrobeIds = new Set(params.wardrobe.map((i) => String(i.item_id)));
  const marketIds = new Set(params.marketplace.map((i) => String(i.item_id)));

  // Groq → OpenRouter → kurallar.
  const groq = await tryProvider(callGroq, messages);
  if (groq) return { outfits: validateOutfits(groq, wardrobeIds, marketIds), engine: "groq" };

  const openrouter = await tryProvider(callOpenRouter, messages);
  if (openrouter) {
    return { outfits: validateOutfits(openrouter, wardrobeIds, marketIds), engine: "openrouter" };
  }

  return { outfits: buildRuleBasedOutfits(params), engine: "rules" };
}
