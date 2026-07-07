-- ============================================================
-- 카드 UI 아이콘: expiry_reference.icon_emoji (재료명 매칭) +
-- category_icons (카테고리 매칭, fallback)
-- ============================================================

-- ---------------------------------------------------------
-- expiry_reference에 재료별 아이콘 컬럼 추가
-- ---------------------------------------------------------
alter table expiry_reference
  add column if not exists icon_emoji text;

update expiry_reference set icon_emoji = case ingredient_name
  -- 채소류
  when '양파' then '🧅'
  when '대파' then '🌱'
  when '마늘' then '🧄'
  when '감자' then '🥔'
  when '당근' then '🥕'
  when '오이' then '🥒'
  when '애호박' then '🥒'
  when '상추' then '🥬'
  when '배추' then '🥬'
  when '무' then '🥕'
  when '브로콜리' then '🥦'
  when '버섯' then '🍄'
  when '콩나물' then '🌱'
  when '시금치' then '🥬'
  when '청양고추' then '🌶️'
  when '토마토' then '🍅'
  when '깻잎' then '🌿'
  when '파프리카' then '🫑'
  when '생강' then '🫚'
  -- 육류/난류
  when '계란' then '🥚'
  when '닭가슴살' then '🍗'
  when '닭다리살' then '🍗'
  when '돼지고기(삼겹살)' then '🥓'
  when '돼지고기(목살)' then '🥩'
  when '소고기' then '🥩'
  when '베이컨' then '🥓'
  when '소시지' then '🌭'
  when '햄' then '🍖'
  -- 수산물
  when '고등어' then '🐟'
  when '오징어' then '🦑'
  when '새우' then '🦐'
  when '멸치(건조)' then '🐟'
  -- 유제품
  when '우유' then '🥛'
  when '치즈(슬라이스)' then '🧀'
  when '버터' then '🧈'
  when '요거트' then '🥣'
  when '생크림' then '🍦'
  -- 가공식품
  when '두부' then '⬜'
  when '김치' then '🫙'
  when '어묵' then '🍥'
  when '만두(냉동)' then '🥟'
  when '즉석밥' then '🍚'
  when '라면' then '🍜'
  when '식빵' then '🍞'
  -- 조미료
  when '된장' then '🫙'
  when '고추장' then '🌶️'
  when '간장' then '🍶'
  when '식용유' then '🛢️'
  when '참기름' then '🛢️'
  when '설탕' then '🍬'
  when '소금' then '🧂'
  -- 과일
  when '사과' then '🍎'
  when '바나나' then '🍌'
  when '딸기' then '🍓'
end;

-- ---------------------------------------------------------
-- category_icons: 재료명 매칭 실패 시 카테고리 기준 fallback 아이콘
-- ---------------------------------------------------------
create table if not exists category_icons (
  category text primary key,
  icon_emoji text not null
);

alter table category_icons enable row level security;

create policy "Anyone can read category icons"
  on category_icons
  for select
  using (true);

insert into category_icons (category, icon_emoji) values
  ('채소', '🥬'),
  ('육류', '🥩'),
  ('난류', '🥚'),
  ('수산물', '🐟'),
  ('유제품', '🥛'),
  ('가공식품', '🍱'),
  ('조미료', '🧂'),
  ('과일', '🍎'),
  ('기타', '🍽️')
on conflict (category) do update
  set icon_emoji = excluded.icon_emoji;
