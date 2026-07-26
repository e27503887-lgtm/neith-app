"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  ChevronDown,
  User as UserIcon,
  Shirt,
  Store,
  Tag,
  Newspaper,
  Sparkles,
  Radio,
  History,
  Wand2,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "./utils/supabase";
import { CART_UPDATED_EVENT } from "./utils/cart";
import { runWhenIdle } from "./utils/idle";
import NotificationBell from "./components/NotificationBell";
import CommandMenu from "./components/CommandMenu";

import type { User } from "@supabase/supabase-js";

type Profile = { username: string; avatar_url: string | null };

type MenuLink = { href: string; label: string; hint: string; icon: LucideIcon };

/** Keşfet mega menüsü: statik gri liste değil, iki sütunlu yapılandırılmış popover. */
const EXPLORE_SECTIONS: { title: string; links: MenuLink[] }[] = [
  {
    title: "Akışlar",
    links: [
      { href: "/outfits", label: "Kombinler", hint: "Topluluk akışı", icon: Shirt },
      { href: "/stores", label: "Mağazalar", hint: "Satıcı vitrinleri", icon: Store },
      { href: "/listings", label: "İlanlar", hint: "İkinci el gardırop", icon: Tag },
      { href: "/live", label: "Canlı", hint: "Şu an paylaşılanlar", icon: Radio },
    ],
  },
  {
    title: "Editoryal",
    links: [
      { href: "/brands", label: "Markalar", hint: "Marka vitrini", icon: Newspaper },
      { href: "/editorial", label: "Dergi", hint: "Moda yazıları", icon: Newspaper },
      { href: "/fashion-week", label: "Moda Haftası", hint: "Pist analizleri", icon: Sparkles },
      { href: "/era", label: "Dönemler", hint: "Arşiv stilleri", icon: History },
    ],
  },
];

const ACCOUNT_LINKS = [
  { href: "/ne-giysem", label: "Ne Giysem?", icon: Wand2, accent: true },
  { href: "/intelligence", label: "Stil Asistanı", icon: Sparkles, accent: false },
  { href: "/twins", label: "Stil İkizlerim", icon: UsersRound, accent: false },
];

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const exploreRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function loadProfile(uid: string) {
      const { data } = await supabase
        .from("profiles")
        .select("username, avatar_url")
        .eq("id", uid)
        .maybeSingle();
      if (active) setProfile(data ?? null);
    }

    async function loadCart(uid: string) {
      const { data } = await supabase.from("cart_items").select("quantity").eq("user_id", uid);
      if (active) {
        setCartCount((data ?? []).reduce((sum, row) => sum + (row.quantity ?? 0), 0));
      }
    }

    let cancelIdle = () => {};
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      if (data.user) {
        const uid = data.user.id;
        loadProfile(uid);
        cancelIdle = runWhenIdle(() => loadCart(uid));
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
        loadCart(session.user.id);
      } else {
        setProfile(null);
        setCartCount(0);
      }
    });

    const handleCartUpdated = () => {
      if (user?.id) {
        supabase
          .from("cart_items")
          .select("quantity")
          .eq("user_id", user.id)
          .then(({ data }) => {
            setCartCount((data ?? []).reduce((sum, row) => sum + (row.quantity ?? 0), 0));
          });
      }
    };

    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated);

    return () => {
      active = false;
      cancelIdle();
      listener.subscription.unsubscribe();
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    };
  }, [user?.id]);

  // Scroll durumu: passive listener + tek boolean state. Her frame'de değil,
  // yalnızca eşik geçişinde re-render olur.
  useEffect(() => {
    const onScroll = () => {
      setScrolled((was) => {
        const now = window.scrollY > 8;
        return was === now ? was : now;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ⌘K / Ctrl+K global kısayolu.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Popover'lar için dış tıklama. onBlur masaüstünde güvenilir değil:
  // buton blur'u, içindeki Link'e tıklandığında navigasyondan ÖNCE tetiklenip
  // tıklamayı yutabiliyor.
  useEffect(() => {
    if (!exploreOpen && !accountOpen) return;
    function onPointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (exploreRef.current && !exploreRef.current.contains(target)) setExploreOpen(false);
      if (accountRef.current && !accountRef.current.contains(target)) setAccountOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [exploreOpen, accountOpen]);

  async function handleLogout() {
    setAccountOpen(false);
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 h-14 transition-colors duration-200 ease-in-out ${
          scrolled ? "border-b border-white/6 bg-black/70 backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <nav
          aria-label="Üst navigasyon"
          className="mx-auto flex h-14 max-w-[100rem] items-center gap-1 px-4 md:px-6"
        >
          <Link
            href="/"
            className="flex h-11 items-center pr-2 text-[15px] font-semibold tracking-tight text-fg"
          >
            Neith<span className="text-primary">.</span>
          </Link>

          {/* --- Keşfet mega menüsü (masaüstü) --- */}
          <div ref={exploreRef} className="relative hidden md:block">
            <button
              type="button"
              aria-expanded={exploreOpen}
              aria-haspopup="true"
              onClick={() => setExploreOpen((s) => !s)}
              className="btn-ghost h-11"
            >
              Keşfet
              <ChevronDown
                size={14}
                strokeWidth={2}
                aria-hidden
                className={`motion-safe:transition-transform duration-150 ${exploreOpen ? "rotate-180" : ""}`}
              />
            </button>

            {exploreOpen && (
              <div
                className="motion-safe:animate-rise-in absolute left-0 top-full mt-1 w-[34rem] rounded-2xl border border-white/8 bg-canvas-raised/95 p-2 backdrop-blur-xl"
                role="menu"
              >
                <div className="grid grid-cols-2 gap-1">
                  {EXPLORE_SECTIONS.map((section) => (
                    <section key={section.title}>
                      <p className="px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
                        {section.title}
                      </p>
                      {section.links.map((link) => {
                        const Icon = link.icon;
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            role="menuitem"
                            onClick={() => setExploreOpen(false)}
                            className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors duration-150 hover:bg-white/6"
                          >
                            <Icon
                              size={16}
                              strokeWidth={1.75}
                              aria-hidden
                              className="mt-0.5 shrink-0 text-primary"
                            />
                            <span className="min-w-0">
                              <span className="block truncate text-sm text-fg">{link.label}</span>
                              <span className="block truncate text-xs text-fg-muted">
                                {link.hint}
                              </span>
                            </span>
                          </Link>
                        );
                      })}
                    </section>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* --- Sağ blok: arama, bildirim, sepet, hesap --- */}
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Ara"
              className="flex h-11 items-center gap-2 rounded-xl border border-white/6 bg-white/3 px-3 text-sm text-fg-muted transition-colors duration-150 hover:border-white/12 hover:text-fg"
            >
              <Search size={15} strokeWidth={1.75} aria-hidden />
              <span className="hidden lg:inline">Ara</span>
              <kbd className="kbd ml-4 hidden lg:inline-flex">⌘K</kbd>
            </button>

            <NotificationBell />

            <Link
              href="/cart"
              aria-label={cartCount > 0 ? `Sepet, ${cartCount} ürün` : "Sepet"}
              className="relative flex h-11 w-11 items-center justify-center rounded-xl text-fg-muted transition-colors duration-150 hover:bg-white/4 hover:text-fg"
            >
              <ShoppingBag size={18} strokeWidth={1.75} aria-hidden />
              {cartCount > 0 && (
                <span
                  data-numeric
                  className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-ink"
                >
                  {cartCount}
                </span>
              )}
            </Link>

            {/* --- Tek hesap giriş noktası --- */}
            <div ref={accountRef} className="relative">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((s) => !s)}
                    aria-expanded={accountOpen}
                    aria-haspopup="true"
                    aria-label="Hesap menüsü"
                    className="flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 hover:bg-white/4"
                  >
                    {profile?.avatar_url ? (
                      <Image
                        src={profile.avatar_url}
                        alt=""
                        width={28}
                        height={28}
                        className="h-7 w-7 rounded-full border border-white/10 object-cover"
                      />
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/6 text-xs font-semibold text-fg">
                        {(profile?.username ?? user.email ?? "?").charAt(0).toUpperCase()}
                      </span>
                    )}
                  </button>

                  {accountOpen && (
                    <div
                      className="motion-safe:animate-rise-in absolute right-0 top-full mt-1 w-60 rounded-2xl border border-white/8 bg-canvas-raised/95 p-1.5 backdrop-blur-xl"
                      role="menu"
                    >
                      <Link
                        href={`/profile/${profile?.username ?? ""}`}
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors duration-150 hover:bg-white/6"
                      >
                        <UserIcon size={16} strokeWidth={1.75} aria-hidden className="text-fg-subtle" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-fg">
                            {profile?.username ?? "Profilim"}
                          </span>
                          <span className="block truncate text-xs text-fg-muted">
                            Profili görüntüle
                          </span>
                        </span>
                      </Link>

                      <hr className="my-1.5 border-white/6" />

                      {ACCOUNT_LINKS.map((link) => {
                        const Icon = link.icon;
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg-body transition-colors duration-150 hover:bg-white/6 hover:text-fg"
                          >
                            <Icon
                              size={16}
                              strokeWidth={1.75}
                              aria-hidden
                              className={link.accent ? "text-primary" : "text-fg-subtle"}
                            />
                            {link.label}
                          </Link>
                        );
                      })}

                      <hr className="my-1.5 border-white/6" />

                      <Link
                        href="/profile/edit"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg-body transition-colors duration-150 hover:bg-white/6 hover:text-fg"
                      >
                        Ayarlar
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-fg-muted transition-colors duration-150 hover:bg-white/6 hover:text-fg"
                      >
                        Çıkış Yap
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  href="/login"
                  className="ml-1 flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-ink transition-colors duration-150 hover:bg-primary-hover"
                >
                  Giriş Yap
                </Link>
              )}
            </div>
          </div>
        </nav>
      </header>

      <CommandMenu open={commandOpen} onClose={() => setCommandOpen(false)} />
    </>
  );
}
