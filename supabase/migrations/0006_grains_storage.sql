-- ============================================================
-- 곡물류(쌀 등) 및 기타 유통기한 관리가 필요 없는 저장식품을
-- management_type = 'storage'로 분류
-- ============================================================

insert into category_icons (category, icon_emoji) values
  ('곡물류', '🌾')
on conflict (category) do update
  set icon_emoji = excluded.icon_emoji;

insert into expiry_reference (ingredient_name, default_shelf_life_days, category, icon_emoji, management_type) values
-- 곡물류 (전부 저장식품)
('쌀', 180, '곡물류', '🌾', 'storage'),
('현미', 180, '곡물류', '🌾', 'storage'),
('찹쌀', 180, '곡물류', '🍚', 'storage'),
('보리', 180, '곡물류', '🌾', 'storage'),
('잡곡', 180, '곡물류', '🌾', 'storage'),
('밀가루', 180, '곡물류', '🌾', 'storage'),
('국수', 180, '곡물류', '🍜', 'storage'),
('스파게티면', 365, '곡물류', '🍝', 'storage'),

-- 그 외 유통기한 관리가 필요 없는 저장식품
('통조림', 365, '가공식품', '🥫', 'storage'),
('김', 180, '수산물', '🌿', 'storage'),
('미역(건조)', 180, '수산물', '🌿', 'storage'),
('견과류', 90, '가공식품', '🥜', 'storage')

on conflict (ingredient_name) do update
  set default_shelf_life_days = excluded.default_shelf_life_days,
      category = excluded.category,
      icon_emoji = excluded.icon_emoji,
      management_type = excluded.management_type;
