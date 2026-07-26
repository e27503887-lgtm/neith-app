"use client";

import { ERAS } from "@/lib/eras";

export default function EraPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-fg-body mb-2">Dönem</p>
      <div className="flex flex-wrap gap-2">
        {ERAS.map((era) => {
          const selected = value === era.value;
          return (
            <button
              key={era.value}
              type="button"
              onClick={() => onChange(selected ? null : era.value)}
              className={`inline-flex min-h-11 items-center rounded-xl border px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors duration-150 ease-in-out ${
                selected
                  ? "border-primary bg-primary text-primary-ink"
                  : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
              }`}
            >
              {era.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
