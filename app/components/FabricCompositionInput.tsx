"use client";

import { X, Plus } from "lucide-react";
import {
  MATERIAL_OPTIONS,
  type CompositionEntry,
  type CompositionMaterial,
} from "@/lib/fabricComposition";

export default function FabricCompositionInput({
  value,
  onChange,
}: {
  value: CompositionEntry[];
  onChange: (value: CompositionEntry[]) => void;
}) {
  const total = value.reduce((sum, e) => sum + (Number.isFinite(e.percent) ? e.percent : 0), 0);
  const overLimit = total > 100;

  function updateRow(index: number, patch: Partial<CompositionEntry>) {
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addRow() {
    onChange([...value, { material: "pamuk", percent: 0 }]);
  }

  function removeRow(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div>
      <p className="text-sm font-medium text-fg-body mb-2">Kumaş kompozisyonu</p>

      <div className="space-y-2">
        {value.map((row, index) => (
          <div key={index} className="flex items-center gap-2">
            <select
              value={row.material}
              onChange={(e) =>
                updateRow(index, { material: e.target.value as CompositionMaterial })
              }
              className="flex-1 min-h-11 rounded-xl border border-white/8 bg-white/4 p-2 text-sm"
            >
              {MATERIAL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="relative w-24 shrink-0">
              <input
                type="number"
                min={0}
                max={100}
                inputMode="numeric"
                value={Number.isFinite(row.percent) ? row.percent : ""}
                onChange={(e) =>
                  updateRow(index, {
                    percent: e.target.value === "" ? NaN : Number(e.target.value),
                  })
                }
                className="w-full min-h-11 rounded-xl border border-white/8 p-2 pr-6 text-sm"
                placeholder="0"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-fg-muted">
                %
              </span>
            </div>
            <button
              type="button"
              onClick={() => removeRow(index)}
              aria-label="Satırı sil"
              className="shrink-0 w-8 h-8 flex items-center justify-center text-fg-muted hover:text-fg transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="mt-2 flex items-center gap-1.5 text-xs uppercase tracking-wide text-accent hover:text-primary transition-colors"
      >
        <Plus size={14} /> Malzeme ekle
      </button>

      {value.length > 0 && (
        <p
          className={`text-xs mt-2 ${overLimit ? "text-red-500" : "text-fg-muted"}`}
          role={overLimit ? "alert" : undefined}
        >
          Toplam: %{total}
          {overLimit ? " — toplam 100'ü aşıyor, kontrol et." : ""}
        </p>
      )}
    </div>
  );
}
