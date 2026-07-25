This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## "Ne Giysem?" — bağlam & öneri motoru (Faz 3)

Tüm harici çağrılar server-side route handler'lardan yapılır; anahtarlar client bundle'a **asla** sızmaz. Hepsi kalıcı ücretsiz katman (kredi kartı gerektirmez).

`.env.local` (ve Vercel env vars) değişkenleri:

| Değişken | Servis | Not |
|---|---|---|
| `IPINFO_TOKEN` | IPinfo (IP→şehir/koordinat) | 50.000/ay. Boşsa IP çözümü atlanır, UI manuel şehir sorar. |
| (anahtarsız) | Open-Meteo (hava + geocoding) | 10.000/gün, anahtar gerekmez. |
| `GROQ_API_KEY` | Groq (Llama, kombin üretim beyni) | 30 istek/dk, 14.400/gün. Boşsa OpenRouter'a düşer. |
| `OPENROUTER_API_KEY` | OpenRouter (Groq fallback, `:free` model) | 50/gün. Boşsa kural tabanlı motora düşer. |

Motor fallback zinciri: Groq → OpenRouter → kural tabanlı. Her ikisi de boş/erişilemezse kullanıcı yine kombin görür (deterministik motor). Migration: `db/outfit_requests.sql`.

Migration: `db/weather_cache.sql` (Supabase SQL editöründe çalıştırın) — şehir+gün bazlı 3 saatlik hava cache'i + `profiles.city` kolonu.

Endpoint: `GET /api/context?date=YYYY-MM-DD` (Bearer token gerekli) → `{ city, date, temp_min, temp_max, precipitation_prob, wind, summary_tr, needs_city? }`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
