import PageHeader from "@/components/PageHeader";
import AddIngredientFab from "@/components/AddIngredientFab";
import HomeIngredientTabs, {
  type HomeCardIngredient,
} from "@/components/HomeIngredientTabs";
import { createClient } from "@/lib/supabase/server";
import {
  fetchIngredientReferenceLookup,
  resolveEffectiveManagementType,
  resolveIngredientIcon,
  resolveReferenceCategory,
} from "@/lib/ingredient-icon";
import { computeIngredientStatus, STATUS_SORT_PRIORITY } from "@/lib/ingredient-status";
import { getDateDiffDays } from "@/lib/date";

function sortByStatusThenExpiry(items: HomeCardIngredient[]): HomeCardIngredient[] {
  return [...items].sort((a, b) => {
    const statusDiff = STATUS_SORT_PRIORITY[a.status] - STATUS_SORT_PRIORITY[b.status];
    if (statusDiff !== 0) return statusDiff;
    return a.expected_expiry_date.localeCompare(b.expected_expiry_date);
  });
}

function sortByPurchaseDate(items: HomeCardIngredient[]): HomeCardIngredient[] {
  return [...items].sort((a, b) => a.purchase_date.localeCompare(b.purchase_date));
}

export default async function HomePage() {
  const supabase = await createClient();

  const [lookup, ingredientsResult] = await Promise.all([
    fetchIngredientReferenceLookup(supabase),
    supabase
      .from("ingredients")
      .select(
        "id, name, category, purchase_date, expected_expiry_date, created_at, management_type_override",
      )
      .order("created_at", { ascending: false }),
  ]);

  const rows = ingredientsResult.data ?? [];

  const withMeta: (HomeCardIngredient & { managementType: "fresh" | "storage" })[] = rows.map(
    (row) => ({
      id: row.id,
      name: row.name,
      category: row.category ?? "기타",
      purchase_date: row.purchase_date,
      expected_expiry_date: row.expected_expiry_date,
      created_at: row.created_at,
      status: computeIngredientStatus(row.expected_expiry_date),
      icon: resolveIngredientIcon(lookup, row.name, row.category),
      // 사용자가 수동으로 신선재료/창고재료를 지정했으면 그 값을 최우선으로 따른다.
      managementType: resolveEffectiveManagementType(
        lookup,
        row.name,
        row.category,
        row.management_type_override as "fresh" | "storage" | null,
        getDateDiffDays(row.purchase_date, row.expected_expiry_date),
      ),
      tipCategory: resolveReferenceCategory(lookup, row.name),
    }),
  );

  const freshItems = sortByStatusThenExpiry(
    withMeta.filter((item) => item.managementType === "fresh"),
  );
  const storageItems = sortByPurchaseDate(
    withMeta.filter((item) => item.managementType === "storage"),
  );

  return (
    <div className="flex flex-col">
      <PageHeader title="마이 프릿지" />
      <HomeIngredientTabs freshItems={freshItems} storageItems={storageItems} />
      <AddIngredientFab />
    </div>
  );
}
