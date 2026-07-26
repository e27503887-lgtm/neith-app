"use client";

import { useEffect, useState } from "react";

/**
 * `AnimatePresence`ın tek ihtiyacımız olan davranışı: bir eleman kapanırken
 * DOM'da çıkış geçişi bitene kadar kalsın.
 *
 * framer-motion bunun için ~30kB gzip JS indiriyordu; burada aynı sonuç
 * bir zamanlayıcı ve iki boolean ile elde ediliyor. Geçişin kendisi CSS'e
 * (opacity/transform) bırakılır — GPU'da çalışır, ana iş parçacığını
 * meşgul etmez.
 *
 * @param open  Elemanın açık olması isteniyor mu.
 * @param durationMs Çıkış geçişinin süresi; CSS'teki değerle aynı olmalı.
 * @returns `mounted` — DOM'da dursun mu; `visible` — "açık" sınıfları uygulansın mı.
 */
export function usePresence(open: boolean, durationMs = 200) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(open);

  // Tüm setState çağrıları bir zamanlayıcı/kare geri çağrısının içinde durur;
  // effect gövdesinde senkron state güncellemesi yapılmaz (zincirleme render).
  useEffect(() => {
    if (open) {
      let second = 0;
      // Giriş geçişinin çalışabilmesi için eleman "kapalı" sınıflarla bir kare
      // boyanmalı; aksi halde tarayıcı başlangıç ve bitiş durumunu aynı karede
      // görüp geçişi tamamen atlar. Bu yüzden iki ardışık kare beklenir.
      const first = requestAnimationFrame(() => {
        setMounted(true);
        second = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
      };
    }

    const frame = requestAnimationFrame(() => setVisible(false));
    const timer = window.setTimeout(() => setMounted(false), durationMs);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [open, durationMs]);

  return { mounted, visible };
}
