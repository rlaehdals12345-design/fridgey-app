import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_ICON_EMOJI = "🍽️";

export type ManagementType = "fresh" | "storage";
export const DEFAULT_MANAGEMENT_TYPE: ManagementType = "fresh";

// expiry_reference_seed.sql의 관리 기준과 동일: 보관일수 60일 초과면 창고재료로 간주.
const STORAGE_SHELF_LIFE_THRESHOLD_DAYS = 60;

// "기타"는 실제 카테고리 정보가 없다는 뜻이라, 이 카테고리의 기본값(fresh)은
// 신뢰할 수 있는 신호가 아니다. 이럴 땐 보관일수 기준 폴백을 우선한다.
const UNCLASSIFIED_CATEGORY = "기타";

type ReferenceEntry = {
  icon: string;
  managementType: ManagementType;
  category: string;
};

type CategoryEntry = {
  icon: string;
  managementType: ManagementType;
};

export type IngredientReferenceLookup = {
  byName: Map<string, ReferenceEntry>;
  byCategory: Map<string, CategoryEntry>;
};

export async function fetchIngredientReferenceLookup(
  supabase: SupabaseClient,
): Promise<IngredientReferenceLookup> {
  const [referenceResult, categoryResult] = await Promise.all([
    supabase
      .from("expiry_reference")
      .select("ingredient_name, icon_emoji, management_type, category"),
    supabase.from("category_icons").select("category, icon_emoji, default_management_type"),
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
  const byCategory = new Map(
    (categoryResult.data ?? []).map((row) => [
      row.category as string,
      {
        icon: row.icon_emoji as string,
        managementType:
          (row.default_management_type as ManagementType | null) ?? DEFAULT_MANAGEMENT_TYPE,
      },
    ]),
  );

  return { byName, byCategory };
}

// 이름은 참조 데이터와 매칭되지만, 재료의 현재 카테고리가 참조 데이터의
// 카테고리와 다르면(=사용자가 카테고리를 수동으로 바꿈) 이름 매칭을 무시하고
// 사용자가 지정한 카테고리를 우선한다.
function isNameMatchOverriddenByCategory(
  nameMatch: ReferenceEntry | undefined,
  category?: string | null,
): boolean {
  return !!nameMatch && !!category && category !== nameMatch.category;
}

export function resolveIngredientIcon(
  lookup: IngredientReferenceLookup,
  name: string,
  category?: string | null,
): string {
  const nameMatch = lookup.byName.get(name);

  if (nameMatch && !isNameMatchOverriddenByCategory(nameMatch, category)) {
    return nameMatch.icon;
  }

  return (
    (category ? lookup.byCategory.get(category)?.icon : undefined) ??
    nameMatch?.icon ??
    DEFAULT_ICON_EMOJI
  );
}

// 재료명이 expiry_reference에 매칭되고 카테고리도 그대로면 그 값을 우선 쓰고,
// 사용자가 카테고리를 다르게 바꿨거나 이름 매칭이 없으면 카테고리 기준값을 따른다.
// 카테고리도 "기타"라 신뢰할 수 없으면, (있는 경우) 실제 보관일수를 60일 기준으로
// 판단한다 — AI가 추정한 보관기간이 길게 나온 재료가 무조건 신선재료로 빠지는 것을 방지.
export function resolveManagementType(
  lookup: IngredientReferenceLookup,
  name: string,
  category?: string | null,
  estimatedShelfLifeDays?: number,
): ManagementType {
  const nameMatch = lookup.byName.get(name);

  if (nameMatch && !isNameMatchOverriddenByCategory(nameMatch, category)) {
    return nameMatch.managementType;
  }

  const hasReliableCategory = !!category && category !== UNCLASSIFIED_CATEGORY;
  const categoryManagementType = hasReliableCategory
    ? lookup.byCategory.get(category)?.managementType
    : undefined;
  if (categoryManagementType) return categoryManagementType;

  if (nameMatch) return nameMatch.managementType;

  if (estimatedShelfLifeDays !== undefined) {
    return estimatedShelfLifeDays > STORAGE_SHELF_LIFE_THRESHOLD_DAYS ? "storage" : "fresh";
  }

  return DEFAULT_MANAGEMENT_TYPE;
}

// 보관 Tip 프롬프트용: expiry_reference에 매칭된 카테고리가 있으면 우선 사용
export function resolveReferenceCategory(
  lookup: IngredientReferenceLookup,
  name: string,
): string | undefined {
  return lookup.byName.get(name)?.category;
}

// 실제로 신선재료/창고재료 탭을 가르는 최종 값.
// 사용자가 수동으로 지정한 management_type_override가 있으면 그 값을 최우선으로 쓰고,
// 없으면 resolveManagementType의 기본 판단 로직을 따른다.
// 홈 화면 탭 분류와 상세 화면의 이동 토글이 이 함수 하나를 공유한다.
export function resolveEffectiveManagementType(
  lookup: IngredientReferenceLookup,
  name: string,
  category: string | null | undefined,
  managementTypeOverride: ManagementType | null | undefined,
  estimatedShelfLifeDays?: number,
): ManagementType {
  return (
    managementTypeOverride ?? resolveManagementType(lookup, name, category, estimatedShelfLifeDays)
  );
}
