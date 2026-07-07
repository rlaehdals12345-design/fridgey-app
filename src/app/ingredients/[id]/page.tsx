"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import StorageTipAccordion from "@/components/StorageTipAccordion";
import {
  STATUS_BADGE_CLASS,
  STATUS_LABEL,
  type IngredientStatus,
} from "@/lib/ingredient-status";

type IngredientDetail = {
  name: string;
  category: string;
  purchase_date: string;
  expected_expiry_date: string;
  status: IngredientStatus;
};

// TODO: Day 2에서 Supabase에서 id로 실제 재료를 조회하도록 교체
const DUMMY_DETAIL: IngredientDetail = {
  name: "계란",
  category: "난류",
  purchase_date: "2026-07-06",
  expected_expiry_date: "2026-07-08",
  status: "expiring_soon",
};

export default function IngredientDetailPage() {
  const router = useRouter();
  const [detail, setDetail] = useState(DUMMY_DETAIL);

  function updateField<K extends keyof IngredientDetail>(key: K, value: IngredientDetail[K]) {
    setDetail((prev) => ({ ...prev, [key]: value }));
  }

  function handleConsumed() {
    // TODO: Day 2에서 status를 'consumed'로 업데이트
    router.push("/");
  }

  function handleDiscarded() {
    // TODO: Day 2에서 status를 'expired'로 업데이트하거나 삭제 처리
    router.push("/");
  }

  function handleSave() {
    // TODO: Day 2에서 Supabase ingredients 테이블에 수정 내용 반영
    router.push("/");
  }

  return (
    <div className="flex flex-col">
      <PageHeader
        title={detail.name}
        leading={
          <Link
            href="/"
            aria-label="홈으로 돌아가기"
            className="rounded-full p-1.5 text-lg leading-none text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
          >
            ←
          </Link>
        }
      />

      <div className="flex flex-col gap-3 p-4">
        <span
          className={`w-fit rounded-full px-3 py-1 text-sm ${STATUS_BADGE_CLASS[detail.status]}`}
        >
          {STATUS_LABEL[detail.status]}
        </span>

        <StorageTipAccordion name={detail.name} category={detail.category} />

        <div className="divide-y divide-zinc-100 rounded-md border border-zinc-200">
          <EditableRow
            label="재료명"
            value={detail.name}
            onChange={(value) => updateField("name", value)}
          />
          <EditableRow
            label="카테고리"
            value={detail.category}
            onChange={(value) => updateField("category", value)}
          />
          <EditableRow
            label="구매일"
            type="date"
            value={detail.purchase_date}
            onChange={(value) => updateField("purchase_date", value)}
          />
          <EditableRow
            label="예상 소비기한"
            type="date"
            value={detail.expected_expiry_date}
            onChange={(value) => updateField("expected_expiry_date", value)}
          />
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="rounded-md bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
        >
          수정 내용 저장
        </button>

        <div className="mt-1 flex gap-2">
          <button
            type="button"
            onClick={handleConsumed}
            className="flex-1 rounded-md bg-green-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-green-700"
          >
            소비완료
          </button>
          <button
            type="button"
            onClick={handleDiscarded}
            className="flex-1 rounded-md bg-zinc-200 px-4 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-300"
          >
            폐기
          </button>
        </div>
      </div>
    </div>
  );
}

function EditableRow({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "date";
}) {
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
      <label className="shrink-0 text-zinc-500">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 rounded border border-transparent px-2 py-1 text-right text-zinc-900 transition-colors hover:border-zinc-200 focus:border-zinc-300 focus:outline-none"
      />
    </div>
  );
}
