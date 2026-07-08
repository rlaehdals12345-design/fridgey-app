"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { EXTRACTED_INGREDIENTS_KEY } from "@/lib/receipt-session";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setError(null);
  }

  async function handleUpload() {
    if (!file) return;
    setIsUploading(true);
    setError(null);

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const [, mediaType, base64] = dataUrl.match(/^data:(.+);base64,(.+)$/) ?? [];
      if (!mediaType || !base64) {
        throw new Error("이미지를 읽는 데 실패했습니다.");
      }

      const response = await fetch("/api/receipts/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mediaType }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "영수증 분석에 실패했습니다.");
      }

      sessionStorage.setItem(EXTRACTED_INGREDIENTS_KEY, JSON.stringify(result.items));
      router.push("/upload/confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "영수증 분석에 실패했습니다.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="flex flex-col">
      <PageHeader
        title="🛒 재료 추가"
        description="영수증이나 구매내역 사진으로 재료를 추가해요"
      />

      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-10 text-center text-sm text-zinc-500">
          <span className="text-3xl">📷</span>
          {file ? (
            <span className="text-zinc-700">{file.name}</span>
          ) : (
            <span>사진을 촬영하거나 앨범에서 선택하세요</span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="cursor-pointer rounded-md border border-zinc-300 px-4 py-2 text-center text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50">
            📷 사진 촬영
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
          <label className="cursor-pointer rounded-md border border-zinc-300 px-4 py-2 text-center text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50">
            🖼️ 앨범에서 선택
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <button
          type="button"
          disabled={!file || isUploading}
          onClick={handleUpload}
          className="rounded-md bg-green-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-zinc-300 disabled:hover:bg-zinc-300"
        >
          {isUploading ? "AI가 재료를 분석하고 있어요..." : "재료 추가하기"}
        </button>
      </div>
    </div>
  );
}
