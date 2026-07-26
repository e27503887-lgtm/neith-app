import { z } from "zod";

/**
 * Stil asistanının ÜRETEBİLECEĞİ TEK yapı.
 *
 * Şema hem sunucuda (`streamObject`) hem istemcide (`useObject`) kullanılır;
 * tek kaynak olduğu için ikisinin birbirinden ayrışması mümkün değil.
 *
 * Halüsinasyona karşı iki katmanlı savunma var:
 *   1. Burada — model yapının dışına çıkamaz (alan adları, tipler, uzunluklar).
 *   2. Çözümleme anında — şema, modelin var olmayan bir ürün kimliği
 *      uydurmasını ENGELLEYEMEZ, yalnızca biçimini garanti eder. Gerçek
 *      savunma `fetchProductsByIds`: uydurulmuş bir id veritabanından hiçbir
 *      satır döndürmez, dolayısıyla kullanıcıya asla ürün olarak görünmez.
 *      Akış sürerken filtreleme yapılamadığı için doğrulama bilinçli olarak
 *      route'ta değil, ürün çözümlemesinde duruyor.
 */

export const outfitSchema = z.object({
  title: z
    .string()
    .max(50)
    .describe("Kombinin kısa adı. Örn: 'Katmanlı Ofis Günü'. En fazla 50 karakter."),
  description: z
    .string()
    .max(150)
    .describe(
      "Kombinin ne zaman/nerede giyileceğini anlatan tek cümle. En fazla 150 karakter."
    ),
  productIds: z
    .array(z.string())
    .min(2)
    .max(4)
    .describe(
      "SADECE sana verilen katalogdaki ürün id'leri. Katalogda olmayan bir id ASLA üretme."
    ),
  aiReasoning: z
    .string()
    .max(300)
    .describe(
      "Bu parçaların neden birlikte çalıştığı: renk uyumu, siluet dengesi, kumaş kontrastı."
    ),
});

export const outfitResponseSchema = z.object({
  outfits: z
    .array(outfitSchema)
    .min(1)
    .max(3)
    .describe("Kullanıcının isteğine karşılık gelen 1-3 kombin önerisi."),
});

export type Outfit = z.infer<typeof outfitSchema>;
export type OutfitResponse = z.infer<typeof outfitResponseSchema>;
