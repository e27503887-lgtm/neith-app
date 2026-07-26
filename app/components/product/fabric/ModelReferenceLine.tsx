// Model referansı: "Model 1.75 boyunda, M beden giyiyor."

export type ModelReference = {
  height_cm?: number | null;
  size_worn?: string | null;
};

export default function ModelReferenceLine({
  reference,
}: {
  reference: ModelReference | null;
}) {
  if (!reference) return null;

  const { height_cm, size_worn } = reference;
  const hasHeight = typeof height_cm === "number" && height_cm > 0;
  const hasSize = typeof size_worn === "string" && size_worn.trim().length > 0;
  if (!hasHeight && !hasSize) return null;

  const parts: string[] = [];
  if (hasHeight) parts.push(`${(height_cm! / 100).toFixed(2)} boyunda`);
  if (hasSize) parts.push(`${size_worn!.trim()} beden giyiyor`);

  return <p className="text-xs text-fg-muted">Model {parts.join(", ")}.</p>;
}
