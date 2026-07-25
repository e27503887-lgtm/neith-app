-- Beden önerisi log tablosu (Faz 4, Aşama 3). Model iyileştirme ölçümü için:
-- hangi kullanıcıya hangi ürün için ne önerdik, ne güvenle, takip edildi mi.
-- Kişiye özel — yalnızca satır sahibi erişir (RLS). Supabase'de bir kez çalıştırın.

create table if not exists size_recommendations (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null,
  recommended_size text,
  confidence text check (confidence in ('yuksek','orta','dusuk')),
  followed boolean default null,   -- satın alımda güncellenir
  created_at timestamptz not null default now()
);

alter table size_recommendations enable row level security;

drop policy if exists size_rec_select_own on size_recommendations;
create policy size_rec_select_own on size_recommendations
  for select using (auth.uid() = user_id);

drop policy if exists size_rec_insert_own on size_recommendations;
create policy size_rec_insert_own on size_recommendations
  for insert with check (auth.uid() = user_id);

drop policy if exists size_rec_update_own on size_recommendations;
create policy size_rec_update_own on size_recommendations
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Aynı kullanıcı+ürün için en güncel öneriyi bulmak / followed güncellemek için.
create index if not exists idx_size_rec_user_product
  on size_recommendations (user_id, product_id, created_at desc);
