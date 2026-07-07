"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import StorageTipAccordion from "@/components/StorageTipAccordion";
import { createClient } from "@/lib/supabase/client";
import { ensureAnonymousSession } from "@/lib/supabase/session";
import { computeIngredientStatus, STATUS_BADGE_CLASS, STATUS_LABEL } from "@/lib/ingredient-status";

type IngredientDetail = {
  name: string;
  category: string;
  purchase_date: string;
  expected_expiry_date: string;
};

export default function IngredientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [detail, setDetail] = useState<IngredientDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("ingredients")
        .select("name, category, purchase_date, expected_expiry_date")
        .eq("id", params.id)
        .maybeSingle();

      if (cancelled) return;

      if (!data) {
        setNotFound(true);
      } else {
        setDetail({
          name: data.name,
          category: data.category ?? "",
          purchase_date: data.purchase_date,
          expected_expiry_date: data.expected_expiry_date,
        });
      }
      setIsLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  function updateField<K extends keyof IngredientDetail>(key: K, value: IngredientDetail[K]) {
    setDetail((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function handleConsumed() {
    await removeIngredient();
  }

  async function handleDiscarded() {
    await removeIngredient();
  }

  async function removeIngredient() {
    setError(null);
    try {
      const supabase = createClient();
      await ensureAnonymousSession(supabase);
      const { error: deleteError } = await supabase
        .from("ingredients")
        .delete()
        .eq("id", params.id);
      if (deleteError) throw deleteError;
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "처리에 실패했습니다.");
    }
  }

  async function handleSave() {
    if (!detail) return;
    setIsSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      await ensureAnonymousSession(supabase);
      const { error: updateError } = await supabase
        .from("ingredients")
        .update({
          name: detail.name,
          category: detail.category,
          purchase_date: detail.purchase_date,
          expected_expiry_date: detail.expected_expiry_date,
        })
        .eq("id", params.id);

      if (updateError) throw updateError;

      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장에 실패했습니다.");
      setIsSaving(false);
    }
  }

  const backLink = (
    <Link
      href="/"
      aria-label="홈으로 돌아가기"
      className="rounded-full p-1.5 text-lg leading-none text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
    >
      ←
    </Link>
  );

  if (isLoading) {
    return (
      <div className="flex flex-col">
        <PageHeader title="불러오는 중..." leading={backLink} />
      </div>
    );
  }

  if (notFound || !detail) {
    return (
      <div className="flex flex-col">
        <PageHeader title="재료를 찾을 수 없어요" leading={backLink} />
        <p className="p-4 text-center text-sm text-zinc-400">
          삭제되었거나 존재하지 않는 재료예요.
        </p>
      </div>
    );
  }

  const status = computeIngredientStatus(detail.expected_expiry_date);

  return (
    <div className="flex flex-col">
      <PageHeader title={detail.name} leading={backLink} />

      <div className="flex flex-col gap-3 p-4">
        <span className={`w-fit rounded-full px-3 py-1 text-sm ${STATUS_BADGE_CLASS[status]}`}>
          {STATUS_LABEL[status]}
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

        {error && <p className="text-sm text-red-500">{error}</p>}

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="rounded-md bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:bg-zinc-300"
        >
          {isSaving ? "저장하는 중..." : "수정 내용 저장"}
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
