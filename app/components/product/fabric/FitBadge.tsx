// Kalıp rozeti — mevcut `fit` kolonundan (dar/normal/bol/oversize) beslenir.
// "bol" değeri kullanıcıya "Rahat" olarak gösterilir (Faz 1 kararı).

const FIT_LABELS: Record<string, string> = {
  dar: "Dar",
  normal: "Normal",
  bol: "Rahat",
  oversize: "Oversize",
};

export default function FitBadge({ fit }: { fit: string | null }) {
  if (!fit) return null;
  const label = FIT_LABELS[fit];
  if (!label) return null;

  return (
    <span className="inline-block text-xs uppercase tracking-wide text-primary-ink bg-primary px-2.5 py-1">
      {label} kalıp
    </span>
  );
}
