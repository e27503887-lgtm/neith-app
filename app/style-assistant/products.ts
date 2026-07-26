import { createClient } from "@supabase/supabase-js";

/**
 * Stil asistanının katalog erişimi.
 *
 * ŞEMA NOTU: Spec `name`, `in_stock` ve `available_sizes` kolonlarından söz
 * ediyordu; gerçek `products` tablosunda bunlar yok. Karşılıkları:
 *   name         -> title
 *   in_stock     -> is_sold'un TERSİ (satılmamış = stokta)
 *   available_sizes -> tabloda yok; alan opsiyonel bırakıldı
 * `embedding` kolonu da yok, bu yüzden vektör araması yerine kategori/stil
 * filtresi kullanılıyor (aşağıya bakınız).
 */

export type AssistantProduct = {
  id: string;
  title: string;
  price: number;
  category: string | null;
  image_url: string;
  style_tag: string | null;
  color_group: string | null;
  fit: string | null;
  fabric: string | null;
  username: string | null;
  seller_type: string | null;
};

const SELECT =
  "id, title, price, category, image_url, style_tag, color_group, fit, fabric, username, seller_type";

/**
 * `products.id` bu veritabanında SAYI (spec uuid varsayıyordu). Model ise
 * şema gereği string üretiyor. Normalize etmezsek `"1" !== 1` yüzünden hiçbir
 * ürün eşleşmez ve kartlar sonsuza kadar iskelet kalırdı — sessiz bir hata.
 * Sınır burada çizilir: bu modülden çıkan her id string'dir.
 */
function normalize(rows: unknown[]): AssistantProduct[] {
  return (rows as (Omit<AssistantProduct, "id"> & { id: string | number })[]).map(
    (row) => ({ ...row, id: String(row.id) })
  );
}

/**
 * Stok filtresi TEK BİR YERDE tanımlıdır ve her sorguya uygulanır.
 * `is_sold` eski satırlarda NULL olabildiği için "null ya da false" kontrolü
 * şart — sadece `.eq("is_sold", false)` demek, satılmamış eski ürünlerin
 * tamamını katalogdan düşürürdü.
 */
function inStock<T extends { or: (f: string) => T }>(query: T): T {
  return query.or("is_sold.is.null,is_sold.eq.false");
}

function client() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

/**
 * Modele sunulacak aday katalog.
 *
 * `embedding` kolonu olmadığı için semantik arama yapılamıyor; bunun yerine
 * kategori çeşitliliği olan sınırlı bir küme veriliyor. Model yalnızca bu
 * kümeden seçim yapabilir, dolayısıyla katalog dışı bir ürün öneremez.
 */
export async function fetchCandidateProducts(limit = 60): Promise<AssistantProduct[]> {
  const { data, error } = await inStock(
    client().from("products").select(SELECT)
  )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Katalog okunamadı: ${error.message}`);
  return normalize(data ?? []);
}

/**
 * Modelin ürettiği id'leri gerçek ürünlere çevirir.
 *
 * Stok filtresi burada TEKRAR uygulanır. Aday listesi alındıktan sonra bir
 * ürün satılmış olabilir (yayın ile istek arasında saniyeler geçiyor); bu
 * ikinci kontrol olmadan tükenmiş bir ürün kullanıcıya gösterilebilirdi.
 */
export async function fetchProductsByIds(ids: string[]): Promise<AssistantProduct[]> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (unique.length === 0) return [];

  const { data, error } = await inStock(
    client().from("products").select(SELECT)
  ).in("id", unique);

  if (error) throw new Error(`Ürünler okunamadı: ${error.message}`);
  return normalize(data ?? []);
}
