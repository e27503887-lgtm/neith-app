"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, Images } from "lucide-react";
import WardrobeGrid from "./WardrobeGrid";
import { supabase } from "../utils/supabase";
import { openComposePost } from "../utils/composeEvents";

type ProductGridItem = {
  id: number | string;
  title: string;
  price: number;
  image_url: string;
};

type WardrobeOutfit = {
  id: number | string;
  title: string;
  image_url: string;
  like_count: number;
  is_highlighted: boolean;
};

type PostGridItem = {
  id: number | string;
  cover_url: string;
  cover_type: "image" | "video";
  media_count: number;
  like_count: number;
};

const TABS = [
  { key: "products", label: "Ürünler" },
  { key: "outfits", label: "Kombinler" },
  { key: "posts", label: "Gönderiler" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function ProfileTabs({
  profileId,
  products,
  outfits,
  posts,
}: {
  profileId: string;
  products: ProductGridItem[];
  outfits: WardrobeOutfit[];
  posts: PostGridItem[];
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("products");
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setIsOwner(data.user?.id === profileId);
    });
  }, [profileId]);

  return (
    <div>
      {/* Ana sayfadaki akış filtresiyle aynı segment kontrolü — iki yerde
          iki farklı sekme dili olmasın. */}
      <div
        role="tablist"
        aria-label="Profil içeriği"
        className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-white/6 bg-white/3 p-1"
      >
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`tab-pill whitespace-nowrap ${
              activeTab === tab.key ? "tab-pill-active" : "tab-pill-inactive"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "products" &&
        (products.length === 0 ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-gray-500 text-sm">Henüz ürün paylaşılmamış.</p>
            {isOwner && (
              <Link href="/sell" className="btn-primary">
                İlan Ver
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {products.map((product) => (
              <Link
                key={product.id}
                href={`/product/${product.id}`}
                className="group relative aspect-square overflow-hidden bg-neutral-50"
              >
                <Image
                  src={product.image_url}
                  alt={product.title}
                  fill
                  sizes="(min-width: 1024px) 20vw, 33vw"
                  className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out group-hover:brightness-100"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-150 flex items-center justify-center">
                  <span className="text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-200 ease-in-out">
                    {product.price.toLocaleString("tr-TR")} ₺
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ))}

      {activeTab === "outfits" && <WardrobeGrid profileId={profileId} outfits={outfits} />}

      {activeTab === "posts" &&
        (posts.length === 0 ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-gray-500 text-sm">Henüz gönderi paylaşılmamış.</p>
            {isOwner && (
              <button type="button" onClick={openComposePost} className="btn-primary">
                Gönderi Paylaş
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/post/${post.id}`}
                className="group relative aspect-square overflow-hidden bg-neutral-50"
              >
                {post.cover_type === "video" ? (
                  <video src={post.cover_url} className="w-full h-full object-cover" muted />
                ) : (
                  <Image
                    src={post.cover_url}
                    alt="Gönderi"
                    fill
                    sizes="(min-width: 1024px) 20vw, 33vw"
                    className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out group-hover:brightness-100"
                  />
                )}
                {post.media_count > 1 && (
                  <span className="absolute top-1.5 right-1.5 z-10">
                    <Images size={14} strokeWidth={1.5} />
                  </span>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-150 flex items-center justify-center">
                  <span className="flex items-center gap-1.5 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 ease-in-out">
                    <Heart size={16} fill="currentColor" />
                    <span className="text-sm font-medium">{post.like_count}</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ))}
    </div>
  );
}
