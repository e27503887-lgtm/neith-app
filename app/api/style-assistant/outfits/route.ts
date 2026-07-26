import { createOpenAI } from "@ai-sdk/openai";
import { streamObject } from "ai";
import { outfitResponseSchema } from "@/app/style-assistant/schema";
import { fetchCandidateProducts } from "@/app/style-assistant/products";

// Katalog her istekte tazedir; bu route asla önbelleğe alınmamalı.
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * Sağlayıcı seçimi.
 *
 * Spec doğrudan OpenAI + gpt-4o-mini istiyordu, fakat projede OPENAI_API_KEY
 * yok — mevcut anahtarlar GROQ, GEMINI ve OPENROUTER. OpenRouter OpenAI
 * uyumlu bir API sunduğu ve `openai/gpt-4o-mini`yi servis ettiği için, ek bir
 * hesap açmadan İSTENEN MODELİ kullanabiliyoruz.
 *
 * Sıralama bilinçli: gerçek bir OPENAI_API_KEY eklendiği an otomatik olarak
 * doğrudan OpenAI'ya geçer, kod değişikliği gerekmez.
 */
function resolveModel() {
  if (process.env.OPENAI_API_KEY) {
    return createOpenAI({ apiKey: process.env.OPENAI_API_KEY })("gpt-4o-mini");
  }

  if (process.env.OPENROUTER_API_KEY) {
    return createOpenAI({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseURL: "https://openrouter.ai/api/v1",
    })("openai/gpt-4o-mini");
  }

  if (process.env.GROQ_API_KEY) {
    // Son çare: gpt-4o-mini yok, yapılandırılmış çıktı veren en yakın model.
    return createOpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: "https://api.groq.com/openai/v1",
    })("llama-3.3-70b-versatile");
  }

  return null;
}

const SYSTEM_PROMPT = `Sen Neith'in stil asistanısın. Türkçe yazarsın.

Görevin: kullanıcının isteğine uygun kombinleri, SANA VERİLEN KATALOGDAN seçerek kurmak.

Kesin kurallar:
- Yalnızca katalogdaki ürünleri kullan. productIds alanına SADECE katalogda gördüğün id'leri yaz.
- Katalogda uygun ürün yoksa daha az kombin öner; ürün UYDURMA.
- Her kombinde 2-4 parça olsun ve parçalar farklı kategorilerden gelsin.
- aiReasoning'de somut ol: renk uyumu, siluet dengesi, kumaş kontrastı. Genel geçer laf etme.
- Kullanıcı bir ortam/etkinlik belirttiyse (ofis, davet, günlük) kombinler ona hizmet etmeli.`;

function catalogAsText(
  products: Awaited<ReturnType<typeof fetchCandidateProducts>>
) {
  return products
    .map(
      (p) =>
        `id:${p.id} | ${p.title} | kategori:${p.category ?? "?"} | stil:${
          p.style_tag ?? "?"
        } | renk:${p.color_group ?? "?"} | kalıp:${p.fit ?? "?"} | ${p.price}TL`
    )
    .join("\n");
}

export async function POST(request: Request) {
  const model = resolveModel();
  if (!model) {
    return Response.json(
      { error: "Yapay zeka sağlayıcısı yapılandırılmamış." },
      { status: 503 }
    );
  }

  let prompt = "";
  try {
    const body = await request.json();
    prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  } catch {
    return Response.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  if (!prompt) {
    return Response.json({ error: "Ne aradığını yaz." }, { status: 400 });
  }
  if (prompt.length > 500) {
    prompt = prompt.slice(0, 500);
  }

  let catalog: Awaited<ReturnType<typeof fetchCandidateProducts>>;
  try {
    catalog = await fetchCandidateProducts();
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Katalog okunamadı." },
      { status: 502 }
    );
  }

  if (catalog.length === 0) {
    return Response.json(
      { error: "Şu an stokta ürün yok." },
      { status: 409 }
    );
  }

  const result = streamObject({
    model,
    schema: outfitResponseSchema,
    schemaName: "OutfitSuggestions",
    system: SYSTEM_PROMPT,
    prompt: `Kullanıcının isteği: "${prompt}"

KATALOG (yalnızca bunlardan seç):
${catalogAsText(catalog)}`,
    temperature: 0.7,
  });

  // `useObject` istemcide kısmi JSON parçalarını okuduğu için düz metin akışı.
  return result.toTextStreamResponse();
}
