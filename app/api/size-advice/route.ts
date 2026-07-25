import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { runChat, sanitizeOutfitText } from "@/lib/ai/outfit-engine";

// Beden önerisi AÇIKLAMA cümlesi üretir. Beden KARARI istemci tarafında
// deterministik kuraldan gelir (lib/ai/size-advisor.ts); burada LLM yalnızca
// o kararı akıcı Türkçeye çevirir. LLM'e kullanıcı adı/id ASLA gönderilmez —
// sadece anonim ölçü/ürün verisi. Fiyat/stok metinden temizlenir.

type Body = {
  recommendedSize: string;
  productFit: string | null;
  stretchLevel: number | null;
  fabric: string[]; // ["pamuk %95", "elastan %5"]
  fitPreference: string | null;
  anchorText: string | null;
  reviewSignal: { size_signal: string; ratio: number } | null;
};

// LLM düşerse deterministik şablon cümle.
function templateSentence(b: Body): string {
  const parts = [`Sana ${b.recommendedSize} öneririz.`];
  if (b.anchorText) parts.push(`Referansın (${b.anchorText}) baz alındı.`);
  if ((b.stretchLevel ?? 0) >= 3) parts.push("Kumaş esnek, rahat oturur.");
  else if (b.productFit === "dar") parts.push("Kalıp dar olduğu için bu beden daha rahat olur.");
  else if (b.productFit === "oversize" || b.productFit === "bol")
    parts.push("Kalıp bol olduğu için bu beden yeterli olur.");
  return parts.join(" ");
}

function parseSentence(text: string): string | null {
  try {
    const json = JSON.parse(text.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim());
    const s = json?.sentence;
    return typeof s === "string" && s.trim() ? s.trim() : null;
  } catch {
    return text.trim() || null;
  }
}

export async function POST(request: NextRequest) {
  // LLM kotasını korumak için oturum şartı — ama kullanıcı verisi LLM'e gitmez.
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser(token);
  if (!user) return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }
  if (!body?.recommendedSize) {
    return NextResponse.json({ error: "Eksik veri." }, { status: 400 });
  }

  const fallback = templateSentence(body);

  // Anonim bağlam — hiçbir kimlik bilgisi yok.
  const context = {
    recommended_size: body.recommendedSize,
    product_fit: body.productFit,
    stretch_level: body.stretchLevel,
    fabric: body.fabric,
    user_fit_preference: body.fitPreference,
    anchor: body.anchorText,
    review_signal: body.reviewSignal,
  };

  const result = await runChat([
    {
      role: "system",
      content:
        "Sen bir moda beden danışmanısın. Sana verilen recommended_size KARARINI " +
        "DEĞİŞTİRME. Yalnızca Türkçe, en fazla 2 kısa cümlede neden bu bedenin " +
        "önerildiğini açıkla. Fiyat, indirim veya stok yazma. Yanıtı " +
        '{"sentence": "..."} JSON formatında ver.',
    },
    { role: "user", content: JSON.stringify(context) },
  ]);

  if (!result) {
    return NextResponse.json({ sentence: fallback, engine: "rules" });
  }

  const sentence = sanitizeOutfitText(parseSentence(result.text)) || fallback;
  return NextResponse.json({ sentence, engine: result.engine });
}
