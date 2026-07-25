import type { Metadata } from "next";
import { Caveat, Gochi_Hand } from "next/font/google";
import { PALETTE } from "@/lib/birthday-config";
import "./scrapbook.css";

// El yapımı scrapbook tipografisi — global site fontlarından bağımsız.
const caveat = Caveat({
  subsets: ["latin"],
  variable: "--bd-hand-title",
});
const gochi = Gochi_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--bd-hand-body",
});

// Segment geneli: gizli sürpriz — arama motorları indekslemesin.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function KutlamaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Kendi bağımsız kabuğu: global tema/font miras ALMAZ. Full-bleed krem kağıt
  // zemin + nokta ızgara dokusu, doğrudan burada tanımlanır.
  return (
    <div
      className={`${caveat.variable} ${gochi.variable} bd-root`}
      style={
        {
          "--bd-paper": PALETTE.paper,
          "--bd-dot": PALETTE.dot,
          "--bd-brick": PALETTE.brick,
          "--bd-pink": PALETTE.pink,
          "--bd-honey": PALETTE.honey,
          "--bd-leaf": PALETTE.leaf,
          "--bd-sky": PALETTE.sky,
          "--bd-note": PALETTE.note,
          "--bd-ink": PALETTE.ink,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
