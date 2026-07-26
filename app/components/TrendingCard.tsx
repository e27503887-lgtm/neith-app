import Link from "next/link";
import Image from "next/image";
import { TrendingUp } from "lucide-react";

type TrendingProduct = {
  kind: "product";
  id: number | string;
  title: string;
  price: number;
  image_url: string;
};

type TrendingOutfit = {
  kind: "outfit";
  id: number | string;
  title: string;
  image_url: string;
};

export type TrendingItem = TrendingProduct | TrendingOutfit;

export default function TrendingCard({ item }: { item: TrendingItem }) {
  const href = item.kind === "product" ? `/product/${item.id}` : `/outfit/${item.id}`;

  return (
    <Link href={href} className="block overflow-hidden rounded-2xl border border-white/6 bg-white/4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6">
      <div className="relative w-full aspect-[3/4] overflow-hidden">
        {item.kind === "outfit" && (
          <span className="absolute left-2.5 top-2.5 z-10 rounded-lg border border-white/10 bg-black/50 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-fg backdrop-blur-md">
            Kombin
          </span>
        )}
        <span className="absolute top-2 right-2 z-10 flex items-center gap-1 bg-primary text-primary-ink text-[11px] uppercase tracking-wide font-medium px-2 py-1">
          <TrendingUp size={11} strokeWidth={2} />
          Trend
        </span>
        <Image
          src={item.image_url}
          alt={item.title}
          fill
          sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 192px"
          className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out hover:brightness-100"
        />
      </div>
      <div className="p-3">
        <h2 className="text-sm truncate">{item.title}</h2>
        {item.kind === "product" && (
          <p className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-fg">
            {item.price.toLocaleString("tr-TR")} ₺
          </p>
        )}
      </div>
    </Link>
  );
}
