import Link from "next/link";

const LEGAL_LINKS = [
  { href: "/legal/kvkk", label: "KVKK" },
  { href: "/legal/kullanim-kosullari", label: "Kullanım Koşulları" },
  { href: "/legal/cerezler", label: "Çerezler" },
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-white/6">
      <div className="mx-auto flex max-w-[100rem] flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row md:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-fg-subtle">
          © 2026 Neith
        </p>

        <nav aria-label="Yasal" className="flex flex-wrap items-center justify-center gap-1">
          {LEGAL_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs text-fg-muted transition-colors duration-150 ease-in-out hover:text-fg"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
