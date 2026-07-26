"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Home, Store, ShoppingBag, Plus, Tag, Shirt, Camera } from "lucide-react";
import { openComposePost } from "../utils/composeEvents";

const LEFT_ITEMS = [
  { href: "/", label: "Ana Sayfa", icon: Home },
  { href: "/outfits", label: "Kombinler", icon: Shirt },
];

const RIGHT_ITEMS = [
  { href: "/stores", label: "Mağazalar", icon: Store },
  { href: "/listings", label: "İlanlar", icon: ShoppingBag },
];

const MENU_OPTIONS = [
  { key: "sell", label: "İlan Ver", icon: Tag, href: "/sell" },
  { key: "outfit", label: "Kombin Paylaş", icon: Shirt, href: "/outfit/new" },
  { key: "story", label: "Gönderi Paylaş", icon: Camera, href: null },
] as const;

/**
 * Yüzen kapsül navigasyon (yalnızca <md).
 *
 * Eski devasa sarı butonlu, kenardan kenara uzanan opak çubuk kaldırıldı.
 * Yerine: ekranın altında yüzen, cam efektli (backdrop-blur), hairline
 * kenarlı ince bir kapsül. Aktif sekme gösterimi renk + arka plan ışığıyla
 * yapılır; hiçbir yerde box-shadow veya yaylanma yoktur.
 *
 * Bilinçli olarak framer-motion kullanılmaz — mobil JS bütçesi ve INP.
 * Tüm geçişler GPU hızlandırmalı CSS (opacity/transform).
 */
export default function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleOptionClick(option: (typeof MENU_OPTIONS)[number]) {
    setMenuOpen(false);
    if (option.href) {
      router.push(option.href);
    } else {
      openComposePost();
    }
  }

  function renderItem(item: (typeof LEFT_ITEMS)[number]) {
    const Icon = item.icon;
    const active = pathname === item.href;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        // min-h-11 → 44px dokunma alanı garantisi
        className={`flex h-11 flex-1 items-center justify-center rounded-xl transition-colors duration-150 ${
          active
            ? "bg-white/6 text-primary"
            : "text-fg-muted hover:text-fg"
        }`}
      >
        <Icon size={20} strokeWidth={1.75} aria-hidden />
        <span className="sr-only">{item.label}</span>
      </Link>
    );
  }

  return (
    <>
      {/* Menü açıkken arkaplanı karartan katman — tıklanınca kapanır. */}
      <button
        type="button"
        aria-label="Menüyü kapat"
        tabIndex={menuOpen ? 0 : -1}
        onClick={() => setMenuOpen(false)}
        className={`md:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-200 ease-in-out ${
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Açılır aksiyonlar: kapsülün üstünde dikey yığın.
          Kapsayıcı DAİMA `pointer-events-none`: butonlar kapalıyken
          opacity-0 olsa da yer kaplamaya devam ediyor, dolayısıyla bu şerit
          kapsülün üzerinde görünmez bir tıklama tuzağı oluşturuyordu.
          Tıklamayı yalnızca açık durumdaki butonlar (pointer-events-auto)
          karşılar. */}
      <div
        className="md:hidden pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-4"
        style={{ bottom: "calc(5.25rem + env(safe-area-inset-bottom))" }}
      >
        {MENU_OPTIONS.map((option, index) => {
          const Icon = option.icon;
          return (
            <button
              key={option.key}
              type="button"
              tabIndex={menuOpen ? 0 : -1}
              aria-hidden={!menuOpen}
              onClick={() => handleOptionClick(option)}
              style={{
                transitionDelay: menuOpen
                  ? `${(MENU_OPTIONS.length - 1 - index) * 40}ms`
                  : "0ms",
              }}
              className={`flex h-11 w-full max-w-64 items-center gap-3 rounded-2xl border border-white/8 bg-white/6 px-4 text-sm font-medium text-fg backdrop-blur-xl transition-all duration-150 ease-in-out active:bg-white/10 ${
                menuOpen
                  ? "pointer-events-auto translate-y-0 opacity-100"
                  : "pointer-events-none translate-y-1 opacity-0"
              }`}
            >
              <Icon size={17} strokeWidth={1.75} className="text-primary" aria-hidden />
              {option.label}
            </button>
          );
        })}
      </div>

      <nav
        aria-label="Ana navigasyon"
        className="md:hidden fixed inset-x-0 z-50 flex justify-center px-4"
        style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        <div className="flex w-full max-w-sm items-center gap-1 rounded-2xl border border-white/8 bg-black/70 p-1.5 backdrop-blur-xl">
          {LEFT_ITEMS.map(renderItem)}

          {/* Birincil aksiyon: tek aksan rengi, dönen ışıklı kenarlık. */}
          <button
            type="button"
            aria-label={menuOpen ? "Menüyü kapat" : "Paylaş menüsünü aç"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="btn-glow mx-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-ink transition-colors duration-150 hover:bg-primary-hover"
          >
            <Plus
              size={20}
              strokeWidth={2.25}
              aria-hidden
              className={`motion-safe:transition-transform duration-200 ease-in-out ${
                menuOpen ? "rotate-45" : "rotate-0"
              }`}
            />
          </button>

          {RIGHT_ITEMS.map(renderItem)}
        </div>
      </nav>
    </>
  );
}
