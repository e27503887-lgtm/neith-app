/**
 * Katalog / liste sayfalarının ortak başlık bloğu.
 *
 * Beş sayfada (ilanlar, mağazalar, markalar, dönemler, dergi) birebir aynı
 * markup kopyalanmıştı; tek kaynağa çekildi. Sunucu bileşenidir, JS göndermez.
 *
 * `count` sayısal bir özet satırıdır (ör. "128 ilan listeleniyor") ve tabular
 * rakamlarla dizilir — yükleme sırasında rakam genişliği değişip satırın
 * zıplamasını engeller.
 */
export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  /** Başlık hizasında sağa yaslanan aksiyonlar. */
  actions?: React.ReactNode;
  /** Başlığın altına giren filtre/sekme satırı. */
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-8 border-b border-white/6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="section-label">{eyebrow}</p>}
          <h1 className={eyebrow ? "mt-4" : undefined}>{title}</h1>
          {description && (
            <p data-numeric className="mt-3 text-sm text-fg-muted">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}
