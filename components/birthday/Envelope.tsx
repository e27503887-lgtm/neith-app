"use client";

import { useState } from "react";

// 1. Kapı — tam ekran perde. Sallanan zarf + "Zarfı Aç" butonu.
// Tıklama ANINDA onOpen() çağrılır (müzik autoplay engeli bu kullanıcı
// jestiyle aşılır); perde yukarı kayar, bitince onFinished() ile akış ilerler.
export default function Envelope({
  onOpen,
  onFinished,
}: {
  onOpen: () => void;
  onFinished: () => void;
}) {
  const [leaving, setLeaving] = useState(false);

  function handleOpen() {
    if (leaving) return;
    onOpen(); // senkron: müzik başlat + konfeti
    setLeaving(true);
  }

  return (
    <div
      className={leaving ? "bd-curtain-leaving" : undefined}
      onAnimationEnd={() => leaving && onFinished()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "var(--bd-paper)",
        backgroundImage:
          "radial-gradient(var(--bd-dot) 1.4px, transparent 1.4px)",
        backgroundSize: "22px 22px",
        display: "grid",
        placeItems: "center",
        padding: "2rem 1.2rem",
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 420 }}>
        <div
          className="bd-swing"
          style={{ fontSize: "5.5rem", marginBottom: "1rem" }}
        >
          💌
        </div>
        <p
          className="bd-title"
          style={{ fontSize: "2.4rem", marginBottom: "1.4rem" }}
        >
          Sana bir mektup var...
        </p>
        <button className="bd-btn" onClick={handleOpen}>
          Zarfı Aç ✂️
        </button>
      </div>
    </div>
  );
}
