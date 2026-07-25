-- "Ne Giysem?" bağlam servisi (Faz 3 Aşama 1).
-- Open-Meteo / IPinfo kotasını korumak için şehir+gün bazlı 3 saatlik cache.
-- Ayrıca profiles.city: kullanıcı şehri bilinirse IPinfo atlanır.
-- Supabase SQL editöründe bir kez çalıştırın.

create table if not exists weather_cache (
  city text not null,
  forecast_date date not null,
  payload jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (city, forecast_date)
);

alter table weather_cache enable row level security;

drop policy if exists weather_cache_select_all on weather_cache;
create policy weather_cache_select_all on weather_cache
  for select using (true);

drop policy if exists weather_cache_insert_auth on weather_cache;
create policy weather_cache_insert_auth on weather_cache
  for insert with check (auth.uid() is not null);

drop policy if exists weather_cache_update_auth on weather_cache;
create policy weather_cache_update_auth on weather_cache
  for update using (auth.uid() is not null);

-- Kullanıcının tercih ettiği şehir (manuel seçim UI'dan yazılır).
alter table profiles add column if not exists city text default null;
