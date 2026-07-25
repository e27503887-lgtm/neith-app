import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { fetchXimilarTags } from "@/lib/ximilar";

// Ximilar Fashion Tagging köprüsü. Feature flag SERVER-SIDE kontrol edilir;
// flag kapalıysa istek sessizce { enabled: false } döner ve form manuel akışta
// kalır (flag durumu client'a sızmaz). Token yalnızca burada kullanılır.
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");

  if (!token) {
    return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });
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
    return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });
  }

  // Flag kapalı veya token yok → sessizce devre dışı.
  const enabled = process.env.XIMILAR_ENABLED === "true";
  const ximilarToken = process.env.XIMILAR_API_TOKEN;
  if (!enabled || !ximilarToken) {
    return NextResponse.json({ enabled: false, suggestion: null });
  }

  let imageBase64: string | undefined;
  try {
    const body = await request.json();
    imageBase64 = typeof body?.image_base64 === "string" ? body.image_base64 : undefined;
  } catch {
    imageBase64 = undefined;
  }

  if (!imageBase64) {
    return NextResponse.json({ enabled: true, suggestion: null });
  }

  // Hata/limit fetchXimilarTags içinde yutulur ve null döner → sessiz düşüş.
  const result = await fetchXimilarTags(imageBase64, ximilarToken);

  if (!result) {
    return NextResponse.json({ enabled: true, suggestion: null });
  }

  return NextResponse.json({
    enabled: true,
    suggestion: result.suggestion,
    auto_tags: result.raw,
  });
}
