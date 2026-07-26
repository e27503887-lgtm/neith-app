// Yatay 5 segmentli esneklik göstergesi. Kombin kartlarında da yeniden
// kullanılabilir olması için ürün sayfasından bağımsız tutuldu.

const SEGMENTS = [0, 1, 2, 3, 4];

function stretchAdvice(level: number): string {
  if (level <= 0) return "Bu ürün esnemez — beden tablosuna birebir güven.";
  if (level <= 2) return "Hafif esneme payı var — iki beden arasındaysan normal bedenini al.";
  return "Esnek kumaş — iki beden arasındaysan küçük beden rahatlıkla olur.";
}

export default function StretchBar({ level }: { level: number | null }) {
  if (level == null) return null;

  return (
    <div>
      <p className="text-xs font-medium text-fg-muted uppercase tracking-wide mb-1.5">
        Esneklik
      </p>
      <div className="flex gap-1" role="img" aria-label={`Esneme payı ${level}/4`}>
        {SEGMENTS.map((seg) => (
          <span
            key={seg}
            className={`h-2 flex-1 rounded-sm ${seg <= level ? "bg-primary" : "bg-white/6"}`}
          />
        ))}
      </div>
      <p className="text-xs text-fg-muted mt-2 leading-relaxed">{stretchAdvice(level)}</p>
    </div>
  );
}
