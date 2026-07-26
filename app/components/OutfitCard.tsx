import Link from "next/link";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import BrandBadge from "./BrandBadge";
import OutfitLikeButton from "./OutfitLikeButton";
import EloTierBadge from "./EloTierBadge";

type Outfit = {
  id: number | string;
  title: string;
  image_url: string;
  username: string;
  avatar_url?: string | null;
  account_type?: string | null;
  has_tag?: boolean;
  elo_rating?: number | null;
};

export default function OutfitCard({
  outfit,
  priority = false,
}: {
  outfit: Outfit;
  priority?: boolean;
}) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-white/6 bg-white/4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <Link href={`/profile/${outfit.username}`} className="shrink-0">
          {outfit.avatar_url ? (
            <Image
              src={outfit.avatar_url}
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 rounded-full border border-white/10 object-cover"
            />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/6 text-[11px] font-semibold text-fg">
              {outfit.username?.[0]?.toUpperCase()}
            </span>
          )}
        </Link>
        <Link
          href={`/profile/${outfit.username}`}
          className="flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted transition-colors duration-150 hover:text-fg"
        >
          <span className="truncate">@{outfit.username}</span>
          {outfit.account_type === "brand" && <BrandBadge />}
        </Link>
      </div>

      <Link
        href={`/outfit/${outfit.id}`}
        className="relative block aspect-[3/4] w-full overflow-hidden"
      >
        <span className="absolute left-2.5 top-2.5 z-10 rounded-lg border border-white/10 bg-black/50 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-fg backdrop-blur-md">
          Kombin
        </span>
        <EloTierBadge eloRating={outfit.elo_rating} className="absolute right-2.5 top-2.5 z-10" />
        {outfit.has_tag && (
          <span
            aria-label="Etiketli ürün içerir"
            className="absolute bottom-2.5 left-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-ink"
          >
            <ShoppingBag size={13} strokeWidth={1.75} aria-hidden />
          </span>
        )}
        <Image
          src={outfit.image_url}
          alt={outfit.title}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          priority={priority}
          className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out group-hover:brightness-100"
        />
      </Link>

      <div className="px-3 pt-3">
        <h2 className="truncate text-sm leading-snug tracking-[-0.011em] text-fg">
          {outfit.title}
        </h2>
      </div>

      <div className="flex items-center gap-2 p-3">
        <Link
          href={`/outfit/${outfit.id}`}
          className="flex h-10 min-w-0 flex-1 items-center justify-center rounded-xl border border-white/8 bg-white/4 px-3 text-sm font-medium text-fg transition-colors duration-150 ease-in-out hover:border-white/12 hover:bg-white/6"
        >
          Kombini İncele
        </Link>
        <div className="shrink-0">
          <OutfitLikeButton outfitId={outfit.id} />
        </div>
      </div>
    </article>
  );
}
