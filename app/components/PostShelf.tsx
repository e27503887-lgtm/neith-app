import Link from "next/link";
import Image from "next/image";

type ShelfPost = {
  id: number | string;
  cover_url: string;
  cover_type: "image" | "video";
};

export default function PostShelf({ posts }: { posts: ShelfPost[] }) {
  if (posts.length === 0) return null;

  return (
    <section className="py-8 border-b border-white/6 last:border-none">
      <h2 className="mb-4 text-h3">Gönderiler</h2>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/post/${post.id}`}
            className="group w-48 shrink-0 overflow-hidden rounded-2xl border border-white/6 bg-white/4 transition-colors duration-200 ease-in-out hover:border-white/12 hover:bg-white/6"
          >
            <div className="relative w-full aspect-[3/4] overflow-hidden bg-neutral-50">
              {post.cover_type === "video" ? (
                <video src={post.cover_url} className="w-full h-full object-cover" muted />
              ) : (
                <Image
                  src={post.cover_url}
                  alt="Gönderi"
                  fill
                  sizes="192px"
                  className="object-cover brightness-[0.92] transition-[filter] duration-200 ease-in-out group-hover:brightness-100"
                />
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
