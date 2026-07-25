"use client";

import type { BirthdaySong } from "@/lib/birthday-config";

// Köşede sabit kaset görünümlü mini müzik kontrolü: iki dönen makara +
// şarkı adı + duraklat/devam. Ses/loop native <audio>'da Celebration'da yönetilir.
export default function Cassette({
  song,
  playing,
  onToggle,
}: {
  song: BirthdaySong;
  playing: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      style={{
        position: "fixed",
        right: 12,
        bottom: 12,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 12px",
        borderRadius: 10,
        border: "2px solid var(--bd-ink)",
        background: "var(--bd-note)",
        boxShadow: "0 6px 16px -8px rgba(74,58,42,0.6)",
        maxWidth: "min(78vw, 260px)",
      }}
    >
      {/* İki makara */}
      <div style={{ display: "flex", gap: 6 }}>
        {[0, 1].map((i) => (
          <span
            key={i}
            className={playing ? "bd-reel" : undefined}
            style={{
              width: 20,
              height: 20,
              borderRadius: "50%",
              border: "2px solid var(--bd-ink)",
              background:
                "repeating-conic-gradient(var(--bd-ink) 0 20deg, transparent 20deg 60deg)",
              display: "inline-block",
            }}
          />
        ))}
      </div>

      <div style={{ minWidth: 0, flex: 1, lineHeight: 1.15 }}>
        <div
          style={{
            fontFamily: "var(--bd-title)",
            fontSize: "1.05rem",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {song.title}
        </div>
        <div
          style={{
            fontSize: "0.8rem",
            opacity: 0.7,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {song.artist}
        </div>
      </div>

      <button
        onClick={onToggle}
        aria-label={playing ? "Duraklat" : "Devam et"}
        style={{
          border: "2px solid var(--bd-ink)",
          background: "var(--bd-honey)",
          borderRadius: 8,
          width: 34,
          height: 30,
          fontSize: "0.95rem",
          flexShrink: 0,
        }}
      >
        {playing ? "⏸" : "▶"}
      </button>
    </div>
  );
}
