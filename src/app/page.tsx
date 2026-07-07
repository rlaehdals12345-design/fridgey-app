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
import { STATUS_SORT_PRIORITY } from "@/lib/ingredient-status";
import { DUMMY_INGREDIENTS } from "@/lib/dummy-ingredients";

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
  const lookup = await fetchIngredientReferenceLookup(supabase);

  const withMeta: (HomeCardIngredient & { managementType: "fresh" | "storage" })[] =
    DUMMY_INGREDIENTS.map((ingredient) => ({
      ...ingredient,
      icon: resolveIngredientIcon(lookup, ingredient.name, ingredient.category),
      managementType: resolveManagementType(lookup, ingredient.name),
      tipCategory: resolveReferenceCategory(lookup, ingredient.name),
    }));

  const freshItems = sortByStatusThenExpiry(
    withMeta.filter((item) => item.managementType === "fresh"),
  );
  const storageItems = sortByPurchaseDate(
    withMeta.filter((item) => item.managementType === "storage"),
  );

  return (
    <div className="flex flex-col">
      <PageHeader title="나의 식재료" />
      <HomeIngredientTabs freshItems={freshItems} storageItems={storageItems} />
      <AddIngredientFab />
    </div>
  );
}
