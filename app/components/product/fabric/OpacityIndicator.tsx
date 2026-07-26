// 5 noktalı opaklık göstergesi. Skor ≤2 ise ince/şeffaf uyarısı gösterir.

const DOTS = [1, 2, 3, 4, 5];

export default function OpacityIndicator({ score }: { score: number | null }) {
  if (score == null) return null;

  return (
    <div>
      <p className="text-xs font-medium text-fg-muted uppercase tracking-wide mb-1.5">
        Opaklık {score}/5
      </p>
      <div className="flex items-center gap-2" role="img" aria-label={`Opaklık ${score}/5`}>
        {DOTS.map((dot) => (
          <span
            key={dot}
            className={`w-3 h-3 rounded-full ${dot <= score ? "bg-primary" : "bg-white/6"}`}
          />
        ))}
      </div>
      {score <= 2 && (
        <p className="text-xs text-primary mt-2 leading-relaxed">
          Bu ürün ince/şeffaf yapıdadır, içine kombinleme önerilir.
        </p>
      )}
    </div>
  );
}
