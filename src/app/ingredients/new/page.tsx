"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";

export default function NewIngredientPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [expectedExpiryDate, setExpectedExpiryDate] = useState("");

  function handleNameBlur() {
    if (!name) return;
    // TODO: Day 2에서 expiry_reference 테이블 조회 결과로 자동 채우기
    setCategory((prev) => prev || "기타");
    setExpectedExpiryDate((prev) => prev || "2026-07-13");
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    // TODO: Day 2에서 Supabase ingredients 테이블에 저장 (source: 'manual')
    router.push("/");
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

        <button
          type="submit"
          className="mt-2 rounded-md bg-green-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-green-700"
        >
          냉장고에 등록하기
        </button>
      </form>
    </div>
  );
}
