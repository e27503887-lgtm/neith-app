import Link from "next/link";
import Image from "next/image";
import BrandBadge from "./BrandBadge";

type BrandPickProduct = {
  id: number | string;
  title: string;
  price: number;
  image_url: string;
  username: string;
};

export default function BrandPickCard({ product }: { product: BrandPickProduct }) {
  return (
    <Link
      href={`/product/${product.id}`}
      className="group block overflow-hidden rounded-2xl border border-white/6 bg-white/4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6"
    >
      <div className="relative w-full aspect-[3/4] overflow-hidden">
        <Image
          src={product.image_url}
          alt={product.title}
          fill
          sizes="192px"
          className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out group-hover:brightness-100"
        />
      </div>
      <div className="p-3">
        <span className="flex items-center gap-1 text-xs uppercase tracking-wide text-fg-muted mb-1 truncate">
          <BrandBadge /> {product.username}
        </span>
        <h2 className="text-sm truncate">{product.title}</h2>
        <p className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-fg">{product.price.toLocaleString("tr-TR")} ₺</p>
      </div>
    </Link>
  );
}
