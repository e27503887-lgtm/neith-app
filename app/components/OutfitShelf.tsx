import Link from "next/link";
import Image from "next/image";

type ShelfOutfit = {
  id: number | string;
  title: string;
  image_url: string;
};

export default function OutfitShelf({ outfits }: { outfits: ShelfOutfit[] }) {
  if (outfits.length === 0) return null;

  return (
    <section className="py-8 border-b border-white/6 last:border-none">
      <h2 className="mb-4 text-h3">Kombinler</h2>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {outfits.map((outfit) => (
          <Link
            key={outfit.id}
            href={`/outfit/${outfit.id}`}
            className="group w-48 shrink-0 overflow-hidden rounded-2xl border border-white/6 bg-white/4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6"
          >
            <div className="relative w-full aspect-[3/4] overflow-hidden bg-neutral-50">
              <Image
                src={outfit.image_url}
                alt={outfit.title}
                fill
                sizes="192px"
                className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out group-hover:brightness-100"
              />
            </div>
            <p className="p-3 truncate text-sm text-fg">{outfit.title}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
