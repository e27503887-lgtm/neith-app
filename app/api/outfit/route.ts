import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { generateOutfits, type CompactItem, type Outfit } from "@/lib/ai/outfit-engine";
import { selectCandidates, checkColorHarmony } from "@/lib/ai/candidate-selector";
import { COLOR_GROUP_LABELS, type ColorGroup } from "@/lib/colors";

// "Ne Giysem?" orkestrasyonu: auth → rate limit → dolap + aday seçimi →
// LLM motoru → (opsiyonel) Colormind sıralama → item hidrasyonu → loglama.
// Tüm harici çağrılar server-side.

const HOURLY_LIMIT = 5;

type HydratedItem = {
  source: "wardrobe" | "marketplace";
  role: string;
  id: string;
  title: string;
  image_url: string | null;
  price: number | null;
};

type HydratedOutfit = {
  title: string;
  reasoning_tr: string;
  weather_note_tr: string | null;
  missing_roles: string[];
  items: HydratedItem[];
};

type Detail = { title: string; image_url: string | null; price: number | null; hex: string | null };

export async function POST(request: NextRequest) {
  const started = Date.now();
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

  // Rate limit: son 1 saatte 5 istek.
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("outfit_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", hourAgo);
  if ((count ?? 0) >= HOURLY_LIMIT) {
    return NextResponse.json({ error: "rate_limit" }, { status: 429 });
  }

  const body = await request.json().catch(() => ({}));
  const occasionKey: string = typeof body?.occasion === "string" ? body.occasion : "gunluk";
  const occasionLabel: string =
    typeof body?.occasionLabel === "string" && body.occasionLabel.trim()
      ? body.occasionLabel.trim()
      : occasionKey;
  const dressCode: string | null = body?.dressCode ?? null;
  const weatherSummary: string | null = body?.weatherSummary ?? null;
  const tempMax: number | null = typeof body?.tempMax === "number" ? body.tempMax : null;
  const budget: number | null = typeof body?.budget === "number" && body.budget > 0 ? body.budget : null;
  const modestOnly: boolean = body?.modestOnly === true;
  const lockedItemIds: (string | number)[] = Array.isArray(body?.lockedItemIds)
    ? body.lockedItemIds
    : [];

  // Dolap parçaları + profil vücut tipi + beden pasaportu kalıp tercihi.
  const [{ data: wardrobeRows }, { data: profile }, { data: passport }] = await Promise.all([
    supabase
      .from("wardrobe_items")
      .select("id, label, category, dominant_color, color_group, fabric, image_url")
      .eq("user_id", user.id),
    supabase.from("profiles").select("body_type").eq("id", user.id).maybeSingle(),
    supabase
      .from("body_passports")
      .select("fit_preference")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const details = new Map<string, Detail>();

  const wardrobe: CompactItem[] = (wardrobeRows ?? []).map((r) => {
    const id = String(r.id);
    details.set(`wardrobe:${id}`, {
      title: r.label ?? "Dolap parçası",
      image_url: r.image_url ?? null,
      price: null,
      hex: r.dominant_color ?? null,
    });
    return {
      item_id: id,
      kategori: r.category,
      renk: r.color_group ? COLOR_GROUP_LABELS[r.color_group as ColorGroup] : null,
      kumas: r.fabric ?? null,
    };
  });

  // Marketplace adayları (pre-filter) + hidrasyon detayları.
  const marketplace = await selectCandidates(supabase, {
    occasion: occasionKey,
    budget,
    tempMax,
    modestOnly,
    fitPreference: passport?.fit_preference ?? null,
  });
  const marketIds = marketplace.map((m) => m.item_id);
  if (marketIds.length > 0) {
    const { data: prodRows } = await supabase
      .from("products")
      .select("id, title, image_url, price, dominant_color")
      .in("id", marketIds);
    (prodRows ?? []).forEach((p) => {
      details.set(`marketplace:${String(p.id)}`, {
        title: p.title ?? "Ürün",
        image_url: p.image_url ?? null,
        price: p.price ?? null,
        hex: p.dominant_color ?? null,
      });
    });
  }

  const result = await generateOutfits({
    occasion: occasionLabel,
    dressCode,
    weatherSummary,
    budget,
    bodyType: profile?.body_type ?? null,
    lockedItemIds,
    wardrobe,
    marketplace,
  });

  // Opsiyonel Colormind sıralaması: renk uyumu yüksek kombinler öne.
  const scored = await Promise.all(
    result.outfits.map(async (outfit) => {
      const hexes = outfit.items
        .map((it) => details.get(`${it.source}:${it.item_id}`)?.hex)
        .filter((h): h is string => !!h);
      const score = await checkColorHarmony(hexes);
      return { outfit, score };
    })
  );
  if (scored.some((s) => s.score != null)) {
    scored.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  }

  const hydrated: HydratedOutfit[] = scored.map(({ outfit }) => hydrate(outfit, details));

  // İstek kaydı (rate limit kaynağı + Aşama 6 analitiği).
  const { data: reqRow } = await supabase
    .from("outfit_requests")
    .insert({
      user_id: user.id,
      occasion: occasionLabel,
      engine: result.engine,
      latency_ms: Date.now() - started,
    })
    .select("id")
    .single();

  return NextResponse.json({
    outfits: hydrated,
    engine: result.engine,
    request_id: reqRow?.id ?? null,
    wardrobe_empty: wardrobe.length === 0,
  });
}

function hydrate(outfit: Outfit, details: Map<string, Detail>): HydratedOutfit {
  const items: HydratedItem[] = [];
  for (const it of outfit.items) {
    const d = details.get(`${it.source}:${it.item_id}`);
    if (!d) continue;
    items.push({
      source: it.source,
      role: it.role,
      id: it.item_id,
      title: d.title,
      image_url: d.image_url,
      price: d.price,
    });
  }
  return {
    title: outfit.title,
    reasoning_tr: outfit.reasoning_tr,
    weather_note_tr: outfit.weather_note_tr,
    missing_roles: outfit.missing_roles,
    items,
  };
}
