"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Görünür olunca bir kez beliren bölüm.
 *
 * Eskiden framer-motion'ın `whileInView`'ı kullanılıyordu; bu tek efekt için
 * ~30kB gzip JS indirmek performans bütçesine sığmıyordu. Aynı davranış
 * IntersectionObserver + GPU hızlandırmalı bir CSS geçişiyle sağlanıyor.
 *
 * `once: true` semantiği korunur — eleman bir kez göründükten sonra observer
 * kendini söker, scroll boyunca hiçbir iş yapmaz.
 */
export default function FadeInSection({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // IntersectionObserver yoksa (çok eski tarayıcı) içerik doğrudan görünür
    // kalır — animasyon bir süs, içeriğe erişimi asla engellemez.
    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "-60px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${className ?? ""} motion-safe:transition-[opacity,transform] motion-safe:duration-[400ms] motion-safe:ease-[cubic-bezier(0.4,0,0.2,1)] ${
        shown ? "opacity-100 translate-y-0" : "motion-safe:translate-y-2.5 motion-safe:opacity-0"
      }`}
    >
      {children}
    </div>
  );
}
