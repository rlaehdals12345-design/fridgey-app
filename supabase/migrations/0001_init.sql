-- ============================================================
-- fridge-service-spec.md 6. 데이터 모델 기준 초기 스키마
-- ingredients / expiry_reference / receipt_uploads
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------
-- ingredients: 사용자가 보유한 식재료
-- ---------------------------------------------------------
create table if not exists ingredients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  name text not null,
  category text,
  quantity text,
  purchase_date date,
  expected_expiry_date date,
  status text not null default 'fresh'
    check (status in ('fresh', 'expiring_soon', 'expired', 'consumed')),
  source text not null default 'manual'
    check (source in ('receipt', 'manual')),
  created_at timestamp with time zone default now()
);

create index if not exists ingredients_user_id_idx on ingredients (user_id);
create index if not exists ingredients_status_idx on ingredients (status);

alter table ingredients enable row level security;

create policy "Users manage their own ingredients"
  on ingredients
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------
-- expiry_reference: 유통기한 규칙 테이블 (정적 참조 데이터)
-- ---------------------------------------------------------
create table if not exists expiry_reference (
  id uuid primary key default gen_random_uuid(),
  ingredient_name text not null unique,
  default_shelf_life_days int not null,
  category text not null,
  created_at timestamp with time zone default now()
);

alter table expiry_reference enable row level security;

create policy "Anyone can read expiry reference data"
  on expiry_reference
  for select
  using (true);

-- ---------------------------------------------------------
-- receipt_uploads: 영수증 업로드 로그/디버깅용
-- ---------------------------------------------------------
create table if not exists receipt_uploads (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  raw_ai_response jsonb,
  created_at timestamp with time zone default now()
);

alter table receipt_uploads enable row level security;

create policy "Anyone can insert receipt uploads"
  on receipt_uploads
  for insert
  with check (true);

create policy "Anyone can read receipt uploads"
  on receipt_uploads
  for select
  using (true);
