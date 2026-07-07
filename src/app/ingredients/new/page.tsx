"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/client";
import { ensureAnonymousSession } from "@/lib/supabase/session";
import { lookupExpiryReference } from "@/lib/expiry-lookup";
import { addDays, getTodayDateString } from "@/lib/date";

const DEFAULT_CATEGORY = "기타";
const DEFAULT_SHELF_LIFE_DAYS = 7;

export default function NewIngredientPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [expectedExpiryDate, setExpectedExpiryDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleNameBlur() {
    if (!name || category || expectedExpiryDate) return;

    const supabase = createClient();
    const match = await lookupExpiryReference(supabase, name);
    const today = getTodayDateString();

    if (match) {
      setCategory(match.category);
      setExpectedExpiryDate(addDays(today, match.defaultShelfLifeDays));
    } else {
      setCategory(DEFAULT_CATEGORY);
      setExpectedExpiryDate(addDays(today, DEFAULT_SHELF_LIFE_DAYS));
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      const user = await ensureAnonymousSession(supabase);

      const { error: insertError } = await supabase.from("ingredients").insert({
        user_id: user.id,
        name,
        category: category || DEFAULT_CATEGORY,
        purchase_date: getTodayDateString(),
        expected_expiry_date:
          expectedExpiryDate || addDays(getTodayDateString(), DEFAULT_SHELF_LIFE_DAYS),
        status: "fresh",
        source: "manual",
      });

      if (insertError) throw insertError;

      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "등록에 실패했습니다.");
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col">
      <PageHeader
        title="재료 직접 추가"
        description="이름만 입력하면 나머지는 자동으로 채워져요"
        action={
          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="닫기"
            className="rounded-full p-1.5 text-lg leading-none text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600"
          >
            ✕
          </button>
        }
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-600">재료명</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={handleNameBlur}
            placeholder="예: 양파"
            required
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-600">카테고리</label>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="이름 입력 시 자동으로 채워져요"
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-600">예상 소비기한</label>
          <input
            type="date"
            value={expectedExpiryDate}
            onChange={(e) => setExpectedExpiryDate(e.target.value)}
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={isSaving}
          className="mt-2 rounded-md bg-green-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-zinc-300 disabled:hover:bg-zinc-300"
        >
          {isSaving ? "등록하는 중..." : "냉장고에 등록하기"}
        </button>
      </form>
    </div>
  );
}
