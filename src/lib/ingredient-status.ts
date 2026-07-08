import { getDaysUntil } from "@/lib/date";

export type IngredientStatus = "fresh" | "expiring_soon" | "expired" | "consumed";

// 예상 소비기한 기준으로 상태를 동적으로 계산 (DB에 저장된 status 값은 신뢰하지 않음)
export function computeIngredientStatus(
  expiryDate: string,
  thresholdDays = 3,
): IngredientStatus {
  const diffDays = getDaysUntil(expiryDate);
  if (diffDays < 0) return "expired";
  if (diffDays <= thresholdDays) return "expiring_soon";
  return "fresh";
}

export const STATUS_LABEL: Record<IngredientStatus, string> = {
  fresh: "신선",
  expiring_soon: "임박",
  expired: "만료",
  consumed: "소비완료",
};

export const STATUS_BADGE_CLASS: Record<IngredientStatus, string> = {
  fresh: "bg-green-100 text-green-700",
  expiring_soon: "bg-orange-100 text-orange-700",
  expired: "bg-red-100 text-red-700",
  consumed: "bg-zinc-100 text-zinc-500",
};

export const STATUS_CARD_BORDER_CLASS: Record<IngredientStatus, string> = {
  fresh: "border-l-4 border-green-700/60",
  expiring_soon: "border-l-4 border-orange-400",
  expired: "border-l-4 border-red-400",
  consumed: "border-l-4 border-zinc-300",
};

// 홈 화면 카드 정렬 우선순위: 만료 → 임박 → 신선 → 소비완료
export const STATUS_SORT_PRIORITY: Record<IngredientStatus, number> = {
  expired: 0,
  expiring_soon: 1,
  fresh: 2,
  consumed: 3,
};
