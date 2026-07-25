import type { Metadata } from "next";
import { fetchCelebration } from "@/lib/birthday-config";
import Celebration from "@/components/birthday/Celebration";

type Params = { params: Promise<{ slug: string }> };

// Sekme başlığı: site adı GEÇMEZ — sadece "İyi ki doğdun [İSİM] 🎂".
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const config = await fetchCelebration(slug);
  return {
    title: config ? `İyi ki doğdun ${config.name} 🎂` : "🎂",
    robots: { index: false, follow: false },
  };
}

export default async function KutlamaPage({ params }: Params) {
  const { slug } = await params;
  const config = await fetchCelebration(slug);

  if (!config) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: "2rem",
          textAlign: "center",
        }}
      >
        <div className="bd-card bd-washi" style={{ maxWidth: 380 }}>
          <div style={{ fontSize: "2.4rem", marginBottom: "0.5rem" }}>🕵️</div>
          <p className="bd-title" style={{ fontSize: "1.8rem" }}>
            Burada bir şey yok...
          </p>
          <p style={{ opacity: 0.75, marginTop: "0.4rem" }}>
            Belki de yanlış kapıyı çaldın.
          </p>
        </div>
      </div>
    );
  }

  return <Celebration config={config} />;
}
