"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Home, Sparkles, Swords, Store, ShoppingBag } from "lucide-react";

const ICON_SIZE = 19;
const STROKE_WIDTH = 1.75;

const ITEMS = [
  { href: "/live", label: "Canlı Akış", icon: Home },
  { href: "/intelligence", label: "Stil Karnesi", icon: Sparkles },
  { href: "/#kombin-savasi", label: "Kombin Savaşı", icon: Swords },
  { href: "/listings", label: "İlanlar", icon: ShoppingBag },
  { href: "/stores", label: "Mağazalar", icon: Store },
];

/**
 * Masaüstü sol ray (≥1024px).
 *
 * Aktif durum ikon rengiyle değil, sol kenardaki 2px'lik aksan çubuğuyla
 * bildirilir — renk tek başına durum taşımaz (WCAG 1.4.1). Etiketler
 * `title` yerine hover'da açılan bir tooltip ile gelir; `title` mobil ve
 * klavye kullanıcılarına hiçbir şey vermiyordu, `sr-only` metin ekran
 * okuyucuya adı taşır.
 */
export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-30 hidden h-screen w-16 flex-col items-center border-r border-white/6 bg-canvas pb-6 pt-20 lg:flex">
      <nav aria-label="Kısayollar" className="flex flex-1 flex-col items-center gap-1">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          // Hash bağlantıları (ör. "/#kombin-savasi") aktiflik hesabına
          // girmez: `split("#")[0]` bunları "/"ye indirgediği için ana
          // sayfada "Kombin Savaşı" yanlışlıkla aktif görünüyordu.
          const isActive = !item.href.includes("#") && pathname === item.href;

          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 ease-in-out ${
                isActive ? "bg-white/6 text-primary" : "text-fg-subtle hover:bg-white/4 hover:text-fg"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden
                  className="absolute -left-[13px] h-5 w-0.5 rounded-full bg-primary"
                />
              )}
              <Icon size={ICON_SIZE} strokeWidth={STROKE_WIDTH} aria-hidden />
              <span className="sr-only">{item.label}</span>

              {/* Hover tooltip — 150ms, opacity geçişi, layout etkisi yok. */}
              <span
                aria-hidden
                className="pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-lg border border-white/8 bg-canvas-raised px-2.5 py-1.5 text-xs text-fg opacity-0 transition-opacity duration-150 ease-in-out group-hover:opacity-100"
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <Link
        href="/"
        className="flex h-11 w-11 items-center justify-center rounded-xl border-t border-white/6 text-lg font-semibold tracking-tight text-fg-muted transition-colors duration-150 hover:text-primary"
      >
        N<span className="sr-only">Neith ana sayfa</span>
      </Link>
    </aside>
  );
}
