"use client";

// Kapalı Giyim Güvence Rozeti — modest_score >= 4 ürünlerde. Turkuaz çerçeve,
// koyu dolgu; sarı kullanılmaz (sarı yalnızca CTA). Kartta kompakt; detayda
// tıklanınca parametrik döküm açılır.

import { useState } from "react";
import { ShieldCheck, ChevronDown } from "lucide-react";
import { qualifiesForModestBadge } from "@/lib/modest";

export default function ModestBadge({
  score,
  breakdown = [],
  expandable = false,
}: {
  score: number | null | undefined;
  breakdown?: string[];
  expandable?: boolean;
}) {
  const [open, setOpen] = useState(false);

  if (!qualifiesForModestBadge(score)) return null;

  const canExpand = expandable && breakdown.length > 0;

  const pill = (
    <span className="inline-flex items-center gap-1.5 border border-primary bg-white/4 text-fg text-xs uppercase tracking-wide px-2.5 py-1">
      <ShieldCheck size={14} className="text-primary" />
      Kapalı Giyim Güvencesi
      {canExpand && (
        <ChevronDown
          size={13}
          className={`text-fg-muted motion-safe:transition-transform motion-safe:duration-200 ${open ? "rotate-180" : ""}`}
        />
      )}
    </span>
  );

  if (!canExpand) return pill;

  return (
    <div>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {pill}
      </button>
      {open && (
        <ul className="mt-2 space-y-1">
          {breakdown.map((line, i) => (
            <li key={i} className="flex items-start gap-1.5 text-xs text-fg-muted">
              <ShieldCheck size={13} className="text-primary mt-0.5 shrink-0" />
              {line}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
