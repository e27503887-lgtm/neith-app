import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Ana sayfa hero'su.
 *
 * Arka plan: iki adet CSS gradient ışık kaynağı (blur 120px, opacity ~0.28),
 * çok yavaş sürüklenen bir drift animasyonuyla. Görsel dosyası, video ya da
 * JS animasyon kütüphanesi yok — LCP tamamen metin, dolayısıyla ilk boyama
 * ağ isteğine bağlı değil.
 *
 * `contain: strict` (.ambient-glow) ışık katmanlarını layout/paint
 * hesabından izole eder; drift animasyonu yalnızca compositor'da çalışır.
 * Sunucu bileşenidir — istemciye 0 byte JS gider.
 */
export default function HomeHero() {
  return (
    <section className="relative isolate overflow-hidden pb-14 pt-16 md:pb-20 md:pt-24">
      {/* Ambient ışık kaynakları */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="ambient-glow ambient-drift -left-24 top-0 h-[26rem] w-[26rem] bg-primary" />
        <span
          className="ambient-glow ambient-drift left-1/2 -top-32 h-[30rem] w-[30rem] bg-indigo-500"
          style={{ animationDirection: "alternate-reverse", animationDuration: "31s" }}
        />
        {/* Zeminle birleşme: alt kenarda ışık tamamen söner. */}
        <span className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-canvas to-transparent" />
      </div>

      {/* Kapsayıcı Bento ızgarasıyla AYNI genişlik ve padding'i kullanır —
          böylece hero metninin sol kenarı kartların sol kenarıyla hizalanır.
          Okunabilirlik ölçüsü içeride `max-w-3xl` ile korunur. */}
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <p className="section-label">Moda zekâsı · Türkiye</p>

        <h1 className="mt-5 max-w-3xl text-[length:var(--text-display)] font-semibold leading-[0.98] tracking-[-0.04em] text-fg">
          Stilini paylaş,
          <br />
          gardırobunu sat.
        </h1>

        <p className="mt-6 max-w-2xl text-[length:var(--text-lead)] leading-relaxed text-fg-muted">
          Kombinlerini keşfettir, yapay zekâ destekli beden ve stil analizini kullan,
          sevmediğin parçalara yeni bir sahip bul — hepsi tek bir yerde.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link
            href="#feed"
            className="btn-glow inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-ink transition-colors duration-150 ease-in-out hover:bg-primary-hover"
          >
            Akışı Keşfet
            <ArrowRight size={15} strokeWidth={2} aria-hidden />
          </Link>

          <Link
            href="/sell"
            className="inline-flex h-11 items-center rounded-xl border border-white/8 bg-white/4 px-5 text-sm font-medium text-fg transition-colors duration-150 ease-in-out hover:border-white/12 hover:bg-white/6"
          >
            İlan Ver
          </Link>
        </div>
      </div>
    </section>
  );
}
