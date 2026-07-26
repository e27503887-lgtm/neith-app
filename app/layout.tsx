import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import { Inter } from "next/font/google";
import AppShell from "./components/AppShell";
import ServiceWorkerRegister from "./components/ServiceWorkerRegister";
import "./globals.css";

// Tek tipografik ses: Inter Variable. Değişken font olduğu için weight
// belirtilmez — 400–700 arası tüm ara değerler (UI için 510) kullanılabilir.
//
// `opsz` ekseni bilinçli olarak AÇILMADI: ikinci bir varyasyon ekseni woff2
// dosyasını kayda değer ölçüde büyütüyor ve Lighthouse ölçümünde fontlar
// sayfanın en ağır kalemi çıktı. Optik boyut düzeltmesinin görsel kazancı
// bu maliyeti karşılamıyor; hiyerarşi zaten `tracking` ile kuruluyor.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = "https://neithapp.com.tr";
const DEFAULT_TITLE = "Neith — Stilini Paylaş, Gardırobunu Sat";
const DEFAULT_DESCRIPTION =
  "Kombinlerini paylaş, ilham al, ikinci el gardırobunu sat. Moda ve sosyal ticaretin buluştuğu yer.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    siteName: "Neith",
    locale: "tr_TR",
    type: "website",
    images: [{ url: "/og-default.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: ["/og-default.png"],
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Neith",
  },
};

export const viewport: Viewport = {
  themeColor: "#08090A",
  colorScheme: "dark",
};

// Sistem dark-mode-only. `.dark` sınıfı sunucuda basılır: tema tespiti için
// render-blocking inline script yok, tema flash'ı yok, INP'ye maliyet yok.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`dark ${inter.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}
