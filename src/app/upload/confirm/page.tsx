"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { EXTRACTED_INGREDIENTS_KEY } from "@/lib/receipt-session";
import { createClient } from "@/lib/supabase/client";
import { ensureAnonymousSession } from "@/lib/supabase/session";
import { lookupExpiryReferenceMany } from "@/lib/expiry-lookup";
import { addDays, getTodayDateString } from "@/lib/date";

const DEFAULT_SHELF_LIFE_DAYS = 7;

type ExtractedIngredient = {
  id: string;
  name: string;
  category: string;
  expected_expiry_date: string;
};

// 영수증 업로드 없이 화면을 미리 볼 때 사용하는 기본값
const FALLBACK_EXTRACTED: ExtractedIngredient[] = [
  { id: "1", name: "계란", category: "난류", expected_expiry_date: "2026-07-27" },
  { id: "2", name: "대파", category: "채소", expected_expiry_date: "2026-07-20" },
  { id: "3", name: "두부", category: "가공식품", expected_expiry_date: "2026-07-11" },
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
  }));
}

export default function ConfirmPage() {
  const router = useRouter();
  const [items, setItems] = useState(loadExtractedIngredients);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    // fridge-service-spec.md 7-2: 유통기한 매칭 — 규칙 테이블 우선 조회로 자동 채우기
    async function fillExpiryDates() {
      const names = items.filter((item) => !item.expected_expiry_date).map((item) => item.name);
      if (names.length === 0) return;

      const supabase = createClient();
      const matches = await lookupExpiryReferenceMany(supabase, names);
      if (cancelled || matches.size === 0) return;

      const today = getTodayDateString();
      setItems((prev) =>
        prev.map((item) => {
          if (item.expected_expiry_date) return item;
          const match = matches.get(item.name);
          return match
            ? { ...item, expected_expiry_date: addDays(today, match.defaultShelfLifeDays) }
            : item;
        }),
      );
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

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleSave() {
    if (items.length === 0) return;
    setIsSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      const user = await ensureAnonymousSession(supabase);
      const today = getTodayDateString();

      const { error: insertError } = await supabase.from("ingredients").insert(
        items.map((item) => ({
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
    }
  }

  return (
    <div className="flex flex-col">
      <PageHeader title="등록 확인" description="AI가 인식한 재료를 확인하고 수정해주세요" />

      <ul className="flex flex-col gap-3 p-4">
        {items.map((item) => (
          <li key={item.id} className="rounded-md border border-zinc-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <input
                value={item.name}
                onChange={(e) => updateItem(item.id, { name: e.target.value })}
                className="flex-1 border-b border-transparent bg-transparent font-medium text-zinc-900 focus:border-zinc-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="shrink-0 rounded px-1.5 py-0.5 text-sm text-red-500 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                삭제
              </button>
            </div>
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
          onClick={handleSave}
          disabled={isSaving || items.length === 0}
          className="w-full rounded-md bg-green-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-zinc-300 disabled:hover:bg-zinc-300"
        >
          {isSaving ? "저장하는 중..." : "냉장고에 저장하기"}
        </button>
      </div>
    </div>
  );
}
