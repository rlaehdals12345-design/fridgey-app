import { createPartFromBase64, createPartFromText, createUserContent } from "@google/genai";
import { NextResponse } from "next/server";
import {
  GeminiUnavailableError,
  generateContentWithFallback,
  getGeminiClient,
} from "@/lib/gemini";

export const runtime = "nodejs";

// fridge-service-spec.md 7-1: 영수증 이미지 → 식재료 JSON 배열
const KNOWN_CATEGORIES = [
  "채소",
  "과일",
  "난류",
  "육류",
  "수산물",
  "유제품",
  "가공식품",
  "조미료",
  "곡류",
  "음료",
  "견과",
];

const RECEIPT_PROMPT = `이 영수증/구매내역 이미지에서 식재료 정보를 추출해줘.
음식/식재료가 아닌 항목(생활용품, 공산품 등)은 제외해줘.

name(재료명)은 핵심 재료만 남기고 아래 규칙대로 정제해줘:
- [ ], ( ) 안에 들어간 브랜드명·제조사·원산지·판매처 표시는 제거 (예: "[속초해품]", "(국내산)")
- "실속형", "특가", "1++등급", "프리미엄", "국내산", "신선", "냉장", "냉동" 같은
  등급·마케팅·원산지·보관상태 수식어는 제거
- 무게/용량/개수(예: "330g", "1kg", "500ml", "1판", "2개입")도 제거해줘
- 부위·품종 등 수식어가 여러 개 붙어도, 가장 짧고 일반적으로 통용되는
  핵심 재료명 하나로 줄여줘
  (예: "국내산 신선 양파 3kg" → "양파", "냉장 국내산 돼지 목살 900g" → "돼지고기",
  "제주 감귤(귤)" → "귤")
- 같은 재료가 포장 단위만 다르게 여러 줄로 나오면 한 항목으로 합쳐줘

category(카테고리)는 아래 목록 중 가장 적합한 하나를 선택해줘. 목록에 없으면 "기타"로 표시해줘.
${KNOWN_CATEGORIES.join(", ")}

각 항목은 재료명(name), 카테고리(category)를 포함해야 해.
JSON 배열만 출력해줘.

예시:
"[속초해품] 실속형 백명란 330g" → {"name": "백명란", "category": "수산물"}
"계란 1판" → {"name": "계란", "category": "난류"}
"국내산 신선 돼지 앞다리살 800g" → {"name": "돼지고기", "category": "육류"}`;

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
