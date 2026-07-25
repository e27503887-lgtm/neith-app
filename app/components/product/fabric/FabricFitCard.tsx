// "Kumaş & Kalıp" kartı — ürün detayında fiyat/beden bölümünün altında.
// Alt bileşenler kendi verisi yoksa render edilmez; hiç veri yoksa kartın
// tamamı gizlenir (boş kart gösterilmez).

import StretchBar from "./StretchBar";
import OpacityIndicator from "./OpacityIndicator";
import FitBadge from "./FitBadge";
import CompositionList from "./CompositionList";
import ModelReferenceLine, { type ModelReference } from "./ModelReferenceLine";
import { formatComposition, type CompositionEntry } from "@/lib/fabricComposition";
import {
  LINING_LABELS,
  SLEEVE_LABELS,
  GARMENT_LENGTH_LABELS,
  SLIT_POSITION_LABELS,
  type LiningType,
  type SlitInfo,
  type SleeveLength,
  type GarmentLength,
} from "@/lib/modest";

export type FabricFitCardProps = {
  fit: string | null;
  stretchLevel: number | null;
  opacityScore: number | null;
  composition: CompositionEntry[] | null;
  modelReference: ModelReference | null;
  liningType?: LiningType | null;
  slit?: SlitInfo | null;
  sleeveLength?: SleeveLength | null;
  garmentLength?: GarmentLength | null;
};

// Kesim parametrelerini tek satır etiketlere çevirir; yalnızca mevcut olanı.
function buildCutRows(props: FabricFitCardProps): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];

  if (props.liningType && props.liningType in LINING_LABELS) {
    rows.push({ label: "Astar", value: LINING_LABELS[props.liningType] });
  }
  if (props.sleeveLength && props.sleeveLength in SLEEVE_LABELS) {
    rows.push({ label: "Kol", value: SLEEVE_LABELS[props.sleeveLength] });
  }
  if (props.garmentLength && props.garmentLength in GARMENT_LENGTH_LABELS) {
    rows.push({ label: "Boy", value: GARMENT_LENGTH_LABELS[props.garmentLength] });
  }
  const slit = props.slit;
  if (slit) {
    if (slit.exists === false) {
      rows.push({ label: "Yırtmaç", value: "Yok" });
    } else if (slit.exists) {
      const pos = slit.position ? SLIT_POSITION_LABELS[slit.position] : null;
      const depth = typeof slit.depth_cm === "number" ? `${slit.depth_cm} cm` : null;
      rows.push({ label: "Yırtmaç", value: [pos, depth].filter(Boolean).join(" ") || "Var" });
    }
  }

  return rows;
}

export default function FabricFitCard(props: FabricFitCardProps) {
  const { fit, stretchLevel, opacityScore, composition, modelReference } = props;
  const hasFit = !!fit;
  const hasStretch = stretchLevel != null;
  const hasOpacity = opacityScore != null;
  const hasComposition = formatComposition(composition) != null;
  const hasModel =
    !!modelReference &&
    ((typeof modelReference.height_cm === "number" && modelReference.height_cm > 0) ||
      (typeof modelReference.size_worn === "string" && modelReference.size_worn.trim().length > 0));
  const cutRows = buildCutRows(props);

  if (!hasFit && !hasStretch && !hasOpacity && !hasComposition && !hasModel && cutRows.length === 0) {
    return null;
  }

  return (
    <div className="bg-surface border border-neutral-200 p-6 md:p-8">
      <h2 className="text-lg font-bold tracking-tight mb-4">Kumaş &amp; Kalıp</h2>

      <div className="flex flex-col gap-5">
        {hasFit && <FitBadge fit={fit} />}
        {hasComposition && <CompositionList composition={composition} />}
        {hasStretch && <StretchBar level={stretchLevel} />}
        {hasOpacity && <OpacityIndicator score={opacityScore} />}

        {cutRows.length > 0 && (
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {cutRows.map((row) => (
              <div key={row.label}>
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  {row.label}
                </span>
                <p className="text-sm text-gray-700">{row.value}</p>
              </div>
            ))}
          </div>
        )}

        {hasModel && <ModelReferenceLine reference={modelReference} />}
      </div>
    </div>
  );
}
