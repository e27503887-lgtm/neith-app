-- Beden Pasaportu (Faz 4). HASSAS veri: yalnızca satır sahibi erişir.
-- Kullanıcının vücut verisi + "referans giysi" mantığı, ürün sayfasında
-- kişiye özel beden önerisi üretmek için okunur. Bu veriler HİÇBİR public API
-- response'una, başka kullanıcıya veya satıcıya SIZMAZ (RLS aşağıda).
-- Supabase SQL editöründe bir kez çalıştırın.

create table if not exists body_passports (
  user_id uuid primary key references auth.users(id) on delete cascade,
  height_cm smallint check (height_cm between 120 and 230),
  weight_kg smallint check (weight_kg between 30 and 250),
  body_type text check (body_type in ('kum_saati','armut','elma','dikdortgen','ters_ucgen')),
  fit_preference text check (fit_preference in ('dar_severim','tam_beden','bol_severim')) default 'tam_beden',
  usual_sizes jsonb default null,        -- {"ust":"M","alt":"38","ayakkabi":"39"}
  -- [{"brand":"Zara","category":"tisort","size":"M","verdict":"tam_oldu"}]
  -- verdict ∈ {dar_geldi, tam_oldu, bol_geldi}; maks 5 kayıt — uygulama denetler.
  reference_garments jsonb default null,
  updated_at timestamptz default now()
);

alter table body_passports enable row level security;

-- Yalnızca satır sahibi: okuma/yazma/güncelleme/silme. Admin dahil kimseye açık DEĞİL.
drop policy if exists body_passports_select_own on body_passports;
create policy body_passports_select_own on body_passports
  for select using (auth.uid() = user_id);

drop policy if exists body_passports_insert_own on body_passports;
create policy body_passports_insert_own on body_passports
  for insert with check (auth.uid() = user_id);

drop policy if exists body_passports_update_own on body_passports;
create policy body_passports_update_own on body_passports
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- "Verilerimi sil" — hard delete; gizlilik ilkesi gereği satır sahibi silebilir.
drop policy if exists body_passports_delete_own on body_passports;
create policy body_passports_delete_own on body_passports
  for delete using (auth.uid() = user_id);
