import PageHeader from "@/components/PageHeader";
import AddIngredientFab from "@/components/AddIngredientFab";
import HomeIngredientTabs, {
  type HomeCardIngredient,
} from "@/components/HomeIngredientTabs";
import { createClient } from "@/lib/supabase/server";
import {
  fetchIngredientReferenceLookup,
  resolveIngredientIcon,
  resolveManagementType,
  resolveReferenceCategory,
} from "@/lib/ingredient-icon";
import { computeIngredientStatus, STATUS_SORT_PRIORITY } from "@/lib/ingredient-status";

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
      .select("id, name, category, purchase_date, expected_expiry_date, created_at")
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
      managementType: resolveManagementType(lookup, row.name, row.category),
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
      <PageHeader title="🧊 나의 냉장고" />
      <HomeIngredientTabs freshItems={freshItems} storageItems={storageItems} />
      <AddIngredientFab />
    </div>
  );
}
