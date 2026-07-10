"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import StorageTipAccordion from "@/components/StorageTipAccordion";
import { getDdayLabel } from "@/lib/date";
import { getLastViewed, markTabViewed } from "@/lib/new-item-tracking";
import { createClient } from "@/lib/supabase/client";
import { ensureAnonymousSession } from "@/lib/supabase/session";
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
  created_at: string;
  status: IngredientStatus;
};

const TABS = [
  { key: "fresh", label: "냉장고(신선재료)" },
  { key: "storage", label: "창고재료" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function NewBadge() {
  return (
    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold leading-none text-white">
      N
    </span>
  );
}

function hasNewItem(items: HomeCardIngredient[], seenAt: number | undefined) {
  if (seenAt === undefined) return false;
  return items.some((item) => new Date(item.created_at).getTime() > seenAt);
}

export default function HomeIngredientTabs({
  freshItems,
  storageItems,
}: {
  freshItems: HomeCardIngredient[];
  storageItems: HomeCardIngredient[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>(
    freshItems.length === 0 && storageItems.length > 0 ? "storage" : "fresh",
  );
  const [seenAt, setSeenAt] = useState<Record<TabKey, number>>();
  const [selectionMode, setSelectionMode] = useState(false);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isMovingToStorage, setIsMovingToStorage] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const items = activeTab === "fresh" ? freshItems : storageItems;

  useEffect(() => {
    // localStorage는 마운트 후에만 읽어야 SSR 결과와 하이드레이션 불일치가 없다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeenAt({
      fresh: getLastViewed("fresh"),
      storage: getLastViewed("storage"),
    });
  }, []);

  function handleTabClick(nextTab: TabKey) {
    // 지금 보고 있던 탭에서 "이탈"하는 시점에만 그 탭을 확인 처리한다.
    // (탭 진입 시점이 아니라 떠날 때 배지를 지워서, 보고 있는 동안은 계속 보이게 함)
    if (nextTab !== activeTab) {
      const previousTab = activeTab;
      const now = markTabViewed(previousTab);
      setSeenAt((prev) => (prev ? { ...prev, [previousTab]: now } : prev));
    }
    setActiveTab(nextTab);
    setSelectionMode(false);
    setCheckedIds(new Set());
  }

  function toggleSelectionMode() {
    setSelectionMode((prev) => !prev);
    setCheckedIds(new Set());
    setBulkError(null);
  }

  function toggleChecked(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function handleBulkDelete() {
    setIsBulkDeleting(true);
    setBulkError(null);

    try {
      const supabase = createClient();
      await ensureAnonymousSession(supabase);
      const { error } = await supabase
        .from("ingredients")
        .delete()
        .in("id", Array.from(checkedIds));

      if (error) throw error;

      setShowBulkDeleteConfirm(false);
      setSelectionMode(false);
      setCheckedIds(new Set());
      router.refresh();
    } catch (error) {
      setBulkError(error instanceof Error ? error.message : "삭제에 실패했습니다.");
    } finally {
      setIsBulkDeleting(false);
    }
  }

  async function handleMoveToStorage() {
    setIsMovingToStorage(true);
    setBulkError(null);

    try {
      const supabase = createClient();
      await ensureAnonymousSession(supabase);
      const { error } = await supabase
        .from("ingredients")
        .update({ management_type_override: "storage" })
        .in("id", Array.from(checkedIds));

      if (error) throw error;

      setSelectionMode(false);
      setCheckedIds(new Set());
      router.refresh();
    } catch (error) {
      setBulkError(error instanceof Error ? error.message : "창고로 이동에 실패했습니다.");
    } finally {
      setIsMovingToStorage(false);
    }
  }

  return (
    <div className="flex flex-col">
      <div className="flex border-b border-zinc-200">
        {TABS.map((tab) => {
          const tabItems = tab.key === "fresh" ? freshItems : storageItems;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabClick(tab.key)}
              className={`flex flex-1 items-center justify-center gap-1 border-b-2 py-3 text-center text-sm transition-colors ${
                activeTab === tab.key
                  ? "border-zinc-900 font-semibold text-zinc-900"
                  : "border-transparent text-zinc-400 hover:text-zinc-600"
              }`}
            >
              {tab.label}
              {hasNewItem(tabItems, seenAt?.[tab.key]) && <NewBadge />}
            </button>
          );
        })}
      </div>

      {items.length > 0 && (
        <div className="flex justify-end px-4 py-2">
          <button
            type="button"
            onClick={toggleSelectionMode}
            className="text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-800"
          >
            {selectionMode ? "취소" : "선택"}
          </button>
        </div>
      )}

      <ul className="flex flex-col gap-2 px-4 pb-4">
        {items.map((ingredient) => {
          const isNew =
            seenAt !== undefined &&
            new Date(ingredient.created_at).getTime() > seenAt[activeTab];
          const isChecked = checkedIds.has(ingredient.id);

          const cardBorderClass =
            activeTab === "fresh"
              ? STATUS_CARD_BORDER_CLASS[ingredient.status]
              : "border-l-4 border-zinc-200";

          const cardBody = (
            <div className="flex items-center justify-between rounded-md px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xl leading-none">
                  {ingredient.icon}
                </span>
                <div>
                  <p className="flex items-center gap-1 font-medium text-zinc-900">
                    {ingredient.name}
                    {isNew && <NewBadge />}
                  </p>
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
            </div>
          );

          return (
            <li key={ingredient.id} className="flex items-start gap-2">
              {selectionMode && (
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleChecked(ingredient.id)}
                  aria-label={`${ingredient.name} 선택`}
                  className="mt-4 h-5 w-5 shrink-0 accent-zinc-900"
                />
              )}

              <div className={`flex-1 rounded-md bg-zinc-50 ${cardBorderClass}`}>
                {selectionMode ? (
                  <button
                    type="button"
                    onClick={() => toggleChecked(ingredient.id)}
                    className="w-full text-left transition-colors hover:bg-zinc-100"
                  >
                    {cardBody}
                  </button>
                ) : (
                  <Link
                    href={`/ingredients/${ingredient.id}`}
                    className="block transition-colors hover:bg-zinc-100"
                  >
                    {cardBody}
                  </Link>
                )}

                <div className="px-4">
                  <StorageTipAccordion
                    name={ingredient.name}
                    category={ingredient.tipCategory ?? ingredient.category}
                    align="right"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {items.length === 0 && (
        <p className="p-4 text-center text-sm text-zinc-400">
          {activeTab === "fresh"
            ? "아직 등록된 신선재료가 없어요. 영수증을 업로드하거나 재료를 직접 추가해보세요."
            : "창고에 저장된 재료가 없어요."}
        </p>
      )}

      {selectionMode && checkedIds.size > 0 && (
        <div className="px-4 pb-4">
          {bulkError && <p className="mb-2 text-sm text-red-500">{bulkError}</p>}
          <div className="flex gap-2">
            {activeTab === "fresh" && (
              <button
                type="button"
                onClick={handleMoveToStorage}
                disabled={isMovingToStorage}
                className="flex-1 rounded-md bg-zinc-500 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-600 disabled:bg-zinc-300"
              >
                {isMovingToStorage ? "이동하는 중..." : "창고로 이동"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="flex-1 rounded-md bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
            >
              삭제
            </button>
          </div>
        </div>
      )}

      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6">
          <div className="w-full max-w-xs rounded-lg bg-white p-5 shadow-lg">
            <p className="text-center text-sm text-zinc-900">
              {checkedIds.size}개를 삭제하시겠습니까?
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteConfirm(false)}
                disabled={isBulkDeleting}
                className="flex-1 rounded-md bg-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-300 disabled:bg-zinc-100"
              >
                아니요
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={isBulkDeleting}
                className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:bg-zinc-400"
              >
                {isBulkDeleting ? "삭제하는 중..." : "예"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
