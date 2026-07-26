import { fetchProductsByIds } from "@/app/style-assistant/products";

export const dynamic = "force-dynamic";

/**
 * Modelin ürettiği id'leri gerçek ürünlere çevirir.
 *
 * Bu iş istemcide de yapılabilirdi, ama o zaman "stokta olmayan asla
 * gösterilmez" kuralı iki yerde yaşardı ve zamanla ayrışırdı. Kural tek bir
 * yerde (products.ts) durur, istemci yalnızca sonucu tüketir.
 */
export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.get("ids");
  if (!ids) return Response.json({ products: [] });

  try {
    const products = await fetchProductsByIds(ids.split(",").slice(0, 24));
    return Response.json({ products });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Ürünler okunamadı." },
      { status: 502 }
    );
  }
}
