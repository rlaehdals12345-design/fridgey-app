import { createUserContent } from "@google/genai";
import { NextResponse } from "next/server";
import {
  GeminiUnavailableError,
  generateContentWithFallback,
  getGeminiClient,
} from "@/lib/gemini";
import { STATUS_LABEL, type IngredientStatus } from "@/lib/ingredient-status";

export const runtime = "nodejs";

type InventoryItem = {
  name: string;
  status: IngredientStatus;
};

type Recipe = {
  name: string;
  matchRate: number;
  haveIngredients: string[];
  missingIngredients: string[];
  steps: string[];
};

// fridge-service-spec.md 7-3: 재고 기반 레시피 추천
function buildRecipePrompt(inventory: InventoryItem[]): string {
  const inventoryLines = inventory
    .map((item) => `- ${item.name} (${STATUS_LABEL[item.status]})`)
    .join("\n");

  return `아래는 현재 냉장고에 보유 중인 재료 목록이야 (이름과 상태):
${inventoryLines}

이 재료들을 활용할 수 있는 레시피를 2~3개 추천해줘.
- 소비기한이 임박했거나 만료된 재료를 우선적으로 활용하는 레시피를 우선해줘.
- 각 레시피마다 재료 매칭률(matchRate, 0~100 사이 정수)을 계산해줘.
- 보유 재료(haveIngredients)와 미보유 재료(missingIngredients)를 구분해줘.
- 간단한 조리 순서(steps)를 3~5단계로 알려줘.
JSON 배열만 출력해줘.

예시: [{"name": "계란볶음밥", "matchRate": 90, "haveIngredients": ["계란", "밥"], "missingIngredients": ["파"], "steps": ["밥을 준비한다", "계란을 풀어 볶는다", "밥을 넣고 함께 볶는다"]}]`;
}

function parseRecipes(text: string): Recipe[] {
  const jsonText = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(jsonText);

  if (!Array.isArray(parsed)) {
    throw new Error("AI 응답이 JSON 배열 형식이 아닙니다.");
  }

  return parsed
    .filter((item) => typeof item?.name === "string" && item.name.trim().length > 0)
    .map((item) => ({
      name: item.name,
      matchRate: typeof item.matchRate === "number" ? item.matchRate : 0,
      haveIngredients: Array.isArray(item.haveIngredients) ? item.haveIngredients : [],
      missingIngredients: Array.isArray(item.missingIngredients) ? item.missingIngredients : [],
      steps: Array.isArray(item.steps) ? item.steps : [],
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
  const { inventory } = body as { inventory?: InventoryItem[] };

  if (!inventory || inventory.length === 0) {
    return NextResponse.json({ error: "inventory가 필요합니다." }, { status: 400 });
  }

  try {
    const ai = getGeminiClient();

    const response = await generateContentWithFallback(ai, {
      contents: createUserContent(buildRecipePrompt(inventory)),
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

    const recipes = parseRecipes(response.text);
    return NextResponse.json({ recipes });
  } catch (error) {
    console.error("[/api/recipes/recommend]", error);

    if (error instanceof GeminiUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
    return NextResponse.json(
      { error: `레시피 추천에 실패했습니다: ${message}` },
      { status: 502 },
    );
  }
}
