import { createUserContent } from "@google/genai";
import { NextResponse } from "next/server";
import {
  GeminiUnavailableError,
  generateContentWithFallback,
  getGeminiClient,
} from "@/lib/gemini";

export const runtime = "nodejs";

type EstimateRequestItem = { name: string; category?: string };
type EstimateResult = { name: string; days: number };

// 재료명/카테고리 매칭에 모두 실패했을 때의 3차 폴백: AI에게 직접 추정을 맡긴다.
// name은 AI가 그대로 되돌려준다는 보장이 없으므로, 서버가 들고 있는 원본 순서와
// 매칭해 name을 다시 붙인다 (index 기반 매칭, 글자 매칭에 의존하지 않음).
function buildEstimatePrompt(items: EstimateRequestItem[]): string {
  const list = items
    .map((item, index) => {
      const categoryHint = item.category ? ` (참고 카테고리: ${item.category})` : "";
      return `${index + 1}. "${item.name}"${categoryHint}`;
    })
    .join("\n");

  return `아래 식재료들을 일반 가정에서 (냉장/냉동/실온 중 알맞은 방식으로) 보관했을 때
구매일로부터 며칠간 신선하게(또는 안전하게) 보관할 수 있는지 각각 추정해줘.

${list}

입력된 순서를 그대로 유지해서, days(보관 가능 일수, 1 이상의 정수)만 담은
숫자 배열을 JSON으로 출력해줘. 다른 설명 없이 배열만 출력해줘.
예: [30, 5, 365]`;
}

// 응답이 입력 개수와 정확히 일치할 때만 신뢰한다 (개수가 안 맞으면 순서를
// 보장할 수 없으므로 호출부에서 빈 배열로 처리 → 7일 기본값으로 폴백).
function parseEstimates(text: string, items: EstimateRequestItem[]): EstimateResult[] {
  const jsonText = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(jsonText);

  if (!Array.isArray(parsed) || parsed.length !== items.length) {
    return [];
  }

  const allValid = parsed.every((value) => Number.isFinite(Number(value)));
  if (!allValid) return [];

  return items.map((item, index) => ({
    name: item.name,
    days: Math.max(1, Math.round(Number(parsed[index]))),
  }));
}

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  const body = await request.json();
  const { items } = body as { items?: EstimateRequestItem[] };

  if (!items || items.length === 0) {
    return NextResponse.json({ error: "items가 필요합니다." }, { status: 400 });
  }

  try {
    const ai = getGeminiClient();
    const response = await generateContentWithFallback(ai, {
      contents: createUserContent(buildEstimatePrompt(items)),
      config: {
        responseMimeType: "application/json",
      },
    });

    if (!response.text) {
      return NextResponse.json(
        { error: "AI 응답에서 텍스트를 찾을 수 없습니다." },
        { status: 502 },
      );
    }

    const estimates = parseEstimates(response.text, items);
    return NextResponse.json({ estimates });
  } catch (error) {
    console.error("[/api/shelf-life/estimate]", error);

    if (error instanceof GeminiUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
    return NextResponse.json(
      { error: `보관기간 추정에 실패했습니다: ${message}` },
      { status: 502 },
    );
  }
}
