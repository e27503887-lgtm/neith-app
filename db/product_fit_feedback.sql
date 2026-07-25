-- Review Fit Sentezi (Faz 4, Aşama 4). Ürün YORUMLARINDAN (comments tablosu)
-- toplu (batch) olarak çıkarılan kalıp/kumaş sinyali. GERÇEK ZAMANLI DEĞİL —
-- günlük cron (/api/cron/fit-synthesis) yazar. Supabase'de bir kez çalıştırın.
--
-- Örnek:
-- {"size_signal":"buyuk","size_ratio":0.6,"fabric_notes":["ince"],
--  "sample_count":12,"synced_at":"2026-07-25T03:00:00Z"}
alter table products add column if not exists fit_feedback jsonb default null;

-- Cron'un "yeni yorum var mı" taraması comments.product_id + created_at üzerinden
-- gider; bu indeks zaten mevcut değilse faydalı olur.
create index if not exists idx_comments_product_created
  on comments (product_id, created_at desc);
