"use client";

import Link from "next/link";
import { MessageCircle, Sparkles, CalendarDays } from "lucide-react";

type Story = {
  id: string;
  title: string;
  excerpt: string;
  category: string;
};

const stories: Story[] = [
  {
    id: "s1",
    title: "Moda Haftası: Haftanın En İyi 5 Kombini",
    excerpt: "Yeni sezonun en cesur sokak stillerini, podyumdan aldığımız detaylarla bir araya getirdik.",
    category: "Özet",
  },
  {
    id: "s2",
    title: "Stil Kılavuzu: Minimalist Yaz Katmanları",
    excerpt: "Hafif dokular, sıcak tonlar ve akıcı çizgilerle editoryal bir görünüm yaratın.",
    category: "Trend",
  },
  {
    id: "s3",
    title: "Sahne Arkası: Tasarımcılarla Canlı Sohbet",
    excerpt: "Marka isimleriyle gerçekleştirdiğimiz özel röportajlarla trendlerin perde arkasına bakıyoruz.",
    category: "Röportaj",
  },
];

export default function EditorialHub() {
  return (
    <aside className="overflow-hidden rounded-2xl border border-white/6 bg-white/4">
      {/* Başlık: solid cyan blok kaldırıldı. Aksan yalnızca ikon ve CTA'da
          kalır; dolgu olarak kullanıldığında üzerindeki metin okunaksızdı. */}
      <header className="flex items-start justify-between gap-3 border-b border-white/6 px-5 py-5">
        <div>
          <p className="section-label">Moda Dergisi</p>
          <h2 className="mt-3 text-h3">Editoryal</h2>
        </div>
        <Sparkles size={18} strokeWidth={1.75} aria-hidden className="mt-1 shrink-0 text-primary" />
      </header>

      <div className="space-y-6 p-5">
        <section>
          <p className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
            <CalendarDays size={14} strokeWidth={1.75} aria-hidden />
            Moda Haftası Özetleri
          </p>
          <div className="space-y-2">
            {stories.slice(0, 2).map((story) => (
              <article
                key={story.id}
                className="rounded-xl border border-white/6 bg-white/2 p-4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6"
              >
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                  {story.category}
                </p>
                <h3 className="text-[0.9375rem] font-medium leading-snug tracking-[-0.015em] text-fg">
                  {story.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-muted">{story.excerpt}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-white/6 bg-white/2 p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
                Canlı Sohbet
              </p>
              <h3 className="mt-2 text-[0.9375rem] font-medium tracking-[-0.015em] text-fg">
                Toplantıya Katıl
              </h3>
            </div>
            <MessageCircle
              size={17}
              strokeWidth={1.75}
              aria-hidden
              className="mt-0.5 shrink-0 text-fg-subtle"
            />
          </div>
          <p className="text-sm leading-relaxed text-fg-muted">
            Moda Haftası ekibiyle özel sohbetler, güncel röportajlar ve sahne arkası anları
            için bu panoyu takip edin.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Link
              href="/messages"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-ink transition-colors duration-150 ease-in-out hover:bg-primary-hover"
            >
              Canlı Sohbete Katıl
            </Link>
            <Link
              href="/fashion-week"
              className="inline-flex h-11 items-center justify-center rounded-xl text-sm font-medium text-fg-muted transition-colors duration-150 ease-in-out hover:bg-white/4 hover:text-fg"
            >
              Moda Haftası detayları →
            </Link>
          </div>
        </section>
      </div>
    </aside>
  );
}
