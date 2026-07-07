-- ============================================================
-- ingredients: 수량(quantity) 개념 제거 — 있음/없음만 관리
-- ============================================================

alter table ingredients drop column if exists quantity;
