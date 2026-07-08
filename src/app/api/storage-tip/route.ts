import { createUserContent } from "@google/genai";
import { NextResponse } from "next/server";
import {
  GeminiUnavailableError,
  generateContentWithFallback,
  getGeminiClient,
} from "@/lib/gemini";

export const runtime = "nodejs";

// fridge-service-spec.md 7-5: 보관 Tip (실시간 호출, DB 저장/캐싱 없음)
function buildStorageTipPrompt(name: string, category?: string) {
  const label = category ? `${name}(${category})` : name;
  return `${label}을 냉장고에서 최대한 오래 신선하게 보관하는 방법을
2~3문장, 초보자도 이해하기 쉬운 말투로 간단히 알려줘.`;
}

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  const body = await request.json();
  const { name, category } = body as { name?: string; category?: string };

  if (!name) {
    return NextResponse.json({ error: "name이 필요합니다." }, { status: 400 });
  }

  try {
    const ai = getGeminiClient();
    const response = await generateContentWithFallback(ai, {
      contents: createUserContent(buildStorageTipPrompt(name, category)),
    });

    if (!response.text) {
      return NextResponse.json(
        { error: "AI 응답에서 텍스트를 찾을 수 없습니다." },
        { status: 502 },
      );
    }

    return NextResponse.json({ tip: response.text.trim() });
  } catch (error) {
    console.error("[/api/storage-tip]", error);

    if (error instanceof GeminiUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
    return NextResponse.json(
      { error: `보관 Tip 조회에 실패했습니다: ${message}` },
      { status: 502 },
    );
  }
}
