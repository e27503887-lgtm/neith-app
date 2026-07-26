"use client";

import { CATEGORIES } from "@/lib/categories";

export default function CategoryPicker({
  value,
  onChange,
  autoDetected = false,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  autoDetected?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <p className="text-sm font-medium text-fg-body">Kategori</p>
        {autoDetected && value && (
          <span className="inline-flex items-center gap-1 text-[11px] text-primary">
            ✨ Otomatik algılandı
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((category) => {
          const selected = value === category.value;
          return (
            <button
              key={category.value}
              type="button"
              onClick={() => onChange(selected ? null : category.value)}
              className={`inline-flex min-h-11 items-center rounded-xl border px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors duration-150 ease-in-out ${
                selected
                  ? "border-primary bg-primary text-primary-ink"
                  : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
              }`}
            >
              {category.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
