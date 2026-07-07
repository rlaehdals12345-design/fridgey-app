"use client";

import Link from "next/link";
import { useState } from "react";
import StorageTipAccordion from "@/components/StorageTipAccordion";
import { getDdayLabel } from "@/lib/date";
import {
  STATUS_BADGE_CLASS,
  STATUS_CARD_BORDER_CLASS,
  STATUS_LABEL,
  type IngredientStatus,
} from "@/lib/ingredient-status";

export type HomeCardIngredient = {
  id: string;
  name: string;
  category: string;
  tipCategory?: string;
  icon: string;
  purchase_date: string;
  expected_expiry_date: string;
  status: IngredientStatus;
};

const TABS = [
  { key: "fresh", label: "냉장고(신선재료)" },
  { key: "storage", label: "창고재료" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function HomeIngredientTabs({
  freshItems,
  storageItems,
}: {
  freshItems: HomeCardIngredient[];
  storageItems: HomeCardIngredient[];
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("fresh");
  const items = activeTab === "fresh" ? freshItems : storageItems;

  return (
    <div className="flex flex-col">
      <div className="flex border-b border-zinc-200">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 border-b-2 py-3 text-center text-sm transition-colors ${
              activeTab === tab.key
                ? "border-zinc-900 font-semibold text-zinc-900"
                : "border-transparent text-zinc-400 hover:text-zinc-600"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ul className="flex flex-col gap-2 p-4">
        {items.map((ingredient) => (
          <li
            key={ingredient.id}
            className={`rounded-md bg-zinc-50 ${
              activeTab === "fresh"
                ? STATUS_CARD_BORDER_CLASS[ingredient.status]
                : "border-l-4 border-zinc-200"
            }`}
          >
            <Link
              href={`/ingredients/${ingredient.id}`}
              className="flex items-center justify-between rounded-md px-4 py-3 transition-colors hover:bg-zinc-100"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xl leading-none">
                  {ingredient.icon}
                </span>
                <div>
                  <p className="font-medium text-zinc-900">{ingredient.name}</p>
                  <p className="text-sm text-zinc-500">{ingredient.category}</p>
                </div>
              </div>

              {activeTab === "fresh" ? (
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${STATUS_BADGE_CLASS[ingredient.status]}`}
                  >
                    {STATUS_LABEL[ingredient.status]}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {getDdayLabel(ingredient.expected_expiry_date)}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-zinc-400">
                  {ingredient.purchase_date} 구매
                </span>
              )}
            </Link>

            <div className="px-4">
              <StorageTipAccordion
                name={ingredient.name}
                category={ingredient.tipCategory ?? ingredient.category}
              />
            </div>
          </li>
        ))}
      </ul>

      {items.length === 0 && (
        <p className="p-4 text-center text-sm text-zinc-400">
          {activeTab === "fresh"
            ? "아직 등록된 신선재료가 없어요. 영수증을 업로드하거나 재료를 직접 추가해보세요."
            : "창고에 저장된 재료가 없어요."}
        </p>
      )}
    </div>
  );
}
