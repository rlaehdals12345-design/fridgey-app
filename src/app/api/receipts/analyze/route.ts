import { createPartFromBase64, createPartFromText, createUserContent } from "@google/genai";
import { NextResponse } from "next/server";
import {
  GeminiUnavailableError,
  generateContentWithFallback,
  getGeminiClient,
} from "@/lib/gemini";

export const runtime = "nodejs";

// fridge-service-spec.md 7-1: 영수증 이미지 → 식재료 JSON 배열
const RECEIPT_PROMPT = `이 영수증/구매내역 이미지에서 식재료 정보를 추출해줘.
음식/식재료가 아닌 항목(생활용품, 공산품 등)은 제외해줘.

name(재료명)은 아래 규칙대로 정제해줘:
- [ ], ( ) 안에 들어간 브랜드명·제조사·원산지·판매처 표시는 제거 (예: "[속초해품]", "(국내산)")
- "실속형", "특가", "1++등급", "프리미엄" 같은 등급·마케팅 문구는 제거
- 무게/용량(예: "330g", "1kg", "500ml")도 제거해줘
- 위 요소를 다 제거하고 남는 순수 재료명만 name에 넣어줘

각 항목은 재료명(name), 카테고리(category, 예: 채소/육류/유제품/조미료/수산물 등)를 포함해야 해.
JSON 배열만 출력해줘.

예시:
"[속초해품] 실속형 백명란 330g" → {"name": "백명란", "category": "수산물"}
"계란 1판" → {"name": "계란", "category": "난류"}`;

type ExtractedItem = {
  name: string;
  category: string;
};

function parseItems(text: string): ExtractedItem[] {
  const jsonText = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(jsonText);

  if (!Array.isArray(parsed)) {
    throw new Error("AI 응답이 JSON 배열 형식이 아닙니다.");
  }

  return parsed
    .filter((item) => typeof item?.name === "string" && item.name.trim().length > 0)
    .map((item) => ({
      name: item.name,
      category: typeof item.category === "string" ? item.category : "",
    }));
}

async function resolveImagePart(
  imageBase64: string | undefined,
  mediaType: string | undefined,
  imageUrl: string | undefined,
) {
  if (imageBase64 && mediaType) {
    return createPartFromBase64(imageBase64, mediaType);
  }

  const response = await fetch(imageUrl!);
  if (!response.ok) {
    throw new Error(`이미지를 가져오지 못했습니다 (${response.status})`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  const mimeType = response.headers.get("content-type") ?? "image/jpeg";
  return createPartFromBase64(buffer.toString("base64"), mimeType);
}

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  const body = await request.json();
  const { imageBase64, mediaType, imageUrl } = body as {
    imageBase64?: string;
    mediaType?: string;
    imageUrl?: string;
  };

  if (!imageUrl && !(imageBase64 && mediaType)) {
    return NextResponse.json(
      { error: "imageUrl 또는 (imageBase64, mediaType)이 필요합니다." },
      { status: 400 },
    );
  }

  try {
    const ai = getGeminiClient();
    const imagePart = await resolveImagePart(imageBase64, mediaType, imageUrl);

    const response = await generateContentWithFallback(ai, {
      contents: createUserContent([imagePart, createPartFromText(RECEIPT_PROMPT)]),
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

    const items = parseItems(response.text);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("[/api/receipts/analyze]", error);

    if (error instanceof GeminiUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
    return NextResponse.json(
      { error: `영수증 분석에 실패했습니다: ${message}` },
      { status: 502 },
    );
  }
}
