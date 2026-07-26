import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/**
 * Bento Grid primitifleri.
 *
 * Grid'in kendisi CSS'te (`.bento` / `.bento-*`, globals.css) tanımlıdır —
 * span'lar yalnızca ≥1024px'te devreye girer, altında otomatik restacking
 * yapılır. Burası yalnızca semantik sarmalayıcı ve kart iskeleti sağlar;
 * hiçbiri client component değildir, sıfır JS gönderir.
 */

type Span = "hero" | "wide" | "tall" | "square" | "full";

const SPAN_CLASS: Record<Span, string> = {
  hero: "bento-hero",
  wide: "bento-wide",
  tall: "bento-tall",
  square: "bento-square",
  full: "bento-full",
};

export function BentoGrid({
  children,
  className = "",
  "aria-label": ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <section aria-label={ariaLabel} className={`bento ${className}`}>
      {children}
    </section>
  );
}

/**
 * Tek bir Bento modülü. `href` verilirse tüm kart tek bir tıklama hedefi olur
 * (iç içe interaktif öğe yok — a11y ve dokunma alanı için).
 */
export function BentoCard({
  span = "square",
  href,
  eyebrow,
  title,
  description,
  icon: Icon,
  metric,
  metricLabel,
  glow = false,
  children,
  className = "",
}: {
  span?: Span;
  href?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  icon?: LucideIcon;
  metric?: string;
  metricLabel?: string;
  /** Ambient renk sızıntısı — yalnızca hiyerarşinin tepesindeki kartta. */
  glow?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  const body = (
    <>
      {glow && (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/25 blur-[80px]"
        />
      )}

      <div className="relative flex h-full flex-col">
        {(Icon || eyebrow) && (
          <div className="mb-4 flex items-center gap-2.5">
            {Icon && (
              <Icon size={17} strokeWidth={1.75} aria-hidden className="shrink-0 text-primary" />
            )}
            {eyebrow && (
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-fg-muted">
                {eyebrow}
              </span>
            )}
          </div>
        )}

        {metric && (
          <p
            data-numeric
            className="mb-1 text-[2.5rem] font-semibold leading-none tracking-[-0.04em] text-fg"
          >
            {metric}
            {metricLabel && (
              <span className="ml-2 align-middle text-sm font-normal tracking-normal text-fg-muted">
                {metricLabel}
              </span>
            )}
          </p>
        )}

        {title && (
          <h3 className="text-[1.0625rem] font-medium leading-snug tracking-[-0.02em] text-fg">
            {title}
          </h3>
        )}

        {description && (
          <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{description}</p>
        )}

        {children}
      </div>
    </>
  );

  const shell = `relative isolate overflow-hidden rounded-2xl border border-white/6 bg-white/4 p-5 backdrop-blur-xl md:p-8 ${SPAN_CLASS[span]} ${className}`;

  if (href) {
    return (
      <Link
        href={href}
        className={`${shell} transition-colors duration-150 ease-in-out hover:border-white/12 hover:bg-white/6`}
      >
        {body}
      </Link>
    );
  }

  return (
    <article className={shell}>{body}</article>
  );
}
