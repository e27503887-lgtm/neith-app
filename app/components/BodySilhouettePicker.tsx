"use client";

// Beden Pasaportu vücut tipi seçici — 5 nötr silüet. Yargılayıcı/estetik dil
// YOK; silüetler yalnızca omuz/bel/kalça ölçü ilişkisini soyut olarak gösterir.
// Bu bilgi asla profilde/başka kullanıcıya gösterilmez (yalnızca beden önerisi).
import { BODY_TYPE_OPTIONS, type PassportBodyType } from "@/lib/bodyPassport";

// Simetrik gövde ana hattı: omuz / bel / kalça yarı-genişlikleri (0-1 ölçek).
const SHAPES: Record<PassportBodyType, [number, number, number]> = {
  kum_saati: [0.9, 0.5, 0.9], // omuz=kalça geniş, bel ince
  armut: [0.6, 0.62, 0.95], // kalça belirgin
  elma: [0.75, 0.92, 0.7], // orta bölge belirgin
  dikdortgen: [0.8, 0.72, 0.8], // düz hat
  ters_ucgen: [0.98, 0.6, 0.6], // omuz belirgin
};

function Silhouette({ type, active }: { type: PassportBodyType; active: boolean }) {
  const [sh, wa, hi] = SHAPES[type];
  const cx = 24;
  const w = (r: number) => r * 20; // yarı-genişlik piksel
  const stroke = active ? "var(--color-dark, #1f2426)" : "currentColor";
  return (
    <svg width="48" height="64" viewBox="0 0 48 64" aria-hidden="true">
      {/* baş */}
      <circle cx={cx} cy={9} r={5} fill="none" stroke={stroke} strokeWidth={2} />
      {/* gövde ana hattı */}
      <path
        d={`M ${cx - w(sh)} 18
            C ${cx - w(sh)} 24, ${cx - w(wa)} 30, ${cx - w(wa)} 36
            C ${cx - w(wa)} 42, ${cx - w(hi)} 46, ${cx - w(hi)} 54
            L ${cx - w(hi) + 2} 60
            L ${cx + w(hi) - 2} 60
            L ${cx + w(hi)} 54
            C ${cx + w(hi)} 46, ${cx + w(wa)} 42, ${cx + w(wa)} 36
            C ${cx + w(wa)} 30, ${cx + w(sh)} 24, ${cx + w(sh)} 18
            Z`}
        fill="none"
        stroke={stroke}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function BodySilhouettePicker({
  value,
  onChange,
}: {
  value: PassportBodyType | null;
  onChange: (value: PassportBodyType | null) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-fg-body mb-1">Vücut tipi</p>
      <p className="text-xs text-fg-muted mb-3">
        Nötr silüetler — yalnızca sana beden önerisi için. Profilinde görünmez.
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {BODY_TYPE_OPTIONS.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              title={opt.description}
              onClick={() => onChange(selected ? null : opt.value)}
              className={`flex flex-col items-center gap-1 rounded-2xl border p-3 transition-colors duration-200 ${
                selected
                  ? "border-primary bg-primary text-primary-ink"
                  : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
              }`}
            >
              <Silhouette type={opt.value} active={selected} />
              <span className="text-xs font-medium">{opt.label}</span>
            </button>
          );
        })}
      </div>
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="mt-2 text-xs text-fg-muted underline hover:text-fg"
        >
          Belirtmek istemiyorum
        </button>
      )}
    </div>
  );
}
