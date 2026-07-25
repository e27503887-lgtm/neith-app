-- Kumaş & Kalıp veri katmanı (Faz 1).
-- Ürün detayındaki Esneklik Çubuğu / Opaklık Skoru / Kompozisyon bileşenleri
-- bu kolonları okur. Supabase SQL editöründe bir kez çalıştırın.
--
-- Not: Kalıp bilgisi mevcut `fit` kolonundan gelir (dar/normal/bol/oversize),
-- ayrı bir fit_type EKLENMEZ. Tekil `fabric` kolonu da korunur (kombin motoru
-- katmanlama için kullanır); buradaki `fabric_weight` satıcının bildirdiği
-- kalınlık hissidir (ince/orta/kalin) ve lib/fabric.ts'teki türetilmiş
-- FabricWeight ölçeğinden bağımsızdır.

-- Kumaş kompozisyonu: [{"material": "pamuk", "percent": 95}, {"material": "elastan", "percent": 5}]
alter table products add column if not exists fabric_composition jsonb default null;

-- Esneme payı: 0-4 (0 = hiç esnemez ... 4 = çok esnek / streç)
alter table products add column if not exists stretch_level smallint default null;
alter table products drop constraint if exists products_stretch_level_check;
alter table products add constraint products_stretch_level_check
  check (stretch_level is null or stretch_level between 0 and 4);

-- Opaklık: 1-5 (1 = çok şeffaf, 5 = tamamen opak)
alter table products add column if not exists opacity_score smallint default null;
alter table products drop constraint if exists products_opacity_score_check;
alter table products add constraint products_opacity_score_check
  check (opacity_score is null or opacity_score between 1 and 5);

-- Kumaş kalınlığı / gramaj hissi
alter table products add column if not exists fabric_weight text default null;
alter table products drop constraint if exists products_fabric_weight_check;
alter table products add constraint products_fabric_weight_check
  check (fabric_weight is null or fabric_weight in ('ince', 'orta', 'kalin'));

-- Model referansı: {"height_cm": 175, "size_worn": "M"}
alter table products add column if not exists model_reference jsonb default null;

-- Ximilar / gelecekteki otomatik etiketleme çıktıları (şimdilik boş)
alter table products add column if not exists auto_tags jsonb default null;

-- RLS doğrulaması: yeni kolonlar için ek politika GEREKMEZ; RLS satır bazlıdır,
-- mevcut products politikaları tüm kolonları kapsar. Aşağıdaki sorgu ile
-- politikaların yerinde olduğunu teyit edin:
--   select policyname, cmd from pg_policies where tablename = 'products';
