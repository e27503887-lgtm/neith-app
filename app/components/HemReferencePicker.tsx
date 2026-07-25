"use client";

import { HEM_POSITION_OPTIONS, type HemPosition } from "@/lib/modest";

export default function HemReferencePicker({
  value,
  onChange,
}: {
  value: HemPosition | null;
  onChange: (value: HemPosition | null) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-700 mb-2">
        Etek ucu modelde nerede bitiyor?
      </p>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : (e.target.value as HemPosition))}
        className="w-full p-2 border border-neutral-300 rounded-md bg-surface text-sm"
      >
        <option value="">Seçilmedi</option>
        {HEM_POSITION_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
