"use client";

import { STRETCH_OPTIONS, type StretchLevel } from "@/lib/fabricComposition";

export default function StretchLevelPicker({
  value,
  onChange,
}: {
  value: StretchLevel | null;
  onChange: (value: StretchLevel | null) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-700 mb-2">Esneme payı</p>
      <div className="grid grid-cols-5 gap-1">
        {STRETCH_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(selected ? null : option.value)}
              className={`px-1 py-2 border text-center transition-colors duration-300 ${
                selected
                  ? "bg-primary text-dark border-primary"
                  : "border-neutral-300 text-gray-600 hover:border-primary hover:text-ink"
              }`}
            >
              <span className="block text-[10px] leading-tight">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
