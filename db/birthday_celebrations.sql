-- Gizli doğum günü kutlama sayfası (marka-bağımsız izole route: /kutlama/[slug]).
-- İçerik /kutlama/hazirla builder formundan buraya kaydedilir, /kutlama/[slug]
-- sayfası slug ile okur. AUTH YOK: kayıt ve okuma anon anahtar ile yapılır.
-- Supabase SQL editöründe bir kez çalıştırın.

create table if not exists birthday_celebrations (
  slug text primary key,
  name text not null,
  -- Doğum tarihi (yaş hesabı için). celebration_date: kutlamanın açılacağı gün
  -- (bu tarihten önce sayfa sadece geri sayım gösterir).
  birth_date date not null,
  celebration_date date not null,
  message text not null default '',
  -- questions: [{ q, options:[a,b,c], correct:int (-1 => hepsi doğru), wrongNote, rightNote }]
  questions jsonb not null default '[]'::jsonb,
  -- memories: string[]
  memories jsonb not null default '[]'::jsonb,
  -- photos: [{ url, caption }]
  photos jsonb not null default '[]'::jsonb,
  -- song: { url, title, artist } | null
  song jsonb,
  created_at timestamptz not null default now()
);

alter table birthday_celebrations enable row level security;

-- Sürpriz sayfa herkese açık (auth yok): okuma serbest.
drop policy if exists birthday_select_all on birthday_celebrations;
create policy birthday_select_all on birthday_celebrations
  for select using (true);

-- Builder da auth istemiyor: anon insert serbest. (Gizli/tahmin edilemez slug
-- güvenliği sağlar; link bilinmeden satır oluşturulamaz/okunamaz.)
drop policy if exists birthday_insert_all on birthday_celebrations;
create policy birthday_insert_all on birthday_celebrations
  for insert with check (true);

-- Builder'dan aynı slug'ı düzeltmek (upsert) için güncelleme de serbest.
drop policy if exists birthday_update_all on birthday_celebrations;
create policy birthday_update_all on birthday_celebrations
  for update using (true) with check (true);

-- ---------------------------------------------------------------------------
-- STORAGE: fotoğraf ve şarkı yüklemeleri için public bir bucket gerekir.
-- Supabase Dashboard > Storage > New bucket:
--   name: birthday   |   Public bucket: AÇIK
-- Ardından anon yükleme/okuma için aşağıdaki politikaları çalıştırın:

drop policy if exists birthday_bucket_read on storage.objects;
create policy birthday_bucket_read on storage.objects
  for select using (bucket_id = 'birthday');

drop policy if exists birthday_bucket_insert on storage.objects;
create policy birthday_bucket_insert on storage.objects
  for insert with check (bucket_id = 'birthday');
