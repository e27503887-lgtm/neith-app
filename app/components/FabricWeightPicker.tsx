"use client";

import { FABRIC_WEIGHT_OPTIONS, type FabricWeightFeel } from "@/lib/fabricComposition";

export default function FabricWeightPicker({
  value,
  onChange,
}: {
  value: FabricWeightFeel | null;
  onChange: (value: FabricWeightFeel | null) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-fg-body mb-2">Kumaş kalınlığı</p>
      <div className="flex flex-wrap gap-2">
        {FABRIC_WEIGHT_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(selected ? null : option.value)}
              className={`inline-flex min-h-11 items-center rounded-xl border px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors duration-150 ease-in-out ${
                selected
                  ? "border-primary bg-primary text-primary-ink"
                  : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
