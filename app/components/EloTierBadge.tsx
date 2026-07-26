import { getEloTier } from "@/lib/eloTier";

// Ham elo_rating sayısını asla göstermez — yalnızca dolaylı, editoryal bir
// "Seviye" rozeti. Eşik altındaysa (veya veri yoksa) hiçbir şey render etmez.
export default function EloTierBadge({
  eloRating,
  className = "",
}: {
  eloRating: number | null | undefined;
  className?: string;
}) {
  const tier = getEloTier(eloRating);
  if (!tier) return null;

  const accentTier = tier.key === "ikon";

  return (
    <span
      className={`text-[10px] uppercase tracking-wide font-medium px-2 py-1 ${
        accentTier ? "bg-primary text-primary-ink" : "bg-black/50 backdrop-blur-md text-fg"
      } ${className}`}
    >
      {tier.label}
    </span>
  );
}
