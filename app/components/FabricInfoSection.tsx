"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import FabricCompositionInput from "./FabricCompositionInput";
import StretchLevelPicker from "./StretchLevelPicker";
import OpacityPicker from "./OpacityPicker";
import FabricWeightPicker from "./FabricWeightPicker";
import ModelReferenceInput from "./ModelReferenceInput";
import LiningPicker from "./LiningPicker";
import SlitInput from "./SlitInput";
import SleeveLengthPicker from "./SleeveLengthPicker";
import GarmentLengthPicker from "./GarmentLengthPicker";
import HemReferencePicker from "./HemReferencePicker";
import type {
  CompositionEntry,
  StretchLevel,
  FabricWeightFeel,
} from "@/lib/fabricComposition";
import {
  showLining,
  showSlit,
  showSleeve,
  showGarmentLength,
  type LiningType,
  type SlitInfo,
  type SleeveLength,
  type GarmentLength,
  type HemPosition,
} from "@/lib/modest";

export type FabricInfoSectionProps = {
  category: string | null;
  composition: CompositionEntry[];
  onCompositionChange: (value: CompositionEntry[]) => void;
  stretchLevel: StretchLevel | null;
  onStretchChange: (value: StretchLevel | null) => void;
  opacityScore: number | null;
  onOpacityChange: (value: number | null) => void;
  fabricWeight: FabricWeightFeel | null;
  onFabricWeightChange: (value: FabricWeightFeel | null) => void;
  modelHeightCm: number | null;
  modelSizeWorn: string | null;
  onModelHeightChange: (value: number | null) => void;
  onModelSizeChange: (value: string | null) => void;
  liningType: LiningType | null;
  onLiningChange: (value: LiningType | null) => void;
  slit: SlitInfo | null;
  onSlitChange: (value: SlitInfo | null) => void;
  sleeveLength: SleeveLength | null;
  onSleeveChange: (value: SleeveLength | null) => void;
  garmentLength: GarmentLength | null;
  onGarmentLengthChange: (value: GarmentLength | null) => void;
  hemPosition: HemPosition | null;
  onHemChange: (value: HemPosition | null) => void;
};

export default function FabricInfoSection(props: FabricInfoSectionProps) {
  const [open, setOpen] = useState(false);

  const cat = props.category;
  const anyCutField =
    showLining(cat) || showSlit(cat) || showSleeve(cat) || showGarmentLength(cat);

  return (
    <div className="border border-white/6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between p-3 text-left"
      >
        <span className="text-sm font-semibold text-ink">Kumaş &amp; Kalıp Bilgisi</span>
        <ChevronDown
          size={18}
          className={`text-gray-500 motion-safe:transition-transform motion-safe:duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="px-3 pb-4 space-y-5">
          <p className="text-xs text-gray-500 leading-relaxed">
            Kesim detaylarını dolduran ürünler Güvence Rozeti kazanabilir ve filtrelerde öne
            çıkar. Tüm alanlar isteğe bağlı.
          </p>

          <FabricCompositionInput
            value={props.composition}
            onChange={props.onCompositionChange}
          />
          <StretchLevelPicker value={props.stretchLevel} onChange={props.onStretchChange} />
          <OpacityPicker value={props.opacityScore} onChange={props.onOpacityChange} />
          <FabricWeightPicker
            value={props.fabricWeight}
            onChange={props.onFabricWeightChange}
          />
          <ModelReferenceInput
            heightCm={props.modelHeightCm}
            sizeWorn={props.modelSizeWorn}
            onHeightChange={props.onModelHeightChange}
            onSizeChange={props.onModelSizeChange}
          />

          {anyCutField && (
            <div className="pt-4 border-t border-white/6 space-y-5">
              <p className="text-sm font-semibold text-ink">Kesim &amp; Detaylar</p>

              {showLining(cat) && (
                <LiningPicker value={props.liningType} onChange={props.onLiningChange} />
              )}
              {showSlit(cat) && <SlitInput value={props.slit} onChange={props.onSlitChange} />}
              {showSleeve(cat) && (
                <SleeveLengthPicker
                  value={props.sleeveLength}
                  onChange={props.onSleeveChange}
                />
              )}
              {showGarmentLength(cat) && (
                <>
                  <GarmentLengthPicker
                    value={props.garmentLength}
                    onChange={props.onGarmentLengthChange}
                  />
                  <HemReferencePicker value={props.hemPosition} onChange={props.onHemChange} />
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
