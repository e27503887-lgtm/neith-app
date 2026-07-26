"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Shirt,
  Store,
  ShoppingBag,
  Sparkles,
  Wand2,
  Trophy,
  UsersRound,
  Handshake,
  Heart,
  Mail,
  Newspaper,
  Radio,
  Tag,
  Swords,
  History,
  CornerDownLeft,
  type LucideIcon,
} from "lucide-react";

type Command = {
  id: string;
  label: string;
  group: string;
  href: string;
  icon: LucideIcon;
  keywords?: string;
};

/**
 * Tek bir düz liste; gruplama render sırasında yapılır. Ayrı ayrı diziler
 * tutmak yerine düz liste filtrelemeyi O(n) ve tek geçişte tutar.
 */
const COMMANDS: Command[] = [
  { id: "outfits", label: "Kombin Akışı", group: "Keşfet", href: "/outfits", icon: Shirt },
  { id: "stores", label: "Mağazalar", group: "Keşfet", href: "/stores", icon: Store },
  { id: "listings", label: "İlanlar", group: "Keşfet", href: "/listings", icon: ShoppingBag },
  { id: "brands", label: "Marka Vitrini", group: "Keşfet", href: "/brands", icon: Tag },
  { id: "editorial", label: "Moda Dergisi", group: "Keşfet", href: "/editorial", icon: Newspaper },
  { id: "fashion-week", label: "Moda Haftası", group: "Keşfet", href: "/fashion-week", icon: Sparkles },
  { id: "era", label: "Dönemler", group: "Keşfet", href: "/era", icon: History },
  { id: "live", label: "Canlı Akış", group: "Keşfet", href: "/live", icon: Radio },
  { id: "duel", label: "Kombin Düellosu", group: "Keşfet", href: "/duel", icon: Swords, keywords: "battle yarışma" },

  { id: "ne-giysem", label: "Ne Giysem?", group: "Yapay Zeka", href: "/ne-giysem", icon: Wand2, keywords: "öneri hava durumu" },
  { id: "intelligence", label: "Stil Asistanı", group: "Yapay Zeka", href: "/intelligence", icon: Sparkles, keywords: "ai gardırop" },
  { id: "twins", label: "Stil İkizlerim", group: "Yapay Zeka", href: "/twins", icon: UsersRound },

  { id: "sell", label: "İlan Ver", group: "Hesabım", href: "/sell", icon: Tag, keywords: "sat yeni" },
  { id: "outfit-new", label: "Kombin Paylaş", group: "Hesabım", href: "/outfit/new", icon: Shirt },
  { id: "favorites", label: "Favorilerim", group: "Hesabım", href: "/favorites", icon: Heart },
  { id: "cart", label: "Sepetim", group: "Hesabım", href: "/cart", icon: ShoppingBag },
  { id: "messages", label: "Mesajlar", group: "Hesabım", href: "/messages", icon: Mail },
  { id: "deals", label: "Anlaşmalarım", group: "Hesabım", href: "/deals", icon: Handshake },
  { id: "achievements", label: "Başarılarım", group: "Hesabım", href: "/achievements", icon: Trophy },
];

/** Türkçe arama için aksan/İ-ı farklarını nötrler. */
function normalize(value: string) {
  return value
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c");
}

export default function CommandMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return COMMANDS;
    return COMMANDS.filter((c) =>
      normalize(`${c.label} ${c.group} ${c.keywords ?? ""}`).includes(q)
    );
  }, [query]);

  // Arama doluysa serbest metin araması ilk sırada (index 0) teklif edilir.
  const hasFreeText = query.trim().length > 0;

  /**
   * Gruplanmış görünüm ve düz klavye indeksi tek geçişte, render dışında
   * hesaplanır. (Render gövdesinde `let` biriktirmek React'in eşzamanlı
   * yeniden render'larında tutarsız çıktı üretir.)
   */
  const sections = useMemo(() => {
    const out: { group: string; items: { command: Command; index: number }[] }[] = [];
    let index = hasFreeText ? 1 : 0;
    for (const command of results) {
      let section = out[out.length - 1];
      if (!section || section.group !== command.group) {
        section = { group: command.group, items: [] };
        out.push(section);
      }
      section.items.push({ command, index: index++ });
    }
    return out;
  }, [results, hasFreeText]);

  const run = useCallback(
    (href: string) => {
      onClose();
      setQuery("");
      router.push(href);
    },
    [onClose, router]
  );

  useEffect(() => {
    if (!open) return;
    // Palet açıkken arkadaki sayfa kaymasın.
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  const total = results.length + (hasFreeText ? 1 : 0);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % Math.max(total, 1));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + Math.max(total, 1)) % Math.max(total, 1));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (hasFreeText && activeIndex === 0) {
        run(`/search?q=${encodeURIComponent(query.trim())}`);
        return;
      }
      const target = results[hasFreeText ? activeIndex - 1 : activeIndex];
      if (target) run(target.href);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Komut menüsü"
    >
      <button
        type="button"
        aria-label="Kapat"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
      />

      <div className="motion-safe:animate-rise-in relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-canvas-raised/95 backdrop-blur-xl">
        <div className="flex items-center gap-3 border-b border-white/6 px-4">
          <Search size={17} strokeWidth={1.75} className="shrink-0 text-fg-subtle" aria-hidden />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0); // yeni sorgu → seçim başa döner
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ara veya bir sayfaya git…"
            aria-label="Ara"
            aria-activedescendant={`cmd-${activeIndex}`}
            className="h-14 flex-1 border-0 bg-transparent px-0 text-[15px] text-fg placeholder:text-fg-subtle focus:outline-none"
          />
          <kbd className="kbd shrink-0">ESC</kbd>
        </div>

        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2" role="listbox">
          {hasFreeText && (
            <button
              id="cmd-0"
              role="option"
              aria-selected={activeIndex === 0}
              onMouseEnter={() => setActiveIndex(0)}
              onClick={() => run(`/search?q=${encodeURIComponent(query.trim())}`)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors duration-150 ${
                activeIndex === 0 ? "bg-white/6 text-fg" : "text-fg-body"
              }`}
            >
              <Search size={16} strokeWidth={1.75} className="text-primary" aria-hidden />
              <span className="truncate">
                <span className="text-fg-muted">Ara: </span>
                {query.trim()}
              </span>
              <CornerDownLeft size={13} className="ml-auto text-fg-subtle" aria-hidden />
            </button>
          )}

          {results.length === 0 && !hasFreeText && (
            <p className="px-3 py-8 text-center text-sm text-fg-muted">Sonuç yok.</p>
          )}

          {sections.map((section) => (
            <div key={section.group} role="group" aria-label={section.group}>
              <p className="px-3 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
                {section.group}
              </p>
              {section.items.map(({ command, index }) => {
                const Icon = command.icon;
                const active = index === activeIndex;
                return (
                  <button
                    key={command.id}
                    id={`cmd-${index}`}
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => run(command.href)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors duration-150 ${
                      active ? "bg-white/6 text-fg" : "text-fg-body"
                    }`}
                  >
                    <Icon
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden
                      className={active ? "text-primary" : "text-fg-subtle"}
                    />
                    {command.label}
                    {active && (
                      <CornerDownLeft size={13} className="ml-auto text-fg-subtle" aria-hidden />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
