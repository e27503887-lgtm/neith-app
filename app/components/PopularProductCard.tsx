import Link from "next/link";
import Image from "next/image";
import { Heart, MessageCircle } from "lucide-react";

type PopularProduct = {
  id: number | string;
  title: string;
  price: number;
  image_url: string;
  like_count: number;
  comment_count: number;
};

export default function PopularProductCard({
  product,
  rank,
}: {
  product: PopularProduct;
  rank: number;
}) {
  return (
    <Link
      href={`/product/${product.id}`}
      className="block overflow-hidden rounded-2xl border border-white/6 bg-white/4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6"
    >
      <div className="relative w-full aspect-[3/4] overflow-hidden">
        <span className="absolute left-2.5 top-2.5 z-10 rounded-lg border border-white/10 bg-black/50 px-2 py-1 backdrop-blur-md">
          <span className="text-lg font-semibold tracking-[-0.02em] text-fg leading-none">
            {String(rank).padStart(2, "0")}
          </span>
        </span>
        <Image
          src={product.image_url}
          alt={product.title}
          fill
          sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 192px"
          className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out hover:brightness-100"
        />
      </div>
      <div className="p-3">
        <h2 className="text-sm truncate">{product.title}</h2>
        <p className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-fg">
          {product.price.toLocaleString("tr-TR")} ₺
        </p>
        <div className="flex items-center gap-3 text-xs text-fg-muted mt-1">
          <span className="flex items-center gap-1">
            <Heart size={12} strokeWidth={1.5} /> {product.like_count}
          </span>
          <span className="flex items-center gap-1">
            <MessageCircle size={12} strokeWidth={1.5} /> {product.comment_count}
          </span>
        </div>
      </div>
    </Link>
  );
}
