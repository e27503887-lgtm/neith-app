"use client";

import { useState } from "react";
import type { BirthdayQuestion } from "@/lib/birthday-config";
import { miniConfetti } from "./confetti";

// 3. ANKET — sorular tek tek. Yanlışta kart sallanır + kırmızı not, İLERLEME YOK.
// Doğruda yeşil not + mini konfeti → ~1sn sonra sıradaki soru kayarak gelir.
export default function Quiz({
  questions,
  onComplete,
}: {
  questions: BirthdayQuestion[];
  onComplete: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<"none" | "wrong" | "right">("none");
  const [locked, setLocked] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const question = questions[index];
  const total = questions.length;

  function handleAnswer(optionIndex: number, e: React.MouseEvent) {
    if (locked) return;
    const correct = question.correct === -1 || optionIndex === question.correct;

    if (correct) {
      setFeedback("right");
      setLocked(true);
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;
      miniConfetti(x || 0.5, y || 0.5);
      window.setTimeout(() => {
        if (index + 1 >= total) {
          onComplete();
        } else {
          setIndex((i) => i + 1);
          setFeedback("none");
          setLocked(false);
        }
      }, 1100);
    } else {
      // Yanlış: espri döngüsü sürprizin parçası; ilerleme yok, tekrar dene.
      setFeedback("wrong");
      setShakeTick((t) => t + 1);
    }
  }

  return (
    <div style={{ maxWidth: 460, margin: "0 auto", padding: "1.5rem 1.2rem 4rem" }}>
      {/* İlerleme: elle çizilmiş onay kutuları + "Soru X/Y" */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          marginBottom: "1.4rem",
          flexWrap: "wrap",
        }}
      >
        {questions.map((_, i) => (
          <span
            key={i}
            className="bd-dashed"
            style={{
              width: 26,
              height: 26,
              display: "grid",
              placeItems: "center",
              fontSize: "1.1rem",
              color: "var(--bd-leaf)",
              background: i < index ? "color-mix(in srgb, var(--bd-leaf) 18%, transparent)" : "transparent",
            }}
          >
            {i < index ? "✓" : ""}
          </span>
        ))}
        <span style={{ marginLeft: 6, fontSize: "1.1rem", opacity: 0.8 }}>
          Soru {index + 1}/{total}
        </span>
      </div>

      {/* Soru kartı */}
      <div
        key={index}
        className={`bd-card bd-washi bd-slide-in ${
          feedback === "wrong" ? "bd-shake" : ""
        }`}
        style={{ ["--bd-rot" as string]: "-1.2deg" }}
      >
        <span className="bd-scribble" style={{ top: -20, right: -4 }}>
          🎈
        </span>
        <h2
          className="bd-title"
          style={{ fontSize: "1.9rem", marginBottom: "1.1rem" }}
        >
          {question.q}
        </h2>

        <div style={{ display: "grid", gap: "0.7rem" }}>
          {question.options.map((opt, i) => (
            <button
              key={i}
              className="bd-option bd-dashed"
              disabled={locked}
              onClick={(e) => handleAnswer(i, e)}
            >
              <b style={{ marginRight: 8, color: "var(--bd-brick)" }}>
                {String.fromCharCode(97 + i)})
              </b>
              {opt}
            </button>
          ))}
        </div>

        {/* Geri bildirim notu */}
        {feedback !== "none" && (
          <div
            key={`${feedback}-${shakeTick}`}
            className="bd-slide-in"
            style={{
              marginTop: "1rem",
              padding: "0.7rem 0.9rem",
              borderRadius: 6,
              fontSize: "1.15rem",
              transform: "rotate(-0.8deg)",
              background:
                feedback === "right"
                  ? "color-mix(in srgb, var(--bd-leaf) 22%, var(--bd-note))"
                  : "color-mix(in srgb, var(--bd-brick) 20%, var(--bd-note))",
              border: `2px solid ${
                feedback === "right" ? "var(--bd-leaf)" : "var(--bd-brick)"
              }`,
            }}
          >
            {feedback === "right"
              ? `✅ ${question.rightNote}`
              : `🙃 ${question.wrongNote}`}
          </div>
        )}
      </div>
    </div>
  );
}
