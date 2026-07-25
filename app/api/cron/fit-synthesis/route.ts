import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { synthesizeFit, type FitFeedback } from "@/lib/ai/fit-synthesis";

// Günlük batch: ürün YORUMLARINDAN (comments) kalıp/kumaş sinyali sentezler ve
// products.fit_feedback'e yazar. Vercel Cron tetikler (bkz. vercel.json).
// GERÇEK ZAMANLI DEĞİL. Kota: ≤50 ürün/çalıştırma, ürün başı ≤30 yorum, günde 1.

export const maxDuration = 300; // sn — batch uzun sürebilir

const MAX_PRODUCTS = 50;
const MAX_COMMENTS_PER_PRODUCT = 30;
const MIN_NEW_COMMENTS = 3;
const COMMENT_WINDOW = 800; // en yeni N yorumu tara

type CommentRow = { product_id: string | null; content: string; created_at: string };
type ProductRow = { id: string; fit_feedback: FitFeedback | null };

export async function POST(request: NextRequest) {
  // Güvenlik: yalnızca CRON_SECRET ile tetiklenir (Vercel Cron bu header'ı ekler).
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY tanımlı değil." },
      { status: 500 },
    );
  }

  // Service-role: products.fit_feedback (RLS owner-only) yazmak için gerekli.
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey);

  // 1) En yeni yorumları tara, ürün bazında topla.
  const { data: comments, error: commentsErr } = await supabase
    .from("comments")
    .select("product_id, content, created_at")
    .not("product_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(COMMENT_WINDOW);

  if (commentsErr) {
    return NextResponse.json({ error: commentsErr.message }, { status: 500 });
  }

  const byProduct = new Map<string, CommentRow[]>();
  for (const c of (comments ?? []) as CommentRow[]) {
    if (!c.product_id || !c.content?.trim()) continue;
    const list = byProduct.get(c.product_id) ?? [];
    list.push(c);
    byProduct.set(c.product_id, list);
  }

  if (byProduct.size === 0) {
    return NextResponse.json({ processed: 0, updated: 0, skipped: 0 });
  }

  // 2) Bu ürünlerin mevcut fit_feedback'ini çek (son sync zamanı için).
  const productIds = [...byProduct.keys()];
  const { data: products } = await supabase
    .from("products")
    .select("id, fit_feedback")
    .in("id", productIds);

  const syncedAt = new Map<string, string | null>();
  for (const p of (products ?? []) as ProductRow[]) {
    syncedAt.set(p.id, p.fit_feedback?.synced_at ?? null);
  }

  // 3) Aday: son sync'ten beri 3+ yeni yorumu olanlar (hiç sync yoksa toplam 3+).
  const candidates: string[] = [];
  for (const [pid, list] of byProduct) {
    const last = syncedAt.get(pid) ?? null;
    const newCount = last
      ? list.filter((c) => c.created_at > last).length
      : list.length;
    if (newCount >= MIN_NEW_COMMENTS) candidates.push(pid);
  }

  // Kota: en fazla MAX_PRODUCTS.
  const batch = candidates.slice(0, MAX_PRODUCTS);

  let updated = 0;
  for (const pid of batch) {
    const contents = (byProduct.get(pid) ?? [])
      .slice(0, MAX_COMMENTS_PER_PRODUCT)
      .map((c) => c.content);

    const synth = await synthesizeFit(contents);
    if (!synth) continue;

    const { error: updErr } = await supabase
      .from("products")
      .update({ fit_feedback: synth.feedback })
      .eq("id", pid);
    if (!updErr) updated++;
  }

  return NextResponse.json({
    processed: batch.length,
    updated,
    skipped: candidates.length - batch.length,
  });
}

// Vercel Cron GET ile de çağırabilir; aynı mantığı paylaş.
export const GET = POST;
