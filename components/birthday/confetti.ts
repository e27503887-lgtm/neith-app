import confetti from "canvas-confetti";
import { CONFETTI_COLORS } from "@/lib/birthday-config";

function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

// Küçük yerel patlama (doğru cevap, anıya dokunma).
export function miniConfetti(x = 0.5, y = 0.5): void {
  if (reducedMotion()) return;
  confetti({
    particleCount: 40,
    spread: 55,
    startVelocity: 28,
    origin: { x, y },
    colors: CONFETTI_COLORS,
    scalar: 0.9,
    disableForReducedMotion: true,
  });
}

// Büyük kutlama patlaması (zarf açılışı, anket bitişi).
export function bigConfetti(): void {
  if (reducedMotion()) return;
  const end = Date.now() + 900;
  (function frame() {
    confetti({
      particleCount: 6,
      angle: 60,
      spread: 60,
      origin: { x: 0 },
      colors: CONFETTI_COLORS,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 6,
      angle: 120,
      spread: 60,
      origin: { x: 1 },
      colors: CONFETTI_COLORS,
      disableForReducedMotion: true,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

// Havai fişek (mum üfleme finali).
export function fireworks(): void {
  if (reducedMotion()) return;
  const end = Date.now() + 1600;
  (function frame() {
    confetti({
      particleCount: 5,
      startVelocity: 45,
      spread: 360,
      ticks: 60,
      origin: { x: Math.random(), y: Math.random() * 0.5 },
      colors: CONFETTI_COLORS,
      disableForReducedMotion: true,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}
