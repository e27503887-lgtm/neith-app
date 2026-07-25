-- "Beden Ustası" rozeti (Faz 4, Aşama 5) client tarafından verilir (pasaport
-- sihirbazı tamamlanınca). badges tablosunda kullanıcının KENDİ rozetini
-- ekleyebilmesi için own-insert politikası. Zaten varsa bu no-op'tur.
-- Supabase SQL editöründe bir kez çalıştırın.

alter table public.badges enable row level security;

drop policy if exists badges_select_all on public.badges;
create policy badges_select_all on public.badges
  for select using (true);

drop policy if exists badges_insert_own on public.badges;
create policy badges_insert_own on public.badges
  for insert with check (auth.uid() = user_id);

-- Not: badges tablosunda (user_id, badge_key) için UNIQUE kısıt bekleniyor
-- (upsert onConflict bunu kullanır). Yoksa ekleyin:
--   alter table public.badges add constraint badges_user_key_unique
--     unique (user_id, badge_key);
