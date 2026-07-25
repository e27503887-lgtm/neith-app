"use client";

import { SLIT_POSITION_OPTIONS, type SlitInfo, type SlitPosition } from "@/lib/modest";

export default function SlitInput({
  value,
  onChange,
}: {
  value: SlitInfo | null;
  onChange: (value: SlitInfo | null) => void;
}) {
  const exists = value?.exists ?? false;

  function toggle() {
    if (exists) {
      onChange(null);
    } else {
      onChange({ exists: true, position: null, depth_cm: null });
    }
  }

  function patch(next: Partial<SlitInfo>) {
    onChange({ exists: true, position: value?.position ?? null, depth_cm: value?.depth_cm ?? null, ...next });
  }

  return (
    <div>
      <p className="text-sm font-medium text-gray-700 mb-2">Yırtmaç</p>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={exists}
        className={`text-xs uppercase tracking-wide px-3 py-1.5 border transition-colors duration-300 ${
          exists
            ? "bg-primary text-dark border-primary"
            : "border-neutral-300 text-gray-600 hover:border-primary hover:text-ink"
        }`}
      >
        Yırtmaç var
      </button>

      {exists && (
        <div className="flex gap-2 mt-2">
          <select
            value={value?.position ?? ""}
            onChange={(e) =>
              patch({ position: e.target.value === "" ? null : (e.target.value as SlitPosition) })
            }
            className="flex-1 p-2 border border-neutral-300 rounded-md bg-surface text-sm"
          >
            <option value="">Konum</option>
            {SLIT_POSITION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="relative w-28 shrink-0">
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={value?.depth_cm ?? ""}
              onChange={(e) =>
                patch({ depth_cm: e.target.value === "" ? null : Number(e.target.value) })
              }
              placeholder="Derinlik"
              className="w-full p-2 pr-8 border border-neutral-300 rounded-md text-sm"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">
              cm
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
