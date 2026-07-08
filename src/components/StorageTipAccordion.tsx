"use client";

import { useState } from "react";

type FetchStatus = "idle" | "loading" | "success" | "error";

export default function StorageTipAccordion({
  name,
  category,
  align = "left",
}: {
  name: string;
  category?: string;
  align?: "left" | "right";
}) {
  const isRight = align === "right";
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<FetchStatus>("idle");
  const [tip, setTip] = useState<string | null>(null);

  async function fetchTip() {
    setStatus("loading");
    setTip(null);

    try {
      const response = await fetch("/api/storage-tip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "보관 Tip을 불러오지 못했습니다.");
      }

      setTip(result.tip);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  function handleToggle() {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    fetchTip();
  }

  return (
    <div>
      <div className={isRight ? "flex justify-end" : ""}>
        <button
          type="button"
          onClick={handleToggle}
          className="flex items-center gap-1 py-2 text-sm text-amber-600 transition-colors hover:text-amber-700"
        >
          🌟 보관 Tip 보기
          <span
            className={`text-xs transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
          >
            ▾
          </span>
        </button>
      </div>

      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mb-2 rounded-md bg-amber-50 p-3 text-sm text-zinc-700">
            {status === "loading" && (
              <div className="flex items-center gap-2 text-zinc-500">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-amber-500" />
                보관 Tip을 불러오는 중...
              </div>
            )}

            {status === "success" && (
              <>
                <p>{tip}</p>
                <p
                  className={`mt-1.5 text-[11px] text-gray-400 ${isRight ? "text-right" : ""}`}
                >
                  {isRight && "ⓘ "}AI가 알려주는 팁이라 가끔 다를 수 있어요 🙂
                </p>
              </>
            )}

            {status === "error" && (
              <div className="flex flex-col items-start gap-2">
                <p className="text-red-500">
                  보관 Tip을 불러오지 못했어요. 다시 시도해주세요
                </p>
                <button
                  type="button"
                  onClick={fetchTip}
                  className="rounded-md bg-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-300"
                >
                  다시 시도
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
