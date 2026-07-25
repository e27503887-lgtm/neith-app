// Review Fit Sentezi (Faz 4, Aşama 4) — ürün yorumlarından kalıp/kumaş sinyali.
// Batch (cron) tarafında çalışır; ortak LLM zincirini (runChat) kullanır.
// LLM'e yalnızca yorum METNİ gider; kullanıcı adı/id ASLA.
import { runChat, type EngineName } from "@/lib/ai/outfit-engine";

export type SizeSignal = "buyuk" | "kucuk" | "tam" | "karisik";

export type FitFeedback = {
  size_signal: SizeSignal;
  size_ratio: number; // 0-1
  fabric_notes: string[];
  sample_count: number;
  synced_at: string;
};

const SIZE_SIGNALS: SizeSignal[] = ["buyuk", "kucuk", "tam", "karisik"];
const FABRIC_NOTE_WHITELIST = ["ince", "kalin", "sert", "yumusak", "kasiyor", "streç", "strec"];

const SYSTEM_PROMPT =
  "Türkçe ürün yorumlarından KALIP ve KUMAŞ sinyali çıkar. Yalnızca yorumlarda " +
  "AÇIKÇA geçen bilgiyi kullan, uydurma. Şu JSON'u döndür: " +
  '{"size_signal":"buyuk|kucuk|tam|karisik","size_ratio":0-1,"fabric_notes":["ince","kalin",...]}. ' +
  "size_ratio = beden hakkında yorum yapanlar içinde size_signal yönünde " +
  "olanların oranı (0-1). Beden hakkında yorum yoksa size_signal=\"tam\", " +
  "size_ratio=0. fabric_notes yalnızca kumaş hissi (ince/kalin/sert/yumusak) " +
  "için; yoksa boş dizi. Sadece JSON döndür.";

function stripFences(text: string): string {
  return text.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
}

// LLM ham çıktısını güvenli FitFeedback'e çevir (whitelist + clamp). Geçersizse null.
function parse(text: string, sampleCount: number): Omit<FitFeedback, "synced_at"> | null {
  let json: unknown;
  try {
    json = JSON.parse(stripFences(text));
  } catch {
    return null;
  }
  const obj = json as { size_signal?: unknown; size_ratio?: unknown; fabric_notes?: unknown };

  const signal =
    typeof obj.size_signal === "string" && SIZE_SIGNALS.includes(obj.size_signal as SizeSignal)
      ? (obj.size_signal as SizeSignal)
      : "tam";

  let ratio = typeof obj.size_ratio === "number" ? obj.size_ratio : 0;
  if (Number.isNaN(ratio)) ratio = 0;
  ratio = Math.max(0, Math.min(1, ratio));

  const notes = Array.isArray(obj.fabric_notes)
    ? obj.fabric_notes
        .filter((n): n is string => typeof n === "string")
        .map((n) => n.toLowerCase().trim())
        .filter((n) => FABRIC_NOTE_WHITELIST.includes(n))
    : [];

  return {
    size_signal: signal,
    size_ratio: ratio,
    fabric_notes: Array.from(new Set(notes)),
    sample_count: sampleCount,
  };
}

// Bir ürünün yorumlarını sentezle. Yorum yoksa/az ise veya LLM düşerse null.
export async function synthesizeFit(
  comments: string[],
): Promise<{ feedback: FitFeedback; engine: EngineName } | null> {
  const cleaned = comments.map((c) => c.trim()).filter(Boolean);
  if (cleaned.length === 0) return null;

  const result = await runChat([
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: cleaned.map((c, i) => `${i + 1}. ${c}`).join("\n") },
  ]);
  if (!result) return null;

  const parsed = parse(result.text, cleaned.length);
  if (!parsed) return null;

  return {
    feedback: { ...parsed, synced_at: new Date().toISOString() },
    engine: result.engine,
  };
}
