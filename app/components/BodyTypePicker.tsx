"use client";

// Profil düzenlemedeki vücut tipi seçici — opsiyonel, tek seçimli chip
// listesi + her chipte nötr bir açıklama tooltip'i (i). "Belirtmek
// istemiyorum" seçimi değeri açıkça null'a çeker. Bu bilgi asla profilde
// veya başka kullanıcılara gösterilmez; yalnızca kombin motorunun kendi
// önerilerini kişiselleştirmesi için kullanılır (bkz. lib/outfit-engine.ts).

import { Info } from "lucide-react";
import { BODY_TYPE_OPTIONS, type BodyType } from "@/lib/bodyType";

export default function BodyTypePicker({
  value,
  onChange,
}: {
  value: BodyType | null;
  onChange: (value: BodyType | null) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-fg-body mb-1">Vücut Tipi</p>
      <p className="text-xs text-fg-muted mb-2">
        Bu bilgi asla profilinde görünmez, yalnızca sana özel kombin önerilerini iyileştirmek
        için kullanılır.
      </p>
      <div className="flex flex-wrap gap-2">
        {BODY_TYPE_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <span
              key={option.value}
              className={`inline-flex items-center gap-1 inline-flex min-h-11 items-center rounded-xl border px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors duration-150 ease-in-out ${
                selected
                  ? "border-primary bg-primary text-primary-ink"
                  : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
              }`}
            >
              <button
                type="button"
                onClick={() => onChange(selected ? null : option.value)}
              >
                {option.label}
              </button>
              <span title={option.description} aria-label={option.description}>
                <Info size={12} strokeWidth={1.5} className="opacity-70" />
              </span>
            </span>
          );
        })}
        <button
          type="button"
          onClick={() => onChange(null)}
          className={`inline-flex min-h-11 items-center rounded-xl border px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors duration-150 ease-in-out ${
            value === null
              ? "border-primary text-fg"
              : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
          }`}
        >
          Belirtmek istemiyorum
        </button>
      </div>
    </div>
  );
}
