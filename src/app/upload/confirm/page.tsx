"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { EXTRACTED_INGREDIENTS_KEY } from "@/lib/receipt-session";
import { createClient } from "@/lib/supabase/client";
import { ensureAnonymousSession } from "@/lib/supabase/session";
import { lookupCategoryAverageShelfLife, lookupExpiryReferenceMany } from "@/lib/expiry-lookup";
import { addDays, getTodayDateString } from "@/lib/date";

const DEFAULT_SHELF_LIFE_DAYS = 7;

type ExtractedIngredient = {
  id: string;
  name: string;
  category: string;
  expected_expiry_date: string;
  checked: boolean;
};

// 영수증 업로드 없이 화면을 미리 볼 때 사용하는 기본값
const FALLBACK_EXTRACTED: ExtractedIngredient[] = [
  { id: "1", name: "계란", category: "난류", expected_expiry_date: "2026-07-27", checked: true },
  { id: "2", name: "대파", category: "채소", expected_expiry_date: "2026-07-20", checked: true },
  { id: "3", name: "두부", category: "가공식품", expected_expiry_date: "2026-07-11", checked: true },
];

function loadExtractedIngredients(): ExtractedIngredient[] {
  if (typeof window === "undefined") return FALLBACK_EXTRACTED;

  const stored = sessionStorage.getItem(EXTRACTED_INGREDIENTS_KEY);
  if (!stored) return FALLBACK_EXTRACTED;

  sessionStorage.removeItem(EXTRACTED_INGREDIENTS_KEY);
  const parsed = JSON.parse(stored) as Array<{
    name: string;
    category: string;
  }>;

  return parsed.map((item, index) => ({
    id: `${index}`,
    name: item.name,
    category: item.category,
    expected_expiry_date: "",
    checked: true,
  }));
}

export default function ConfirmPage() {
  const router = useRouter();
  const [items, setItems] = useState(loadExtractedIngredients);
  const [isSaving, setIsSaving] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    // fridge-service-spec.md 7-2: 유통기한 매칭 — 3단계 폴백으로 자동 채우기
    // 1) 재료명 정확 매칭 → 2) 같은 카테고리 평균 보관일수 → 3) AI 추정
    async function fillExpiryDates() {
      const supabase = createClient();
      const today = getTodayDateString();
      const original = items;

      function applyDays(daysByName: Map<string, number>) {
        if (daysByName.size === 0) return;
        setItems((prev) =>
          prev.map((item) => {
            if (item.expected_expiry_date) return item;
            const days = daysByName.get(item.name);
            return days !== undefined
              ? { ...item, expected_expiry_date: addDays(today, days) }
              : item;
          }),
        );
      }

      const nameMatches = await lookupExpiryReferenceMany(
        supabase,
        original.map((item) => item.name),
      );
      if (cancelled) return;

      const resolvedByName = new Map<string, number>();
      for (const [name, match] of nameMatches) resolvedByName.set(name, match.defaultShelfLifeDays);
      applyDays(resolvedByName);

      const unmatchedAfterName = original.filter((item) => !resolvedByName.has(item.name));
      if (unmatchedAfterName.length === 0) return;

      const categories = Array.from(
        new Set(unmatchedAfterName.map((item) => item.category).filter(Boolean)),
      );
      const categoryAverages = await lookupCategoryAverageShelfLife(supabase, categories);
      if (cancelled) return;

      const resolvedByCategory = new Map<string, number>();
      for (const item of unmatchedAfterName) {
        const days = categoryAverages.get(item.category);
        if (days !== undefined) resolvedByCategory.set(item.name, days);
      }
      applyDays(resolvedByCategory);

      const unmatchedAfterCategory = unmatchedAfterName.filter(
        (item) => !resolvedByCategory.has(item.name),
      );
      if (unmatchedAfterCategory.length === 0) return;

      try {
        const response = await fetch("/api/shelf-life/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: unmatchedAfterCategory.map((item) => ({
              name: item.name,
              category: item.category,
            })),
          }),
        });
        if (!response.ok || cancelled) return;

        const { estimates } = (await response.json()) as {
          estimates?: { name: string; days: number }[];
        };
        if (cancelled || !estimates?.length) return;

        applyDays(new Map(estimates.map((estimate) => [estimate.name, estimate.days])));
      } catch {
        // AI 추정까지 실패하면 저장 시점의 기본값(7일)으로 자연스럽게 폴백된다.
      }
    }

    fillExpiryDates();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateItem(id: string, patch: Partial<ExtractedIngredient>) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  const checkedItems = items.filter((item) => item.checked);

  async function handleConfirmSave() {
    setIsSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      const user = await ensureAnonymousSession(supabase);
      const today = getTodayDateString();

      const { error: insertError } = await supabase.from("ingredients").insert(
        checkedItems.map((item) => ({
          user_id: user.id,
          name: item.name,
          category: item.category || "기타",
          purchase_date: today,
          expected_expiry_date: item.expected_expiry_date || addDays(today, DEFAULT_SHELF_LIFE_DAYS),
          status: "fresh",
          source: "receipt",
        })),
      );

      if (insertError) throw insertError;

      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장에 실패했습니다.");
      setIsSaving(false);
      setShowSaveConfirm(false);
    }
  }

  return (
    <div className="flex flex-col">
      <PageHeader title="등록 확인" description="AI가 인식한 재료를 확인하고 수정해주세요" />

      <ul className="flex flex-col gap-3 p-4">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={item.checked}
              onChange={(e) => updateItem(item.id, { checked: e.target.checked })}
              aria-label={`${item.name} 선택`}
              className="mt-4 h-5 w-5 shrink-0 accent-green-600"
            />
            <div className="flex-1 rounded-md border border-zinc-200 p-3">
              <input
                value={item.name}
                onChange={(e) => updateItem(item.id, { name: e.target.value })}
                className="w-full border-b border-transparent bg-transparent font-medium text-zinc-900 focus:border-zinc-300 focus:outline-none"
              />
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <input
                  value={item.category}
                  onChange={(e) => updateItem(item.id, { category: e.target.value })}
                  placeholder="카테고리"
                  className="rounded border border-zinc-200 px-2 py-1"
                />
                <input
                  type="date"
                  value={item.expected_expiry_date}
                  onChange={(e) =>
                    updateItem(item.id, { expected_expiry_date: e.target.value })
                  }
                  className="rounded border border-zinc-200 px-2 py-1"
                />
              </div>
            </div>
          </li>
        ))}

        {items.length === 0 && (
          <p className="text-center text-sm text-zinc-400">
            등록할 재료가 없어요.
          </p>
        )}
      </ul>

      <div className="p-4">
        {error && <p className="mb-2 text-sm text-red-500">{error}</p>}
        <button
          type="button"
          onClick={() => setShowSaveConfirm(true)}
          disabled={isSaving || checkedItems.length === 0}
          className="w-full rounded-md bg-green-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-zinc-300 disabled:hover:bg-zinc-300"
        >
          {isSaving ? "저장하는 중..." : "냉장고에 저장하기"}
        </button>
      </div>

      {showSaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6">
          <div className="w-full max-w-xs rounded-lg bg-white p-5 shadow-lg">
            <p className="text-center text-sm text-zinc-900">
              {checkedItems.length}개를 냉장고에 추가하시겠습니까?
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowSaveConfirm(false)}
                disabled={isSaving}
                className="flex-1 rounded-md bg-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-300 disabled:bg-zinc-100"
              >
                아니요
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={isSaving}
                className="flex-1 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-green-300"
              >
                {isSaving ? "저장하는 중..." : "예"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
