import type { IngredientStatus } from "@/lib/ingredient-status";

export type DummyIngredient = {
  id: string;
  name: string;
  category: string;
  purchase_date: string;
  expected_expiry_date: string;
  status: IngredientStatus;
};

// TODO: Day 2에서 Supabase에서 실제 재고 데이터를 불러오도록 교체
export const DUMMY_INGREDIENTS: DummyIngredient[] = [
  {
    id: "1",
    name: "계란",
    category: "난류",
    purchase_date: "2026-07-01",
    expected_expiry_date: "2026-07-08",
    status: "expiring_soon",
  },
  {
    id: "2",
    name: "우유",
    category: "유제품",
    purchase_date: "2026-07-06",
    expected_expiry_date: "2026-07-20",
    status: "fresh",
  },
  {
    id: "3",
    name: "상추",
    category: "채소",
    purchase_date: "2026-06-30",
    expected_expiry_date: "2026-07-05",
    status: "expired",
  },
  {
    id: "4",
    name: "된장",
    category: "조미료",
    purchase_date: "2026-06-01",
    expected_expiry_date: "2026-12-01",
    status: "fresh",
  },
  {
    id: "5",
    name: "식용유",
    category: "조미료",
    purchase_date: "2026-05-15",
    expected_expiry_date: "2026-11-01",
    status: "fresh",
  },
];
