import type { SupabaseClient } from "@supabase/supabase-js";

export type ExpiryReferenceMatch = {
  category: string;
  defaultShelfLifeDays: number;
};

// fridge-service-spec.md 7-2: 유통기한 매칭 — 규칙 테이블 우선 조회
export async function lookupExpiryReference(
  supabase: SupabaseClient,
  name: string,
): Promise<ExpiryReferenceMatch | null> {
  const { data } = await supabase
    .from("expiry_reference")
    .select("category, default_shelf_life_days")
    .eq("ingredient_name", name)
    .maybeSingle();

  if (!data) return null;

  return {
    category: data.category,
    defaultShelfLifeDays: data.default_shelf_life_days,
  };
}

export async function lookupExpiryReferenceMany(
  supabase: SupabaseClient,
  names: string[],
): Promise<Map<string, ExpiryReferenceMatch>> {
  if (names.length === 0) return new Map();

  const { data } = await supabase
    .from("expiry_reference")
    .select("ingredient_name, category, default_shelf_life_days")
    .in("ingredient_name", names);

  return new Map(
    (data ?? []).map((row) => [
      row.ingredient_name as string,
      { category: row.category as string, defaultShelfLifeDays: row.default_shelf_life_days as number },
    ]),
  );
}

// 재료명 매칭에 실패했을 때의 2차 폴백: 같은 카테고리의 평균 보관일수.
// (카테고리도 매칭되지 않으면 호출부에서 AI 추정으로 넘어간다)
export async function lookupCategoryAverageShelfLife(
  supabase: SupabaseClient,
  categories: string[],
): Promise<Map<string, number>> {
  if (categories.length === 0) return new Map();

  const { data } = await supabase
    .from("expiry_reference")
    .select("category, default_shelf_life_days")
    .in("category", categories);

  const totals = new Map<string, { sum: number; count: number }>();
  for (const row of data ?? []) {
    const category = row.category as string;
    const entry = totals.get(category) ?? { sum: 0, count: 0 };
    entry.sum += row.default_shelf_life_days as number;
    entry.count += 1;
    totals.set(category, entry);
  }

  return new Map(
    Array.from(totals.entries()).map(([category, { sum, count }]) => [
      category,
      Math.round(sum / count),
    ]),
  );
}
