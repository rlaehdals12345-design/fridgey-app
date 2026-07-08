-- ============================================================
-- category_icons에 카테고리별 기본 관리유형(management_type) 추가
-- 재료명이 expiry_reference에 없어도(예: 사용자가 직접 수정한 카테고리),
-- 카테고리만으로 냉장고/창고재료를 구분할 수 있게 한다.
-- ============================================================

alter table category_icons
  add column if not exists default_management_type text not null default 'fresh'
    check (default_management_type in ('fresh', 'storage'));

update category_icons set default_management_type = 'storage'
  where category in ('조미료', '곡물류');
