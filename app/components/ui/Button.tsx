import { cn } from "./cn";

type Variant = "primary" | "secondary" | "pill";

/**
 * Uygulamanın tek buton primitifi.
 *
 * Hover davranışı spec'te "translate-y + shadow" olarak isteniyordu; bu
 * tasarım sisteminde gölge yok (derinlik ışıkla kurulur) ve hareketli hover
 * yasak. Aynı "yükselme" hissi yüzey ışığını ve kenarlığı artırarak
 * veriliyor — transform tetiklemediği için mobil scroll'da jank da üretmiyor.
 */
const VARIANTS: Record<Variant, string> = {
  // 48px — birincil dönüşüm hedefi, tek aksan rengi burada kullanılır.
  primary:
    "h-12 px-5 bg-primary text-primary-ink hover:bg-primary-hover disabled:opacity-40",
  // 48px — şeffaf zemin, aksan kenarlık.
  secondary:
    "h-12 px-5 bg-transparent border border-primary/40 text-fg hover:border-primary hover:bg-primary-wash disabled:opacity-40",
  // 36px — hızlı aksiyonlar, tam yuvarlak.
  pill:
    "h-9 px-3.5 rounded-full bg-white/6 border border-white/8 text-fg-muted hover:bg-white/10 hover:text-fg disabled:opacity-40",
};

export default function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-medium tracking-[-0.011em]",
        "transition-colors duration-150 ease-in-out disabled:pointer-events-none",
        VARIANTS[variant],
        className
      )}
      {...props}
    />
  );
}
