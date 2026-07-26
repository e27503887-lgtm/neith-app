"use client";

import { OPACITY_MIN_LABEL, OPACITY_MAX_LABEL } from "@/lib/fabricComposition";

const SCORES = [1, 2, 3, 4, 5];

export default function OpacityPicker({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-fg-body mb-2">Opaklık</p>
      <div className="flex items-center gap-3">
        {SCORES.map((score) => {
          const selected = value === score;
          return (
            <button
              key={score}
              type="button"
              aria-label={`Opaklık ${score}/5`}
              onClick={() => onChange(selected ? null : score)}
              className={`w-7 h-7 rounded-full border transition-colors duration-150 ${
                selected
                  ? "bg-primary border-primary"
                  : "border-white/8 hover:border-white/12"
              }`}
            />
          );
        })}
      </div>
      <div className="flex justify-between mt-1.5">
        <span className="text-[10px] text-fg-muted">{OPACITY_MIN_LABEL}</span>
        <span className="text-[10px] text-fg-muted">{OPACITY_MAX_LABEL}</span>
      </div>
    </div>
  );
}
