import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./surpriz.css";

// Bu route'un kendi tipografik sesi var; global Inter'i kullanmaz.
// `latin-ext` zorunlu: ı/ğ/ş/ç/ö/ü glyph'leri onunla geliyor.
const serif = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600"],
  variable: "--sp-font-serif",
  display: "swap",
});

const sans = DM_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--sp-font-sans",
  display: "swap",
});

// Gizli sürpriz: arama motorları indekslemesin, sekmede site adı geçmesin.
export const metadata: Metadata = {
  title: "🤍",
  robots: { index: false, follow: false },
};

export default function SurprizLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Kendi bağımsız kabuğu — global tema/font miras ALMAZ.
  //
  // Arka plan katmanı bilinçli olarak JS'siz: salt CSS animasyonu olduğu için
  // ana thread'i meşgul etmiyor ve sayfa etkileşimine (özellikle kaçan butonun
  // konum hesabına) hiç maliyet çıkarmıyor. `pointer-events: none` ile de
  // tıklamaların önünü kesmiyor.
  return (
    <div className={`${serif.variable} ${sans.variable} sp-root`}>
      <div className="sp-bg" aria-hidden="true">
        <span className="sp-blob sp-blob--rose" />
        <span className="sp-blob sp-blob--peach" />
        <span className="sp-blob sp-blob--lilac" />
        <div className="sp-motes">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className={`sp-mote sp-mote--${i + 1}`} />
          ))}
        </div>
        <span className="sp-grain" />
        <span className="sp-vignette" />
      </div>
      {children}
    </div>
  );
}
