"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import emailjs from "@emailjs/browser";

/* ============================================================================
   ⚙️  EMAILJS AYARLARI — BURAYI KENDİ BİLGİLERİNLE DOLDUR
   ----------------------------------------------------------------------------
   İki yol var, ikisi de çalışır:

   A) Kolay yol — aşağıdaki üç tırnak içini doğrudan değiştir.
   B) Temiz yol (önerilen) — proje kökündeki `.env.local` dosyasına yaz:

        NEXT_PUBLIC_EMAILJS_SERVICE_ID=service_xxxxxxx
        NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=template_xxxxxxx
        NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=xxxxxxxxxxxxxxx

      (.env* zaten .gitignore'da; env varsa aşağıdaki sabitler yok sayılır.)

   Not: EmailJS "Public Key" zaten tarayıcıya açılmak için tasarlanmıştır,
   gizli anahtar DEĞİLDİR. Yine de EmailJS panelinden domain kısıtı ve
   rate-limit açmanı öneririm.
   ========================================================================= */
const EMAILJS_SERVICE_ID =
  process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? "SERVICE_ID"; // ⬅️ EmailJS → Email Services
const EMAILJS_TEMPLATE_ID =
  process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ?? "TEMPLATE_ID"; // ⬅️ EmailJS → Email Templates
const EMAILJS_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ?? "PUBLIC_KEY"; // ⬅️ EmailJS → Account → General

/* ============================================================================
   AŞAMA METİNLERİ — istediğin gibi ekle/çıkar, sıra bu dizideki sıradır.
   ----------------------------------------------------------------------------
   Uzun paragrafı tek ekrana sıkıştırmak yerine cümlelere böldüm: her cümle
   kendi ekranında, kendi sessizliğiyle okunuyor. Aynı kelimeler, çok daha
   uzun ve etkili bir tempo.

   ⬇️ "[ARA]" ile işaretlediklerim akışı bağlamak için benim eklediğim geçiş
      cümleleri — kendi cümlelerinle değiştirebilir ya da silebilirsin.
   ========================================================================= */
const STAGES = [
  "Selammm hanfenziii",
  "Sana söylemek istediğim birkaç şey var.", // [ARA]
  "Acele etme, tek tek oku.", // [ARA]
  "Seninle vakit geçirmek bana o kadar iyi geliyor ki...",
  "Seni çok önemsiyorum ve gerçekten çok seviyorum.",
  "Bir ay önce bana bunları yaşayacağımı söyleselerdi ihtimal vermezdim.",
  "Ama oldu işte.", // [ARA]
  "Her şeyi bu kadar güzelleştirdiğin için teşekkür ederim. (Yazım yanlışı yaptıysam affet 😁)",
  "Bunu ileri bir aşamaya taşımak istiyorum. (Valide sultandan da onay aldığımıza göre 😂)",
  "O yüzden sana soracağım tek bir şey kaldı.", // [ARA]
  "Kısacası benimle sevgili olur musun?",
] as const;

// Uzun cümleler bir kademe küçük puntoyla, daha ferah satır arasıyla gösterilir.
// Sabit indeks yerine uzunluk eşiği: metinleri değiştirdiğinde kendiliğinden
// doğru davranır, burayı güncellemen gerekmez.
const LONG_TEXT_THRESHOLD = 72;

// Kelimelerin tek tek belirme aralığı. Okuma temposunu belirleyen tek sayı —
// yavaşlatmak istersen büyüt.
const WORD_STAGGER_MS = 85;

const LAST_STAGE = STAGES.length - 1;
const FADE_OUT_MS = 380; // .sp-stage.is-out süresiyle eşleşmeli

// "Hayır" her kaçışta biraz daha çaresizleşir.
const NO_LABELS = [
  "Hayır",
  "Emin misin?",
  "Bir daha düşün",
  "Yakalayamazsın",
  "Cidden mi?",
  "Olmaz öyle",
  "Kaçtım bile",
] as const;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* ============================================================================
   Şölen — iki perdeli: ÖNCE ÇİÇEKLER, SONRA KALPLER.
   İki dalgayı ayırmak, tek karışık patlamaya göre çok daha okunaklı: göz önce
   çiçek yağmurunu algılıyor, o dağılırken kalpler devralıyor.
   ========================================================================= */
const FLOWERS = ["🌸", "🌷", "🌼", "💐"];
const HEARTS = ["💖", "❤️", "💕", "💗"];

// Emoji'den konfeti şekli üretimi pahalı bir işlem (her biri offscreen canvas'a
// çiziliyor) — bu yüzden dalga başına bir kez üretilip tüm frame'lerde kullanılır.
function makeShapes(emojis: string[], scalar: number) {
  return emojis.map((text) => confetti.shapeFromText({ text, scalar }));
}

// Tek bir dalga: ortadan patlama + iki yandan süreli akış.
function wave(emojis: string[], scalar: number, durationMs: number, burst: number) {
  const shapes = makeShapes(emojis, scalar);
  const base = { shapes, scalar, ticks: 280, disableForReducedMotion: true };

  confetti({ ...base, particleCount: burst, spread: 115, origin: { y: 0.62 } });

  const end = Date.now() + durationMs;
  (function frame() {
    confetti({
      ...base,
      particleCount: 2,
      angle: 60,
      spread: 72,
      origin: { x: 0, y: 0.78 },
    });
    confetti({
      ...base,
      particleCount: 2,
      angle: 120,
      spread: 72,
      origin: { x: 1, y: 0.78 },
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

function celebrate() {
  if (prefersReducedMotion()) return;

  // 1. perde — çiçekler.
  wave(FLOWERS, 2.2, 1400, 55);

  // 2. perde — kalpler (çiçekler düşmeye başlarken devreye girer).
  setTimeout(() => {
    wave(HEARTS, 2.6, 2200, 70);

    // Finalde yukarıdan rastgele kalp havai fişekleri.
    const shapes = makeShapes(HEARTS, 2.6);
    const end = Date.now() + 2000;
    (function frame() {
      confetti({
        shapes,
        scalar: 2.6,
        particleCount: 3,
        startVelocity: 34,
        spread: 360,
        ticks: 200,
        origin: { x: Math.random(), y: Math.random() * 0.45 },
        disableForReducedMotion: true,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }, 1100);
}

export default function SurprizPage() {
  const [stage, setStage] = useState(0);
  const [leaving, setLeaving] = useState(false); // fade-out sürüyor mu
  const [accepted, setAccepted] = useState(false);

  // "Hayır" butonunun kaçış durumu. null = henüz normal akışta.
  const [noPos, setNoPos] = useState<{ x: number; y: number } | null>(null);
  const [dodges, setDodges] = useState(0);
  const noRef = useRef<HTMLButtonElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);

  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sent = useRef(false); // e-posta bir kez gitsin (StrictMode + çift tık)

  useEffect(
    () => () => {
      if (fadeTimer.current) clearTimeout(fadeTimer.current);
    },
    [],
  );

  /* --- Aşama geçişi: önce fade-out, sonra metin değişir, sonra fade-in --- */
  const advance = useCallback(() => {
    if (leaving || stage >= LAST_STAGE) return;
    setLeaving(true);
    fadeTimer.current = setTimeout(() => {
      setStage((s) => s + 1);
      setLeaving(false);
    }, FADE_OUT_MS);
  }, [leaving, stage]);

  // Klavye ile de ilerlensin (erişilebilirlik + masaüstü alışkanlığı).
  useEffect(() => {
    if (stage >= LAST_STAGE) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance, stage]);

  /* --- "Hayır" kaçışı --------------------------------------------------- */
  const flee = useCallback(() => {
    const el = noRef.current;
    if (!el) return;

    const pad = 14;
    const { offsetWidth: w, offsetHeight: h } = el;
    const maxX = Math.max(pad, window.innerWidth - w - pad);
    const maxY = Math.max(pad, window.innerHeight - h - pad);

    const rect = el.getBoundingClientRect();
    const yesRect = yesRef.current?.getBoundingClientRect();
    // Anlamlı bir sıçrama olsun: ekranın kısa kenarının en az %35'i kadar.
    const minJump = Math.min(window.innerWidth, window.innerHeight) * 0.35;

    let x = rect.left;
    let y = rect.top;
    for (let i = 0; i < 16; i++) {
      const cx = pad + Math.random() * (maxX - pad);
      const cy = pad + Math.random() * (maxY - pad);
      const farEnough = Math.hypot(cx - rect.left, cy - rect.top) >= minJump;
      // "Evet"in üstüne oturup onu kapatmasın.
      const clearOfYes =
        !yesRect ||
        cx + w < yesRect.left - 12 ||
        cx > yesRect.right + 12 ||
        cy + h < yesRect.top - 12 ||
        cy > yesRect.bottom + 12;
      x = cx;
      y = cy;
      if (farEnough && clearOfYes) break;
    }

    setNoPos({ x, y });
    setDodges((d) => d + 1);
  }, []);

  // Pencere yeniden boyutlanınca kaçak buton ekran dışında kalmasın.
  useEffect(() => {
    if (!noPos) return;
    const onResize = () => {
      const el = noRef.current;
      if (!el) return;
      setNoPos((p) =>
        p
          ? {
              x: Math.min(p.x, Math.max(14, window.innerWidth - el.offsetWidth - 14)),
              y: Math.min(p.y, Math.max(14, window.innerHeight - el.offsetHeight - 14)),
            }
          : p,
      );
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [noPos]);

  /* --- "Evet" ----------------------------------------------------------- */
  const handleYes = useCallback(() => {
    if (accepted) return;
    setAccepted(true);
    celebrate();

    // E-posta: fire-and-forget. Hata olsa bile ekrandaki kutlama bozulmaz —
    // o an önemli olan tek şey karşıdaki kişinin gördüğü şey.
    if (sent.current) return;
    sent.current = true;

    if (EMAILJS_PUBLIC_KEY === "PUBLIC_KEY") {
      console.warn("[surpriz] EmailJS anahtarları doldurulmamış, e-posta atlanıyor.");
      return;
    }

    emailjs
      .send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          // Bu anahtarlar EmailJS şablonundaki {{...}} değişkenleriyle eşleşmeli.
          title: "O EVET DEDİ! 💍",
          message: "Sürpriz sayfasında 'Evet' butonuna basıldı.",
          answer: "Evet",
          dodges: String(dodges), // "Hayır"a kaç kez denedi 😄
          time: new Date().toLocaleString("tr-TR", {
            timeZone: "Europe/Istanbul",
          }),
        },
        { publicKey: EMAILJS_PUBLIC_KEY },
      )
      .catch((err: unknown) => {
        console.error("[surpriz] EmailJS gönderimi başarısız:", err);
      });
  }, [accepted, dodges]);

  /* --- Render ----------------------------------------------------------- */
  const stageClass = `sp-stage ${leaving ? "is-out" : "is-in"}`;

  if (accepted) {
    return (
      <div className="sp-tap sp-tap--static">
        <div className="sp-stage is-in">
          <span className="sp-final-heart" aria-hidden="true">
            💖
          </span>
          <p className="sp-line">Seni seviyorum!</p>
          <p className="sp-final-note">
            Bugünün tarihini bir kenara not ediyorum.
            <br />
            Bundan sonrası ikimizin.
          </p>
        </div>
      </div>
    );
  }

  const isAsk = stage === LAST_STAGE;
  const text = STAGES[stage];
  const words = text.split(" ");

  // İpucu ve butonlar, cümle tamamen belirdikten SONRA görünsün — yoksa göz
  // metni okumadan aşağıdaki hedefe kayıyor.
  const tailDelay = {
    "--tail-delay": `${words.length * WORD_STAGGER_MS + 500}ms`,
  } as React.CSSProperties;

  // Kaçak buton. Masaüstünde hover, mobilde ilk dokunuşta kaçar: onPointerDown
  // click'ten ÖNCE tetiklendiği için parmakla da yakalanamaz.
  // Kaçmadan önce .sp-actions'ın, kaçtıktan sonra .sp-tap'in çocuğu olarak
  // render edilir (aşağıdaki nota bak).
  const noButton = (
    <button
      ref={noRef}
      type="button"
      className={`sp-btn sp-btn--no${noPos ? " sp-btn--fled" : ""}`}
      style={noPos ? { left: noPos.x, top: noPos.y } : undefined}
      onMouseEnter={flee}
      onPointerDown={(e) => {
        e.preventDefault();
        flee();
      }}
      onFocus={flee}
      onClick={(e) => {
        e.preventDefault();
        flee();
      }}
    >
      {NO_LABELS[Math.min(dodges, NO_LABELS.length - 1)]}
    </button>
  );

  return (
    <div
      className={`sp-tap${isAsk ? " sp-tap--static" : ""}`}
      onClick={isAsk ? undefined : advance}
      role={isAsk ? undefined : "button"}
      tabIndex={isAsk ? undefined : 0}
      aria-label={isAsk ? undefined : "Devam et"}
    >
      {/* key={stage}: kap her aşamada yeniden takılır, böylece kelime
          animasyonları baştan oynar. */}
      <div className={stageClass} key={stage}>
        <p
          className={`sp-line${text.length > LONG_TEXT_THRESHOLD ? " sp-line--long" : ""}${
            isAsk ? " sp-line--ask" : ""
          }`}
        >
          {words.map((word, i) => (
            <Fragment key={i}>
              <span
                className="sp-word"
                style={{ "--d": `${i * WORD_STAGGER_MS}ms` } as React.CSSProperties}
              >
                {word}
              </span>
              {i < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </p>

        {isAsk ? (
          <div className="sp-actions" style={tailDelay}>
            <button
              ref={yesRef}
              type="button"
              className="sp-btn sp-btn--yes"
              onClick={handleYes}
            >
              Evet
            </button>

            {/* Henüz kaçmadıysa "Evet"in yanında durur. */}
            {noPos ? null : noButton}
          </div>
        ) : (
          <p className="sp-hint" style={tailDelay}>
            devam etmek için dokun
          </p>
        )}
      </div>

      {/* Kaçtıktan sonra .sp-stage'in DIŞINDA yaşar: o kap sürekli bir
          `transform` taşıyor ve transform'lu bir ata, `position: fixed`
          çocuklar için yeni bir konumlanma referansı yaratır — buton
          viewport'a göre değil o kutuya göre yerleşirdi. Burada ise
          left/top doğrudan ekran koordinatı. */}
      {isAsk && noPos ? noButton : null}
    </div>
  );
}
