"use client";

import { useEffect, useRef, useState } from "react";
import type { BirthdayConfig } from "@/lib/birthday-config";
import { isCelebrationOpen } from "@/lib/birthday-config";
import { bigConfetti } from "./confetti";
import Countdown from "./Countdown";
import Envelope from "./Envelope";
import Quiz from "./Quiz";
import Reveal from "./Reveal";
import Cassette from "./Cassette";

// Sürprizin orkestratörü: perde → (başlık + anket) → kutlama açılışı.
// Müzik <audio> burada yönetilir (loop, ses ~%60). Tüm akış client tarafı.
export default function Celebration({ config }: { config: BirthdayConfig }) {
  const [mounted, setMounted] = useState(false);
  const [opened, setOpened] = useState(false);
  const [quizDone, setQuizDone] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const hasQuestions = config.questions.length > 0;

  // Tarih bazlı dallanma yalnızca client'ta (hydration uyumu için).
  useEffect(() => {
    setMounted(true); // eslint-disable-line react-hooks/set-state-in-effect
    if (audioRef.current) audioRef.current.volume = 0.6;
  }, []);

  function startMusic() {
    bigConfetti();
    const a = audioRef.current;
    if (!a) return;
    a.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  }

  function toggleMusic() {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      a.play()
        .then(() => setPlaying(true))
        .catch(() => {});
    } else {
      // Kullanıcı duraklatırsa otomatik yeniden başlatma YOK.
      a.pause();
      setPlaying(false);
    }
  }

  if (!mounted) return <div style={{ minHeight: "100dvh" }} />;

  // Doğum günü GELMEDEN: sadece geri sayım.
  if (!isCelebrationOpen(config.celebrationDate)) {
    return <Countdown celebrationDate={config.celebrationDate} />;
  }

  return (
    <div style={{ minHeight: "100dvh", position: "relative", overflowX: "hidden" }}>
      {config.song && (
        <audio ref={audioRef} src={config.song.url} loop preload="auto" />
      )}

      {/* Perde (zarf) — açılınca kalkar */}
      {!opened && (
        <Envelope onOpen={startMusic} onFinished={() => setOpened(true)} />
      )}

      {/* 2. Başlık */}
      <header style={{ textAlign: "center", padding: "3rem 1.2rem 0.5rem" }}>
        <h1 className="bd-title" style={{ fontSize: "clamp(2.6rem, 9vw, 4.4rem)" }}>
          iyi ki <span className="bd-highlight">doğdun</span> {config.name}!
        </h1>
        {hasQuestions && !quizDone && (
          <p style={{ fontSize: "1.25rem", opacity: 0.8, marginTop: "0.4rem" }}>
            ~ ama önce küçük bir test var 📝 ~
          </p>
        )}
      </header>

      {/* 3. Anket → 4. Kutlama açılışı */}
      {hasQuestions && !quizDone ? (
        <Quiz
          questions={config.questions}
          onComplete={() => {
            bigConfetti();
            setQuizDone(true);
          }}
        />
      ) : (
        <Reveal config={config} />
      )}

      {config.song && opened && (
        <Cassette song={config.song} playing={playing} onToggle={toggleMusic} />
      )}
    </div>
  );
}
