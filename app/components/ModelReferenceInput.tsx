"use client";

export default function ModelReferenceInput({
  heightCm,
  sizeWorn,
  onHeightChange,
  onSizeChange,
}: {
  heightCm: number | null;
  sizeWorn: string | null;
  onHeightChange: (value: number | null) => void;
  onSizeChange: (value: string | null) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-700 mb-2">Model bilgisi (opsiyonel)</p>
      <div className="flex gap-2">
        <input
          type="number"
          min={0}
          inputMode="numeric"
          value={heightCm ?? ""}
          onChange={(e) => onHeightChange(e.target.value === "" ? null : Number(e.target.value))}
          placeholder="Modelin boyu (cm)"
          className="flex-1 min-w-0 p-2 border border-neutral-300 rounded-md text-sm"
        />
        <input
          type="text"
          value={sizeWorn ?? ""}
          onChange={(e) => onSizeChange(e.target.value === "" ? null : e.target.value)}
          placeholder="Giydiği beden"
          className="w-28 shrink-0 p-2 border border-neutral-300 rounded-md text-sm"
        />
      </div>
    </div>
  );
}
