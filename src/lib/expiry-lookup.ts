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
