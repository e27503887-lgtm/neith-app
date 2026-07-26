// Kompozisyon tek satır: "%95 Pamuk · %5 Elastan".

import { formatComposition, type CompositionEntry } from "@/lib/fabricComposition";

export default function CompositionList({
  composition,
}: {
  composition: CompositionEntry[] | null;
}) {
  const label = formatComposition(composition);
  if (!label) return null;

  return (
    <div>
      <p className="text-xs font-medium text-fg-muted uppercase tracking-wide mb-1.5">
        Kompozisyon
      </p>
      <p className="text-sm text-fg-body">{label}</p>
    </div>
  );
}
