"use client";

// Profil düzenlemedeki cilt alt tonu seçici — en hassas kişisel katman.
// Opsiyonel, tek seçimli chip listesi + (i) açıklama tooltip'i + emin
// olmayanlar için tıklanınca açılan kısa bir ipucu kutusu. "Belirtmek
// istemiyorum" değeri açıkça null'a çeker. Bu bilgi asla profilde veya
// başka kullanıcılara gösterilmez; yalnızca kombin motorunun kendi renk
// önerilerini kişiselleştirmesi için kullanılır (bkz. lib/outfit-engine.ts).

import { useState } from "react";
import { Info, HelpCircle } from "lucide-react";
import { SKIN_UNDERTONE_OPTIONS, SKIN_UNDERTONE_HELP, type SkinUndertone } from "@/lib/skinTone";

export default function SkinTonePicker({
  value,
  onChange,
}: {
  value: SkinUndertone | null;
  onChange: (value: SkinUndertone | null) => void;
}) {
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div>
      <p className="text-sm font-medium text-fg-body mb-1">Cilt Alt Tonu</p>
      <p className="text-xs text-fg-muted mb-2">
        Bu bilgi asla görünmez, yalnızca sana özel renk önerilerini iyileştirir.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {SKIN_UNDERTONE_OPTIONS.map((option) => {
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
              <button type="button" onClick={() => onChange(selected ? null : option.value)}>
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

      <button
        type="button"
        onClick={() => setHelpOpen((open) => !open)}
        className="mt-2 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-primary transition-colors"
      >
        <HelpCircle size={12} strokeWidth={1.5} />
        Emin değil misin?
      </button>
      {helpOpen && (
        <p className="mt-1.5 text-xs text-fg-muted leading-5 max-w-md">{SKIN_UNDERTONE_HELP}</p>
      )}
    </div>
  );
}
