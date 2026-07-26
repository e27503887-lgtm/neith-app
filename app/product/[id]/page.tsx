import Link from "next/link";
import type { Metadata } from "next";
import { getEraLabel } from "@/lib/eras";
import { getCategoryLabel } from "@/lib/categories";
import { getFabricLabel } from "@/lib/fabric";
import { supabase } from "../../utils/supabase";
import LikeButton from "../../components/LikeButton";
import SaveButton from "../../components/SaveButton";
import StartChatButton from "../../components/StartChatButton";
import CommentSection from "../../components/CommentSection";
import ProductActions from "./ProductActions";
import ProductGallery from "./ProductGallery";
import FabricFitCard from "../../components/product/fabric/FabricFitCard";
import SizeAdvisorCard from "../../components/SizeAdvisorCard";
import ModestBadge from "../../components/product/fabric/ModestBadge";
import { formatModestBreakdown } from "@/lib/modest";
import CompleteTheLook from "../../components/CompleteTheLook";
import SocialProofLine from "../../components/SocialProofLine";
import ReportTrigger from "../../components/ReportTrigger";
import type { EngineProduct } from "@/lib/outfit-engine";
import { formatSustainabilityLine, getSustainabilityEstimate } from "@/lib/sustainability";

type Props = {
  params: Promise<{ id: string }>;
};

const FALLBACK_METADATA: Metadata = {
  title: "İlan — Neith",
  description: "Neith'te ikinci el moda ve stil topluluğu.",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { id } = await params;
    const { data: product } = await supabase
      .from("products")
      .select("title, description, price, image_url, username")
      .eq("id", id)
      .single();

    if (!product) return FALLBACK_METADATA;

    const title = `${product.title} — ${product.username} | Neith`;
    const description = product.description
      ? product.description.slice(0, 150)
      : `₺${product.price} — Neith'te satışta`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images: product.image_url ? [{ url: product.image_url }] : undefined,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: product.image_url ? [product.image_url] : undefined,
      },
    };
  } catch {
    return FALLBACK_METADATA;
  }
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;

  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .single();

  if (!product) {
    return (
      <main className="min-h-screen bg-canvas pt-24 px-6 flex items-center justify-center">
        <p className="text-fg-muted">İlan bulunamadı.</p>
      </main>
    );
  }

  const { data: mediaRows } = await supabase
    .from("product_media")
    .select("media_url, media_type")
    .eq("product_id", id)
    .order("position", { ascending: true });

  const media =
    mediaRows && mediaRows.length > 0
      ? mediaRows
      : [{ media_url: product.image_url, media_type: "image" as const }];

  const isBrand = product.seller_type === "brand";
  // Rozet yalnızca ikinci el (kullanıcı) ilanlarında — sıfır/marka ürünlerde
  // "tasarruf" iddiası yanıltıcı olurdu.
  const sustainability = isBrand ? null : getSustainabilityEstimate(product.category);

  return (
    <main className="min-h-screen bg-canvas px-4 pb-12 pt-20 md:px-6 md:pt-24">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        {product.is_sold && (
          <p className="rounded-2xl border border-white/6 bg-white/4 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-fg-muted">
            Satıldı — bu parça yeni sahibini buldu
          </p>
        )}

        <div className="flex flex-col gap-8 rounded-2xl border border-white/6 bg-white/4 p-5 md:flex-row md:p-10">
          <ProductGallery media={media} title={product.title} />

          <div className="flex flex-1 flex-col gap-4">
            <div>
              <h1 className="text-h2">{product.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {/* Fiyat veridir — aksan rengi yalnızca dönüşüm hedeflerine ait. */}
                <p data-numeric className="text-2xl font-semibold tracking-[-0.03em] text-fg">
                  {product.price.toLocaleString("tr-TR")} ₺
                </p>
                {isBrand && (
                  <span className="rounded-lg border border-white/8 bg-white/4 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
                    Sabit Fiyat
                  </span>
                )}
              </div>
              {sustainability && (
                <p className="mt-3 text-xs leading-5 text-fg-muted">
                  <span className="mr-1.5 text-success" aria-hidden>
                    ♻
                  </span>
                  {formatSustainabilityLine(sustainability)}
                </p>
              )}
              <SocialProofLine productId={product.id} />
              {product.description && (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-fg-body">
                  {product.description}
                </p>
              )}
              {(product.era || product.category || product.fabric) && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {product.era && (
                    <Link
                      href={`/era/${product.era}`}
                      className="inline-flex min-h-8 items-center rounded-lg border border-white/8 bg-white/4 px-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted transition-colors duration-150 ease-in-out hover:border-white/12 hover:text-fg"
                    >
                      {getEraLabel(product.era)}
                    </Link>
                  )}
                  {product.category && (
                    <span className="inline-flex min-h-8 items-center rounded-lg border border-white/8 px-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
                      {getCategoryLabel(product.category)}
                    </span>
                  )}
                  {product.fabric && (
                    <span className="inline-flex min-h-8 items-center rounded-lg border border-white/8 px-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
                      {getFabricLabel(product.fabric)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <ModestBadge
              score={product.modest_score ?? null}
              expandable
              breakdown={formatModestBreakdown({
                opacity_score: product.opacity_score ?? null,
                lining_type: product.lining_type ?? null,
                slit_info: product.slit_info ?? null,
                sleeve_length: product.sleeve_length ?? null,
                length_reference: product.length_reference ?? null,
              })}
            />

            <SizeAdvisorCard
              product={{
                id: product.id,
                category: product.category,
                fit: product.fit ?? null,
                stretch_level: product.stretch_level ?? null,
                fabric_composition: product.fabric_composition ?? null,
                fit_feedback: product.fit_feedback ?? null,
              }}
            />

            <FabricFitCard
              fit={product.fit ?? null}
              stretchLevel={product.stretch_level ?? null}
              opacityScore={product.opacity_score ?? null}
              composition={product.fabric_composition ?? null}
              modelReference={product.model_reference ?? null}
              liningType={product.lining_type ?? null}
              slit={product.slit_info ?? null}
              sleeveLength={product.sleeve_length ?? null}
              garmentLength={product.garment_length ?? null}
            />

            <div className="flex items-center gap-3 border-t border-white/6 pt-4">
              <Link
                href={`/profile/${product.username}`}
                className="inline-flex min-h-11 items-center font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted transition-colors duration-150 hover:text-fg"
              >
                @{product.username}
              </Link>
              <StartChatButton otherUserId={product.user_id} />
              <div className="ml-auto flex items-center gap-3">
                <LikeButton productId={product.id} />
                <SaveButton productId={product.id} />
                <ReportTrigger targetType="product" targetId={product.id} />
              </div>
            </div>

            <ProductActions
              productId={product.id}
              ownerId={product.user_id}
              sellerType={product.seller_type}
              isSold={product.is_sold ?? false}
            />
          </div>
        </div>

        <CompleteTheLook
          anchor={
            {
              id: product.id,
              title: product.title,
              price: product.price,
              category: product.category,
              era: product.era,
              style_tag: product.style_tag ?? null,
              fit: product.fit ?? null,
              fabric: product.fabric ?? null,
              color_group: product.color_group ?? null,
              image_url: product.image_url,
              user_id: product.user_id,
              is_sold: product.is_sold ?? null,
            } satisfies EngineProduct
          }
        />

        <section className="rounded-2xl border border-white/6 bg-white/4 p-5 md:p-10">
          <CommentSection productId={product.id} />
        </section>
      </div>
    </main>
  );
}
