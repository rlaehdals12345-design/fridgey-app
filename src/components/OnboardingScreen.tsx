"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { isOnboarded, markOnboarded } from "@/lib/onboarding";
import { SPLASH_DURATION_MS } from "./SplashScreen";

export default function OnboardingScreen() {
  const [visible, setVisible] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // localStorage는 마운트 후에만 읽어야 SSR 결과와 하이드레이션 불일치가 없다.
    // 재진입 유저(onboarded)는 타이머 자체를 걸지 않아 온보딩이 절대 뜨지 않는다.
    if (isOnboarded()) return;
    const timer = setTimeout(() => setVisible(true), SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  function completeOnboarding(path: string) {
    markOnboarded();
    setVisible(false);
    router.push(path);
  }

  return (
    <div className="fixed inset-0 z-[9998] flex flex-col items-center justify-center gap-6 bg-white px-8">
      <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-lime-100">
        <Image src="/nav-fridge-icon.png" alt="" width={64} height={78} />
      </div>

      <div className="text-center">
        <h1 className="text-xl font-bold text-zinc-900">냉장고를 채워볼까요?</h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-500">
          재료를 등록하면 유통기한부터
          <br />
          레시피까지 챙겨드려요
        </p>
      </div>

      <div className="mt-4 flex w-full max-w-xs flex-col gap-3">
        <button
          type="button"
          onClick={() => completeOnboarding("/ingredients/new")}
          className="w-full rounded-md bg-green-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-green-700"
        >
          재료 직접 추가하기
        </button>
        <button
          type="button"
          onClick={() => completeOnboarding("/upload")}
          className="w-full rounded-md border border-zinc-300 bg-white px-4 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50"
        >
          구매내역 추가하기
        </button>
      </div>

      <button
        type="button"
        onClick={() => completeOnboarding("/")}
        className="mt-1 text-sm text-zinc-400 underline transition-colors hover:text-zinc-600"
      >
        건너뛰기
      </button>
    </div>
  );
}
