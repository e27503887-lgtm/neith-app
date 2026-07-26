import Link from "next/link";
import type { Metadata } from "next";
import FollowButton from "../../components/FollowButton";
import { supabase } from "../../utils/supabase";
import UserProfileCard from "../../components/UserProfileCard";
import ProfileReviews from "../../components/ProfileReviews";
import ProfileMenu from "../../components/ProfileMenu";
import EditorialHub from "../../components/EditorialHub";
import StyleTags from "../../components/StyleTags";
import ProfileTabs from "../../components/ProfileTabs";
import AdminPanelLink from "../../components/AdminPanelLink";
import BrandProfileHeader from "../../components/BrandProfileHeader";
import ProductShelf from "../../components/ProductShelf";
import OutfitShelf from "../../components/OutfitShelf";
import PostShelf from "../../components/PostShelf";
import { CATEGORIES } from "@/lib/categories";
import { enrichPostsWithMedia } from "@/lib/posts";

// Bu sayfa dinamik API kullanmadığı için Next.js onu build/ilk istekte
// statik olarak prerender edip cache'leyebiliyordu (aynı kök neden daha
// önce /outfits'te bulunup düzeltilmişti). profiles satırı hesap
// oluşturma sonrası CLIENT tarafında (LoginForm.tsx) eklendiği için, bir
// kullanıcının profiline ilk ziyaret bu satır henüz yazılmadan (ör.
// signup'ın hemen ardından, ya da botlar/önbellek ısıtma sırasında)
// gerçekleşirse "Kullanıcı bulunamadı" HTML'i o path için KALICI olarak
// önbelleğe yazılıyor ve profil gerçekten var olsa bile bir sonraki
// deploy'a kadar herkese (kullanıcının kendisi dahil) o hatalı sayfa
// gösteriliyordu. force-dynamic bunu önler, her istekte taze veri çeker.
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ username: string }>;
};

const FALLBACK_METADATA: Metadata = {
  title: "Profil — Neith",
  description: "Neith'te ikinci el moda ve stil topluluğu.",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { username } = await params;
    const { data: profile } = await supabase
      .from("profiles")
      .select("username, bio, avatar_url")
      .eq("username", username)
      .single();

    if (!profile) return FALLBACK_METADATA;

    const title = `${profile.username} — Neith`;
    const description = profile.bio?.trim() || `Neith'te ${profile.username}'in profili`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images: [{ url: profile.avatar_url || "/og-default.png" }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [profile.avatar_url || "/og-default.png"],
      },
    };
  } catch {
    return FALLBACK_METADATA;
  }
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "*, style_tags, size_top, size_bottom, size_shoe, show_sizes, show_wardrobe_value"
    )
    .eq("username", username)
    .single();

  if (!profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-4 pb-16 pt-20 md:px-6 md:pt-24">
        <div className="w-full max-w-sm rounded-2xl border border-white/6 bg-white/4 p-8 text-center">
          <p className="section-label justify-center">Bulunamadı</p>
          <h1 className="mt-4 text-h3">Böyle bir kullanıcı yok</h1>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Bu kullanıcı adı değişmiş ya da hesap kapatılmış olabilir.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-ink transition-colors duration-150 ease-in-out hover:bg-primary-hover"
          >
            Ana sayfaya dön
          </Link>
        </div>
      </main>
    );
  }

  const { data: badgeRows } = await supabase
    .from("badges")
    .select("badge_key")
    .eq("user_id", profile.id);

  const badgeKeys = (badgeRows ?? []).map((b) => b.badge_key);

  const { data: products } = await supabase
    .from("products")
    .select("id, price, title, image_url, category")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false });

  const wardrobeValue = (products ?? []).reduce(
    (sum, product) => sum + (product.price ?? 0),
    0
  );

  const productIds = (products ?? []).map((p) => p.id);
  const { data: commentRows } = productIds.length
    ? await supabase.from("comments").select("product_id").in("product_id", productIds)
    : { data: [] as { product_id: number | string }[] };

  const commentCountByProduct = new Map<number | string, number>();
  (commentRows ?? []).forEach((c) => {
    commentCountByProduct.set(c.product_id, (commentCountByProduct.get(c.product_id) ?? 0) + 1);
  });

  const { data: outfits } = await supabase
    .from("outfits")
    .select("*")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false });

  const outfitIds = (outfits ?? []).map((o) => o.id);
  const { data: outfitLikeRows } = outfitIds.length
    ? await supabase.from("outfit_likes").select("outfit_id").in("outfit_id", outfitIds)
    : { data: [] as { outfit_id: number | string }[] };

  const likeCountByOutfit = new Map<number | string, number>();
  (outfitLikeRows ?? []).forEach((l) => {
    likeCountByOutfit.set(l.outfit_id, (likeCountByOutfit.get(l.outfit_id) ?? 0) + 1);
  });

  const wardrobeOutfits = (outfits ?? []).map((o) => ({
    id: o.id,
    title: o.title,
    image_url: o.image_url,
    like_count: likeCountByOutfit.get(o.id) ?? 0,
    is_highlighted: o.is_highlighted ?? false,
  }));

  const { data: postsRaw } = await supabase
    .from("posts")
    .select("*")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false });

  const enrichedPosts = await enrichPostsWithMedia(postsRaw ?? []);

  const postsForGrid = enrichedPosts.map((p) => ({
    id: p.id,
    cover_url: p.cover_url,
    cover_type: p.cover_type,
    media_count: p.media_count,
    like_count: p.like_count,
  }));

  const productsForGrid = (products ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    price: p.price,
    image_url: p.image_url,
  }));

  const { count: followerCount } = await supabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("following_id", profile.id);

  const { count: followingCount } = await supabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("follower_id", profile.id);

  if (profile.account_type === "brand") {
    const joinedLabel = new Date(profile.created_at).toLocaleDateString("tr-TR", {
      month: "long",
      year: "numeric",
    });

    const productsByCategory = new Map<string, NonNullable<typeof products>>();
    (products ?? []).forEach((p) => {
      const key = p.category ?? "diger";
      const list = productsByCategory.get(key) ?? [];
      list.push(p);
      productsByCategory.set(key, list);
    });

    const toShelfProduct = (p: NonNullable<typeof products>[number]) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      image_url: p.image_url,
      username: profile.username,
      avatar_url: profile.avatar_url,
      comment_count: commentCountByProduct.get(p.id) ?? 0,
      account_type: profile.account_type,
    });

    return (
      <main className="min-h-screen bg-canvas pt-20 pb-12 md:pt-24">
        <BrandProfileHeader
          userId={profile.id}
          username={profile.username}
          avatar_url={profile.avatar_url}
          banner_url={profile.banner_url}
          bio={profile.bio}
          productCount={products?.length ?? 0}
          followerCount={followerCount ?? 0}
          joinedLabel={joinedLabel}
          badgeKeys={badgeKeys}
          wardrobeValue={wardrobeValue}
          showWardrobeValue={profile.show_wardrobe_value ?? true}
        />

        <div className="mx-auto max-w-6xl px-4 md:px-10">
          {CATEGORIES.map((c) => (
            <ProductShelf
              key={c.value}
              title={c.label}
              products={(productsByCategory.get(c.value) ?? []).map(toShelfProduct)}
            />
          ))}

          <OutfitShelf
            outfits={(outfits ?? []).map((o) => ({
              id: o.id,
              title: o.title,
              image_url: o.image_url,
            }))}
          />

          <PostShelf posts={postsForGrid} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas px-4 pb-12 pt-20 md:px-6 md:pt-24">
      <div className="mx-auto grid max-w-6xl gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="section-label">Moda Kimliği</p>
              <AdminPanelLink profileId={profile.id} isAdmin={!!profile.is_admin} />
            </div>
            <StyleTags profileId={profile.id} initialTags={profile.style_tags ?? []} />
          </div>

          <UserProfileCard
            userId={profile.id}
            username={profile.username}
            avatar_url={profile.avatar_url}
            bio={profile.bio}
            account_type={profile.account_type}
            badgeKeys={badgeKeys}
            followerCount={followerCount ?? 0}
            followingCount={followingCount ?? 0}
            sizeTop={profile.size_top ?? null}
            sizeBottom={profile.size_bottom ?? null}
            sizeShoe={profile.size_shoe ?? null}
            styleTags={profile.style_tags ?? []}
            showSizes={profile.show_sizes ?? true}
            wardrobeValue={wardrobeValue}
            showWardrobeValue={profile.show_wardrobe_value ?? true}
            outfits={
              outfits?.map((outfit) => ({
                id: outfit.id,
                title: outfit.title,
                image_url: outfit.image_url,
              })) ?? []
            }
          />

          <ProfileReviews userId={profile.id} />

          <section
            id="outfits"
            className="scroll-mt-20 rounded-2xl border border-white/6 bg-white/4 p-5 md:p-8"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="section-label">Tarz Defteri</p>
                <h2 className="mt-3">Paylaşımlar</h2>
              </div>
              <div className="flex items-center gap-2">
                <FollowButton targetUserId={profile.id} />
                <ProfileMenu targetUserId={profile.id} />
              </div>
            </div>

            <ProfileTabs
              profileId={profile.id}
              products={productsForGrid}
              outfits={wardrobeOutfits}
              posts={postsForGrid}
            />
          </section>
        </div>

        <EditorialHub />
      </div>
    </main>
  );
}
