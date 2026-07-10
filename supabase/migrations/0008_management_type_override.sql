-- ============================================================
-- 재료를 신선재료 ↔ 창고재료로 수동 이동하기 위한 override 컬럼.
-- null이면 expiry_reference/category_icons 기본값을 따르고,
-- 'fresh' 또는 'storage'가 있으면 그 값을 우선 적용한다.
-- ============================================================

alter table ingredients
  add column if not exists management_type_override text
  check (management_type_override in ('fresh', 'storage'));
