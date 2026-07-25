"use client";

import { useState } from "react";
import { PALETTE } from "@/lib/birthday-config";
import { fireworks } from "./confetti";

const CANDLE_COLORS = [
  PALETTE.brick,
  PALETTE.pink,
  PALETTE.honey,
  PALETTE.leaf,
  PALETTE.sky,
];

// Kapanış: 5 çizgili mum (titreşen alev) + "Pastayı Üfle" → mumlar tek tek
// söner + havai fişek + buton "Afiyet olsun!" olur.
export default function Cake() {
  const [litCount, setLitCount] = useState(5);
  const [blowing, setBlowing] = useState(false);
  const [done, setDone] = useState(false);

  function blow() {
    if (blowing || done) return;
    setBlowing(true);
    // Mumları tek tek söndür
    for (let i = 0; i < 5; i++) {
      window.setTimeout(() => setLitCount(5 - (i + 1)), 180 * (i + 1));
    }
    window.setTimeout(() => {
      fireworks();
      setDone(true);
      setBlowing(false);
    }, 180 * 5 + 150);
  }

  return (
    <div style={{ textAlign: "center", marginTop: "1rem" }}>
      {/* Pasta + mumlar */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: 10,
          padding: "0 8px 6px",
          marginBottom: "0.4rem",
        }}
      >
        {CANDLE_COLORS.map((c, i) => {
          const lit = i < litCount;
          return (
            <span
              key={i}
              style={{ display: "inline-flex", flexDirection: "column", alignItems: "center" }}
            >
              {/* Alev */}
              <span
                className={lit ? "bd-flame" : undefined}
                style={{
                  width: 10,
                  height: 14,
                  borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
                  background: lit
                    ? "radial-gradient(circle at 50% 65%, #fff3b0, #ffb03a 60%, transparent 72%)"
                    : "transparent",
                  marginBottom: 2,
                  opacity: lit ? 1 : 0,
                  transition: "opacity 0.2s ease",
                }}
              />
              {/* Çizgili mum gövdesi */}
              <span
                style={{
                  width: 12,
                  height: 46,
                  borderRadius: 3,
                  background: `repeating-linear-gradient(45deg, ${c} 0 6px, #fff6 6px 12px)`,
                  border: "1px solid rgba(74,58,42,0.3)",
                }}
              />
            </span>
          );
        })}
      </div>
      {/* Pasta tabanı */}
      <div
        style={{
          width: 190,
          maxWidth: "80%",
          height: 62,
          margin: "0 auto",
          borderRadius: "10px 10px 14px 14px",
          background: `linear-gradient(${PALETTE.pink}, ${PALETTE.brick})`,
          border: "2px solid var(--bd-ink)",
          boxShadow: "inset 0 8px 0 rgba(255,255,255,0.25)",
        }}
      />

      <p className="bd-title" style={{ fontSize: "1.9rem", margin: "1.1rem 0 0.8rem" }}>
        Nice mutlu, sağlıklı ve kahkahalı senelere 💛
      </p>

      <button className="bd-btn" onClick={blow} disabled={blowing}>
        {done ? "Afiyet olsun! 🎂" : "Pastayı Üfle 🕯️"}
      </button>
    </div>
  );
}
