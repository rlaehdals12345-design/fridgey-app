import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_ICON_EMOJI = "🍽️";

export type ManagementType = "fresh" | "storage";
export const DEFAULT_MANAGEMENT_TYPE: ManagementType = "fresh";

type ReferenceEntry = {
  icon: string;
  managementType: ManagementType;
  category: string;
};

export type IngredientReferenceLookup = {
  byName: Map<string, ReferenceEntry>;
  iconByCategory: Map<string, string>;
};

export async function fetchIngredientReferenceLookup(
  supabase: SupabaseClient,
): Promise<IngredientReferenceLookup> {
  const [referenceResult, categoryResult] = await Promise.all([
    supabase
      .from("expiry_reference")
      .select("ingredient_name, icon_emoji, management_type, category"),
    supabase.from("category_icons").select("category, icon_emoji"),
  ]);

  const byName = new Map(
    (referenceResult.data ?? []).map((row) => [
      row.ingredient_name as string,
      {
        icon: (row.icon_emoji as string | null) ?? DEFAULT_ICON_EMOJI,
        managementType: (row.management_type as ManagementType | null) ?? DEFAULT_MANAGEMENT_TYPE,
        category: row.category as string,
      },
    ]),
  );
  const iconByCategory = new Map(
    (categoryResult.data ?? []).map((row) => [row.category as string, row.icon_emoji as string]),
  );

  return { byName, iconByCategory };
}

export function resolveIngredientIcon(
  lookup: IngredientReferenceLookup,
  name: string,
  category?: string | null,
): string {
  return (
    lookup.byName.get(name)?.icon ??
    (category ? lookup.iconByCategory.get(category) : undefined) ??
    DEFAULT_ICON_EMOJI
  );
}

export function resolveManagementType(
  lookup: IngredientReferenceLookup,
  name: string,
): ManagementType {
  return lookup.byName.get(name)?.managementType ?? DEFAULT_MANAGEMENT_TYPE;
}

// 보관 Tip 프롬프트용: expiry_reference에 매칭된 카테고리가 있으면 우선 사용
export function resolveReferenceCategory(
  lookup: IngredientReferenceLookup,
  name: string,
): string | undefined {
  return lookup.byName.get(name)?.category;
}
