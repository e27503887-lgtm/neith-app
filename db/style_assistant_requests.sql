-- Stil Asistanı istek kaydı — oran limiti sayacı.
-- Supabase SQL editöründe bir kez çalıştırın.
--
-- NEDEN AYRI TABLO: `outfit_requests` aynı deseni taşıyor ve yeniden
-- kullanmak cazipti, ama /api/outfit'teki limitleyici o tablodaki
-- kullanıcıya ait TÜM satırları sayıyor. Asistan oraya yazsaydı, "Ne
-- Giysem?" özelliğinin saatlik hakkını sessizce tüketirdi — kimsenin
-- istemediği bir gerileme. Ayrı tablo, iki özelliğe bağımsız bütçe verir.

create table if not exists style_assistant_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  prompt_chars integer,
  provider text,
  created_at timestamptz not null default now()
);

alter table style_assistant_requests enable row level security;

-- Kullanıcı yalnızca kendi satırlarını görebilir/ekleyebilir. Limit sayımı
-- da bu politika altında çalışır, dolayısıyla bir kullanıcı başkasının
-- kotasını okuyamaz veya tüketemez.
drop policy if exists style_assistant_requests_select_own on style_assistant_requests;
create policy style_assistant_requests_select_own on style_assistant_requests
  for select using (auth.uid() = user_id);

drop policy if exists style_assistant_requests_insert_own on style_assistant_requests;
create policy style_assistant_requests_insert_own on style_assistant_requests
  for insert with check (auth.uid() = user_id);

-- Saatlik limit sorgusu (user_id + created_at) için.
create index if not exists idx_style_assistant_requests_user_created
  on style_assistant_requests (user_id, created_at desc);
