-- "Ne Giysem?" istek kaydı (Faz 3). Aşama 2'de rate limit sayacı olarak,
-- Aşama 6'da dönüşüm analitiği olarak kullanılır. Supabase SQL editöründe
-- bir kez çalıştırın.

create table if not exists outfit_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  occasion text,
  engine text,
  latency_ms integer,
  resulted_in_save boolean not null default false,
  resulted_in_cart boolean not null default false,
  created_at timestamptz not null default now()
);

alter table outfit_requests enable row level security;

drop policy if exists outfit_requests_select_own on outfit_requests;
create policy outfit_requests_select_own on outfit_requests
  for select using (auth.uid() = user_id);

drop policy if exists outfit_requests_insert_own on outfit_requests;
create policy outfit_requests_insert_own on outfit_requests
  for insert with check (auth.uid() = user_id);

drop policy if exists outfit_requests_update_own on outfit_requests;
create policy outfit_requests_update_own on outfit_requests
  for update using (auth.uid() = user_id);

-- Saatlik rate limit sorgusu (user_id + created_at) için.
create index if not exists idx_outfit_requests_user_created
  on outfit_requests (user_id, created_at desc);

-- Engine + gün bazlı Groq kullanım sayacı için.
create index if not exists idx_outfit_requests_engine_created
  on outfit_requests (engine, created_at desc);

-- Admin paneli için bugünkü global Groq isteği sayısı. RLS "select own"
-- olduğundan admin diğer satırları göremez; bu SECURITY DEFINER fonksiyon
-- yalnızca admin'e toplam sayıyı döndürür (satır verisi sızdırmaz).
create or replace function groq_usage_today() returns integer as $$
declare
  is_admin_user boolean;
  cnt integer;
begin
  select is_admin into is_admin_user from profiles where id = auth.uid();
  if not coalesce(is_admin_user, false) then
    return null;
  end if;
  select count(*) into cnt from outfit_requests
    where engine = 'groq' and created_at >= date_trunc('day', now());
  return cnt;
end;
$$ language plpgsql security definer;
