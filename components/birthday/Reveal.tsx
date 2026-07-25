"use client";

import type { BirthdayConfig } from "@/lib/birthday-config";
import { computeAge } from "@/lib/birthday-config";
import { miniConfetti } from "./confetti";
import Cake from "./Cake";

// 4. Kutlama Açılışı — anket bitince. Skor kartı, mesaj notu, "defterden
// düşenler" anı bandı (fotoğraflar polaroid olarak araya serpiştirilir),
// el yapımı sertifika ve kapanış pastası.
export default function Reveal({ config }: { config: BirthdayConfig }) {
  const age = computeAge(config.birthDate, config.celebrationDate);
  const year = Number(config.celebrationDate.slice(0, 4));

  // Anıları ve fotoğrafları tek bir yatay banda serpiştir.
  const band: Array<
    | { kind: "memory"; text: string; i: number }
    | { kind: "photo"; url: string; caption: string; i: number }
  > = [];
  const maxLen = Math.max(config.memories.length, config.photos.length);
  let k = 0;
  for (let i = 0; i < maxLen; i++) {
    if (i < config.memories.length)
      band.push({ kind: "memory", text: config.memories[i], i: k++ });
    if (i < config.photos.length)
      band.push({
        kind: "photo",
        url: config.photos[i].url,
        caption: config.photos[i].caption,
        i: k++,
      });
  }

  function tap(e: React.MouseEvent) {
    miniConfetti(
      e.clientX / window.innerWidth || 0.5,
      e.clientY / window.innerHeight || 0.5,
    );
  }

  return (
    <div
      className="bd-slide-in"
      style={{ maxWidth: 620, margin: "0 auto", padding: "2rem 1.2rem 5rem" }}
    >
      {/* Skor kartı */}
      <div
        className="bd-card bd-washi"
        style={{ ["--bd-rot" as string]: "-1.4deg", textAlign: "center", marginBottom: "2.4rem" }}
      >
        <span className="bd-scribble" style={{ top: -20, left: -6 }}>
          🏆
        </span>
        <div className="bd-title" style={{ fontSize: "3rem" }}>
          Skor: {age}/{age}
        </div>
        <p style={{ fontSize: "1.15rem", opacity: 0.8 }}>
          (sürpriz değil, zaten kazanacaktın)
        </p>
      </div>

      {/* Mesaj notu */}
      <div
        className="bd-card bd-washi"
        style={{ ["--bd-rot" as string]: "1.3deg", marginBottom: "2.4rem" }}
      >
        <p style={{ fontSize: "1.3rem", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
          {config.message}
        </p>
        <p
          className="bd-title"
          style={{ textAlign: "right", fontSize: "1.7rem", marginTop: "0.8rem" }}
        >
          — Eren
        </p>
      </div>

      {/* Defterden düşenler — yatay bant */}
      {band.length > 0 && (
        <>
          <h3
            className="bd-title"
            style={{ fontSize: "2rem", marginBottom: "0.9rem" }}
          >
            <span className="bd-highlight">defterden düşenler</span> 📔
          </h3>
          <div
            style={{
              display: "flex",
              gap: "1.1rem",
              overflowX: "auto",
              padding: "1.2rem 0.3rem 1.6rem",
              scrollSnapType: "x mandatory",
              WebkitOverflowScrolling: "touch",
            }}
          >
            {band.map((item) =>
              item.kind === "memory" ? (
                <div
                  key={`m${item.i}`}
                  onClick={tap}
                  className="bd-card"
                  style={{
                    ["--bd-rot" as string]: `${item.i % 2 ? 1.5 : -1.5}deg`,
                    minWidth: 200,
                    maxWidth: 240,
                    scrollSnapAlign: "center",
                    fontSize: "1.2rem",
                  }}
                >
                  {item.text}
                </div>
              ) : (
                <div
                  key={`p${item.i}`}
                  onClick={tap}
                  className="bd-polaroid"
                  style={{
                    ["--bd-rot" as string]: `${item.i % 2 ? -2 : 2}deg`,
                    minWidth: 200,
                    maxWidth: 220,
                    scrollSnapAlign: "center",
                  }}
                >
                  <div style={{ width: "100%", aspectRatio: "1 / 1" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt={item.caption || "anı"} />
                  </div>
                  {item.caption && <div className="bd-caption">{item.caption}</div>}
                </div>
              ),
            )}
          </div>
        </>
      )}

      {/* El yapımı sertifika */}
      <div
        className="bd-dashed"
        style={{
          background: "var(--bd-note)",
          padding: "1.6rem 1.3rem",
          margin: "1.6rem 0 2.4rem",
          transform: "rotate(-0.6deg)",
          textAlign: "center",
        }}
      >
        <div className="bd-title" style={{ fontSize: "1.6rem", marginBottom: "0.6rem" }}>
          🏅 Resmî Sertifika 🏅
        </div>
        <p style={{ fontSize: "1.25rem", lineHeight: 1.5 }}>
          <b>{config.name}</b>, {year} yılının{" "}
          <span className="bd-highlight">&quot;En İyi İnsanı&quot;</span> seçilmiştir.
          Bu karar itiraza kapalıdır.
        </p>
        <p style={{ fontSize: "1rem", opacity: 0.75, marginTop: "0.8rem" }}>
          Uluslararası Doğum Günü Kurulu tarafından oybirliğiyle onaylanmıştır
          (kurul 1 kişidir ve o kişi Eren&apos;dir).
        </p>
      </div>

      {/* Kapanış pastası */}
      <Cake />
    </div>
  );
}
