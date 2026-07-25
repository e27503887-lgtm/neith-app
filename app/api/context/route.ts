import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { addDays, differenceInCalendarDays, format } from "date-fns";

// "Ne Giysem?" bağlam servisi: konum (profil şehri > IPinfo) + Open-Meteo hava
// tahmini. Tüm harici çağrılar server-side; anahtarlar client'a sızmaz.
// Sonuç (city, forecast_date) bazında weather_cache'te 3 saat tutulur.

const CACHE_TTL_MS = 3 * 60 * 60 * 1000;

type WeatherContext = {
  city: string | null;
  date: string;
  temp_min: number | null;
  temp_max: number | null;
  precipitation_prob: number | null;
  wind: number | null;
  summary_tr: string | null;
  needs_city?: boolean;
};

// WMO hava kodu → kısa Türkçe durum (özet metni için).
function weatherCodeLabel(code: number | null | undefined): string {
  if (code == null) return "";
  if (code === 0) return "açık";
  if (code <= 2) return "parçalı bulutlu";
  if (code === 3) return "bulutlu";
  if (code <= 48) return "sisli";
  if (code <= 67) return "yağmurlu";
  if (code <= 77) return "karlı";
  if (code <= 82) return "sağanaklı";
  if (code <= 86) return "kar sağanaklı";
  return "fırtınalı";
}

function relativeDayLabel(target: Date): string {
  const diff = differenceInCalendarDays(target, new Date());
  if (diff === 0) return "bugün";
  if (diff === 1) return "yarın";
  return format(target, "d.MM");
}

function buildSummary(ctx: WeatherContext, target: Date, code: number | null): string {
  const parts: string[] = [];
  if (ctx.city) parts.push(ctx.city);
  const cond = weatherCodeLabel(code);
  parts.push([relativeDayLabel(target), cond].filter(Boolean).join(" "));
  if (ctx.temp_min != null && ctx.temp_max != null) {
    parts.push(`${Math.round(ctx.temp_min)}-${Math.round(ctx.temp_max)}°C`);
  }
  if (ctx.precipitation_prob != null) {
    parts.push(ctx.precipitation_prob >= 40 ? "yağış olası" : "yağış beklenmiyor");
  }
  return parts.join(", ");
}

// Şehirden koordinat — Open-Meteo geocoding (anahtarsız, ücretsiz).
async function geocodeCity(city: string): Promise<{ lat: number; lon: number; name: string } | null> {
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=tr&format=json`
    );
    if (!res.ok) return null;
    const json = await res.json();
    const hit = json?.results?.[0];
    if (!hit) return null;
    return { lat: hit.latitude, lon: hit.longitude, name: hit.name ?? city };
  } catch {
    return null;
  }
}

// IP'den şehir + koordinat — IPinfo (server-side, tokenlı).
async function ipLookup(ip: string): Promise<{ lat: number; lon: number; city: string } | null> {
  const token = process.env.IPINFO_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://ipinfo.io/${ip}?token=${token}`);
    if (!res.ok) return null;
    const json = await res.json();
    const loc = typeof json?.loc === "string" ? json.loc.split(",") : null;
    if (!loc || loc.length !== 2 || !json.city) return null;
    return { lat: Number(loc[0]), lon: Number(loc[1]), city: json.city };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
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

  // Hedef gün (varsayılan: yarın).
  const url = new URL(request.url);
  const dateParam = url.searchParams.get("date");
  const target = dateParam ? new Date(dateParam) : addDays(new Date(), 1);
  const forecastDate = format(target, "yyyy-MM-dd");

  // 1) Konum: profil şehri varsa IPinfo atlanır.
  const { data: profile } = await supabase
    .from("profiles")
    .select("city")
    .eq("id", user.id)
    .maybeSingle();

  let city: string | null = profile?.city?.trim() || null;
  let coords: { lat: number; lon: number } | null = null;

  if (city) {
    const geo = await geocodeCity(city);
    if (geo) {
      city = geo.name;
      coords = { lat: geo.lat, lon: geo.lon };
    }
  } else {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "";
    const lookup = ip ? await ipLookup(ip) : null;
    if (lookup) {
      city = lookup.city;
      coords = { lat: lookup.lat, lon: lookup.lon };
    }
  }

  // IPinfo/geocoding düştü ve şehir yok → UI manuel şehir soracak.
  if (!coords || !city) {
    return NextResponse.json({
      city: null,
      date: forecastDate,
      temp_min: null,
      temp_max: null,
      precipitation_prob: null,
      wind: null,
      summary_tr: null,
      needs_city: true,
    } satisfies WeatherContext);
  }

  // 2) Cache kontrolü (3 saat).
  const { data: cached } = await supabase
    .from("weather_cache")
    .select("payload, fetched_at")
    .eq("city", city)
    .eq("forecast_date", forecastDate)
    .maybeSingle();

  if (cached && Date.now() - new Date(cached.fetched_at).getTime() < CACHE_TTL_MS) {
    return NextResponse.json(cached.payload as WeatherContext);
  }

  // 3) Open-Meteo tahmini. Düşerse hava bağlamı olmadan devam.
  const base: WeatherContext = {
    city,
    date: forecastDate,
    temp_min: null,
    temp_max: null,
    precipitation_prob: null,
    wind: null,
    summary_tr: city,
  };

  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,weather_code` +
        `&timezone=auto&forecast_days=3`
    );
    if (res.ok) {
      const json = await res.json();
      const days: string[] = json?.daily?.time ?? [];
      const idx = days.indexOf(forecastDate);
      if (idx >= 0) {
        const code = json.daily.weather_code?.[idx] ?? null;
        base.temp_min = json.daily.temperature_2m_min?.[idx] ?? null;
        base.temp_max = json.daily.temperature_2m_max?.[idx] ?? null;
        base.precipitation_prob = json.daily.precipitation_probability_max?.[idx] ?? null;
        base.wind = json.daily.wind_speed_10m_max?.[idx] ?? null;
        base.summary_tr = buildSummary(base, target, code);
      }
    }
  } catch {
    // Sessiz düşüş — hava alanları null kalır, motor devam eder.
  }

  // 4) Cache'e yaz (best-effort).
  await supabase
    .from("weather_cache")
    .upsert(
      { city, forecast_date: forecastDate, payload: base, fetched_at: new Date().toISOString() },
      { onConflict: "city,forecast_date" }
    );

  return NextResponse.json(base);
}
