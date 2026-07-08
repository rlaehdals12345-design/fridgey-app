import {
  ApiError,
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";

// 순서대로 시도할 모델 목록. 앞 모델이 429(rate limit)를 반환하면
// 자동으로 다음 모델로 폴백한다. 순서/목록 변경은 이 배열만 수정하면 된다.
export const GEMINI_MODEL_FALLBACK_CHAIN = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3.1-flash-lite-preview",
];

export function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY가 설정되지 않았습니다.");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

// 폴백 체인의 모든 모델이 429로 실패했을 때 던지는 에러.
// 라우트는 이 에러를 잡아 원본 에러를 노출하지 않고 안내 문구만 보여준다.
export class GeminiUnavailableError extends Error {
  constructor() {
    super("지금은 요청이 많아 잠시 후 다시 시도해주세요.");
    this.name = "GeminiUnavailableError";
  }
}

function isRateLimitError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 429;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateContentWithFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, "model">,
): Promise<GenerateContentResponse> {
  for (let i = 0; i < GEMINI_MODEL_FALLBACK_CHAIN.length; i++) {
    const model = GEMINI_MODEL_FALLBACK_CHAIN[i];

    try {
      const response = await ai.models.generateContent({ ...params, model });
      console.log(`[gemini] 응답 성공 (model: ${model})`);
      return response;
    } catch (error) {
      if (!isRateLimitError(error)) {
        throw error;
      }

      const isLastModel = i === GEMINI_MODEL_FALLBACK_CHAIN.length - 1;
      console.warn(
        `[gemini] ${model} 요청 한도 초과(429)${isLastModel ? "" : " — 다음 모델로 재시도"}`,
      );

      if (!isLastModel) {
        await sleep(1000 * 2 ** i); // 1s, 2s, ...
      }
    }
  }

  throw new GeminiUnavailableError();
}
