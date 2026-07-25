-- Modest / Kapalı Giyim veri katmanı (Faz 2).
-- Astar, yırtmaç, kol boyu, ürün boyu gibi nesnel kesim parametreleri + bunlardan
-- SİSTEM tarafından hesaplanan modest_score. Satıcı modest_score'a dokunmaz;
-- trigger insert/update'te yazar. Supabase SQL editöründe bir kez çalıştırın.

-- ── Kolonlar ────────────────────────────────────────────────────────────────

-- Astar durumu
alter table products add column if not exists lining_type text default null;
alter table products drop constraint if exists products_lining_type_check;
alter table products add constraint products_lining_type_check
  check (lining_type is null or lining_type in ('yok', 'kismi', 'tam_boy'));

-- Yırtmaç: {"exists": true, "position": "arka", "depth_cm": 15}
-- position: 'on' | 'arka' | 'yan' | null
alter table products add column if not exists slit_info jsonb default null;

-- Kol uzunluğu. 'trucek' = üç çeyrek (3/4); UI'da "3/4 kol" gösterilir.
alter table products add column if not exists sleeve_length text default null;
alter table products drop constraint if exists products_sleeve_length_check;
alter table products add constraint products_sleeve_length_check
  check (sleeve_length is null or sleeve_length in
    ('kolsuz', 'kisa', 'trucek', 'uzun', 'uzun_manset'));

-- Ürün boyu (elbise/etek/tunik için)
alter table products add column if not exists garment_length text default null;
alter table products drop constraint if exists products_garment_length_check;
alter table products add constraint products_garment_length_check
  check (garment_length is null or garment_length in
    ('mini', 'diz_ustu', 'diz_alti', 'midi', 'maksi', 'yerde'));

-- Zemin-boy ilişkisi (satıcı beyanı):
-- {"model_height_cm": 175, "touches_ground": false, "hem_position": "bilek"}
alter table products add column if not exists length_reference jsonb default null;

-- Sistem tarafından hesaplanan modest uygunluk (0-5). Trigger yazar.
alter table products add column if not exists modest_score smallint default null;
alter table products drop constraint if exists products_modest_score_check;
alter table products add constraint products_modest_score_check
  check (modest_score is null or modest_score between 0 and 5);

-- ── modest_score trigger fonksiyonu ─────────────────────────────────────────
-- Kategoriye göre uygulanabilir kriterler değişir. Uygulanamaz kriterler
-- otomatik karşılanmış sayılır (aleyhe puan yok); giyim dışı kategoriler NULL.
create or replace function set_modest_score() returns trigger as $$
declare
  cat text := new.category;
  ap_slit   boolean;
  ap_sleeve boolean;
  ap_length boolean;
  s_opacity boolean;
  s_lining  boolean;
  s_slit    boolean;
  s_sleeve  boolean;
  s_length  boolean;
  score smallint := 0;
begin
  -- Giyim dışı kategoriler: modest kriteri anlamsız.
  if cat is null or cat in ('ayakkabi', 'canta', 'aksesuar', 'diger') then
    new.modest_score := null;
    return new;
  end if;

  -- Uygulanabilirlik (opaklık ve astar tüm giyimde geçerli).
  ap_slit   := cat in ('alt_giyim', 'elbise');
  ap_sleeve := cat in ('ust_giyim', 'elbise', 'dis_giyim');
  ap_length := cat in ('alt_giyim', 'elbise', 'dis_giyim');

  -- Karşılanma koşulları.
  s_opacity := new.opacity_score is not null and new.opacity_score >= 4;
  s_lining  := new.lining_type in ('kismi', 'tam_boy');
  s_slit    := new.slit_info is null
               or (new.slit_info ->> 'exists') = 'false'
               or coalesce((new.slit_info ->> 'depth_cm')::numeric, 0) <= 10;
  s_sleeve  := new.sleeve_length in ('uzun', 'uzun_manset');
  s_length  := new.garment_length in ('midi', 'maksi', 'yerde');

  -- Opaklık + astar her zaman uygulanabilir; diğerleri uygulanamazsa +1.
  if s_opacity then score := score + 1; end if;
  if s_lining  then score := score + 1; end if;
  if (not ap_slit)   or s_slit   then score := score + 1; end if;
  if (not ap_sleeve) or s_sleeve then score := score + 1; end if;
  if (not ap_length) or s_length then score := score + 1; end if;

  new.modest_score := score;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_set_modest_score on products;
create trigger trg_set_modest_score
  before insert or update on products
  for each row execute function set_modest_score();

-- Mevcut satırlar için modest_score'u yeniden hesapla (trigger'ı tetikler).
update products set category = category;

-- ── Indexler (Faz 2 Aşama 4 filtre performansı) ─────────────────────────────
create index if not exists idx_products_modest_score on products (modest_score);
create index if not exists idx_products_sleeve_length on products (sleeve_length);
create index if not exists idx_products_garment_length on products (garment_length);
