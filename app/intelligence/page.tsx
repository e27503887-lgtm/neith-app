"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../utils/supabase";
import StyleReport from "../components/StyleReport";
import CapsulePlanner from "../components/CapsulePlanner";
import StyleAssistantPanel from "../components/StyleAssistantPanel";
import WardrobeSection from "../components/WardrobeSection";
import PersonalOutfitsSection from "../components/PersonalOutfitsSection";
import RecommendationsSection from "../components/RecommendationsSection";

type OwnOutfit = { style_tag: string | null };
type OwnProduct = { id: number | string; title: string; image_url: string };

export default function IntelligencePage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [outfits, setOutfits] = useState<OwnOutfit[]>([]);
  const [products, setProducts] = useState<OwnProduct[]>([]);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        router.push("/login");
        return;
      }

      const [{ data: outfitRows }, { data: productRows }] = await Promise.all([
        supabase.from("outfits").select("style_tag").eq("user_id", data.user.id),
        supabase
          .from("products")
          .select("id, title, image_url")
          .eq("user_id", data.user.id)
          .order("created_at", { ascending: false }),
      ]);

      setUser(data.user);
      setOutfits(outfitRows ?? []);
      setProducts(productRows ?? []);
      setCheckingAuth(false);
    });
  }, [router]);

  if (checkingAuth || !user) {
    return null;
  }

  return (
    <main className="min-h-screen bg-canvas px-4 pb-16 pt-20 md:px-6 md:pt-24">
      <div className="mx-auto max-w-4xl">
        <header className="mb-10 border-b border-white/6 pb-8">
          <p className="section-label">Stil Asistanı</p>
          <h1 className="mt-4">Stil Zekâsı</h1>
          <p className="mt-4 max-w-xl text-[length:var(--text-lead)] leading-relaxed text-fg-muted">
            Paylaştığın kombinlerin analizini ve gardırobundan üretilen haftalık kombin
            önerilerini burada bul.
          </p>
        </header>

        <div className="space-y-10">
          <WardrobeSection user={user} />
          <PersonalOutfitsSection user={user} />
          <RecommendationsSection user={user} />
          <StyleAssistantPanel products={products} totalItemCount={outfits.length + products.length} />
          <StyleReport outfits={outfits} />
          <CapsulePlanner products={products} />
        </div>
      </div>
    </main>
  );
}
