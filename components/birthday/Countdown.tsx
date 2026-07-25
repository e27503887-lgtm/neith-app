"use client";

import { daysUntilCelebration } from "@/lib/birthday-config";

// Kutlama günü GELMEDEN gösterilir: zarf/anket yerine SADECE geri sayım notu.
export default function Countdown({
  celebrationDate,
}: {
  celebrationDate: string;
}) {
  const days = daysUntilCelebration(celebrationDate);

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        padding: "2rem 1.2rem",
      }}
    >
      <div
        className="bd-card bd-washi"
        style={{ ["--bd-rot" as string]: "-1.5deg", maxWidth: 420, textAlign: "center" }}
      >
        <span className="bd-scribble" style={{ top: -18, right: -6 }}>
          ⏳
        </span>
        <span className="bd-scribble" style={{ bottom: -14, left: -8 }}>
          ✨
        </span>
        <div style={{ fontSize: "3rem", marginBottom: "0.4rem" }}>🎁</div>
        <div className="bd-title" style={{ fontSize: "2.6rem" }}>
          Sürprize
        </div>
        <div
          className="bd-title"
          style={{ fontSize: "4.4rem", color: "var(--bd-brick)", lineHeight: 1 }}
        >
          {days}
        </div>
        <div className="bd-title" style={{ fontSize: "2.2rem" }}>
          gün kaldı
        </div>
        <p style={{ marginTop: "1rem", fontSize: "1.15rem", opacity: 0.8 }}>
          {days === 0
            ? "Neredeyse zamanı geldi... birazdan tekrar bak 👀"
            : "Sabret, çok yakında burada bir şeyler olacak 👀"}
        </p>
      </div>
    </div>
  );
}
