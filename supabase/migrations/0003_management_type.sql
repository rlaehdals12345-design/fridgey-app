-- ============================================================
-- expiry_reference: management_type 컬럼 추가 + 신규 재료(양배추/백명란) 반영
-- docs/expiry_reference_seed.sql (v2) 기준
-- ============================================================

alter table expiry_reference
  add column if not exists management_type text not null default 'fresh'
    check (management_type in ('fresh', 'storage'));

insert into category_icons (category, icon_emoji) values
  ('채소', '🥬'),
  ('난류', '🥚'),
  ('육류', '🥩'),
  ('수산물', '🐟'),
  ('유제품', '🧀'),
  ('가공식품', '🍱'),
  ('조미료', '🧂'),
  ('과일', '🍎')
on conflict (category) do update
  set icon_emoji = excluded.icon_emoji;

insert into expiry_reference (ingredient_name, default_shelf_life_days, category, icon_emoji, management_type) values
-- 채소류 (전부 신선재료)
('양파', 30, '채소', '🧅', 'fresh'),
('대파', 14, '채소', '🥬', 'fresh'),
('마늘', 60, '채소', '🧄', 'fresh'),
('감자', 30, '채소', '🥔', 'fresh'),
('당근', 21, '채소', '🥕', 'fresh'),
('오이', 7, '채소', '🥒', 'fresh'),
('애호박', 7, '채소', '🥬', 'fresh'),
('상추', 5, '채소', '🥬', 'fresh'),
('배추', 14, '채소', '🥬', 'fresh'),
('무', 21, '채소', '🥬', 'fresh'),
('브로콜리', 7, '채소', '🥦', 'fresh'),
('버섯', 5, '채소', '🍄', 'fresh'),
('콩나물', 3, '채소', '🌱', 'fresh'),
('시금치', 5, '채소', '🥬', 'fresh'),
('청양고추', 10, '채소', '🌶️', 'fresh'),
('토마토', 7, '채소', '🍅', 'fresh'),
('깻잎', 7, '채소', '🌿', 'fresh'),
('파프리카', 10, '채소', '🫑', 'fresh'),
('생강', 21, '채소', '🫚', 'fresh'),
('양배추', 20, '채소', '🥬', 'fresh'),

-- 육류/난류 (전부 신선재료)
('계란', 21, '난류', '🥚', 'fresh'),
('닭가슴살', 3, '육류', '🍗', 'fresh'),
('닭다리살', 3, '육류', '🍗', 'fresh'),
('돼지고기(삼겹살)', 3, '육류', '🥓', 'fresh'),
('돼지고기(목살)', 3, '육류', '🥩', 'fresh'),
('소고기', 4, '육류', '🥩', 'fresh'),
('베이컨', 14, '육류', '🥓', 'fresh'),
('소시지', 14, '육류', '🌭', 'fresh'),
('햄', 14, '육류', '🍖', 'fresh'),

-- 수산물 (건조 멸치만 저장식품)
('고등어', 2, '수산물', '🐟', 'fresh'),
('오징어', 2, '수산물', '🦑', 'fresh'),
('새우', 2, '수산물', '🍤', 'fresh'),
('멸치(건조)', 90, '수산물', '🐟', 'storage'),
('백명란', 14, '수산물', '🐟', 'fresh'),

-- 유제품 (전부 신선재료, 버터는 60일 경계값)
('우유', 7, '유제품', '🥛', 'fresh'),
('치즈(슬라이스)', 30, '유제품', '🧀', 'fresh'),
('버터', 60, '유제품', '🧈', 'fresh'),
('요거트', 14, '유제품', '🥣', 'fresh'),
('생크림', 7, '유제품', '🥛', 'fresh'),

-- 가공식품 (냉동/상온 저장형은 저장식품으로 분류)
('두부', 5, '가공식품', '🧊', 'fresh'),
('김치', 60, '가공식품', '🥬', 'fresh'),
('어묵', 7, '가공식품', '🍢', 'fresh'),
('만두(냉동)', 90, '가공식품', '🥟', 'storage'),
('즉석밥', 180, '가공식품', '🍚', 'storage'),
('라면', 180, '가공식품', '🍜', 'storage'),
('식빵', 5, '가공식품', '🍞', 'fresh'),

-- 조미료 (전부 저장식품)
('된장', 180, '조미료', '🫙', 'storage'),
('고추장', 180, '조미료', '🫙', 'storage'),
('간장', 365, '조미료', '🫙', 'storage'),
('식용유', 180, '조미료', '🧴', 'storage'),
('참기름', 180, '조미료', '🧴', 'storage'),
('설탕', 365, '조미료', '🧂', 'storage'),
('소금', 730, '조미료', '🧂', 'storage'),

-- 과일 (전부 신선재료)
('사과', 21, '과일', '🍎', 'fresh'),
('바나나', 5, '과일', '🍌', 'fresh'),
('딸기', 3, '과일', '🍓', 'fresh')

on conflict (ingredient_name) do update
  set default_shelf_life_days = excluded.default_shelf_life_days,
      category = excluded.category,
      icon_emoji = excluded.icon_emoji,
      management_type = excluded.management_type;
