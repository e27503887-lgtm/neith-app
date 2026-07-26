import { createOpenAI } from "@ai-sdk/openai";
import { createClient } from "@supabase/supabase-js";
import { streamObject } from "ai";
import { outfitResponseSchema } from "@/app/style-assistant/schema";
import { fetchCandidateProducts } from "@/app/style-assistant/products";

/** Kullanıcı başına saatlik üretim hakkı. */
const HOURLY_LIMIT = 10;

/** Hangi sağlayıcının kullanıldığı — kullanım kaydına yazılır. */
function providerName() {
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.OPENROUTER_API_KEY) return "openrouter";
  if (process.env.GROQ_API_KEY) return "groq";
  return "none";
}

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

/**
 * Kimlik doğrulama + oran limiti.
 *
 * Bu endpoint her istekte para harcıyor (LLM çağrısı + katalogun tamamı
 * prompt'ta). Korumasız bırakılırsa URL'yi bulan herkes krediyi yakabilir,
 * o yüzden iki kapı var: geçerli oturum ve kullanıcı başına saatlik hak.
 *
 * Sayım hatası HAK VERMEZ, reddeder. Tablo yoksa ya da sorgu düşerse
 * "limitsiz" varsaymak, korumanın tamamen devre dışı kalması demekti —
 * maliyet taşıyan bir uçta yanlış taraf.
 */
async function authorize(request: Request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) {
    return {
      ok: false as const,
      response: Response.json({ error: "Giriş yapmalısın." }, { status: 401 }),
    };
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token);

  if (userError || !user) {
    return {
      ok: false as const,
      response: Response.json({ error: "Giriş yapmalısın." }, { status: 401 }),
    };
  }

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await supabase
    .from("style_assistant_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", hourAgo);

  if (countError) {
    return {
      ok: false as const,
      response: Response.json(
        { error: "Kullanım limiti okunamadı. db/style_assistant_requests.sql çalıştırıldı mı?" },
        { status: 503 }
      ),
    };
  }

  if ((count ?? 0) >= HOURLY_LIMIT) {
    return {
      ok: false as const,
      response: Response.json({ error: "rate_limit" }, { status: 429 }),
    };
  }

  return { ok: true as const, userId: user.id, supabase };
}

export async function POST(request: Request) {
  const model = resolveModel();
  if (!model) {
    return Response.json(
      { error: "Yapay zeka sağlayıcısı yapılandırılmamış." },
      { status: 503 }
    );
  }

  const auth = await authorize(request);
  if (!auth.ok) return auth.response;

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

  // Kullanım kaydı akıştan ÖNCE yazılır. Akış bittikten sonra yazsaydık,
  // kullanıcı isteği yarıda kesince kayıt hiç düşmez ve limit atlatılabilirdi.
  // Yazma başarısız olursa üretimi engellemeyiz — limit bir sonraki istekte
  // yine devreye girer, ama kullanıcı ödediği isteği kaybetmez.
  await auth.supabase
    .from("style_assistant_requests")
    .insert({ user_id: auth.userId, prompt_chars: prompt.length, provider: providerName() });

  // NOT: `streamObject` AI SDK v7'de deprecated ("streamText + output"
  // öneriliyor). Bilinçli tercih: istemcideki `useObject` bu akışın kısmi
  // JSON protokolünü bekliyor ve `streamText`in output modu farklı bir
  // gövde üretiyor. İkisi birlikte taşınmalı; ayrı ayrı değiştirmek akışı
  // sessizce bozar.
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
