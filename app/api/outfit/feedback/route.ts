import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

// "Ne Giysem?" dönüşüm ölçümü: bir öneri kaydedildiğinde/sepete eklendiğinde
// ilgili outfit_requests satırını işaretler. Ürün analitiği — dark pattern değil.
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token);
  if (userError || !user) return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const requestId = body?.request_id;
  const type = body?.type;
  if (!requestId || (type !== "save" && type !== "cart")) {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const patch =
    type === "save" ? { resulted_in_save: true } : { resulted_in_cart: true };

  // RLS zaten yalnızca kendi satırının güncellenmesine izin verir.
  await supabase.from("outfit_requests").update(patch).eq("id", requestId).eq("user_id", user.id);

  return NextResponse.json({ ok: true });
}
