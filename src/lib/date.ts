export function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);

  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getDdayLabel(expiryDate: string): string {
  const diffDays = getDaysUntil(expiryDate);

  if (diffDays === 0) return "D-DAY";
  if (diffDays > 0) return `D-${diffDays}`;
  return `D+${Math.abs(diffDays)}`;
}

export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

// 구매일→유통기한 간 실제 보관일수 (신선/창고 재료 분류의 폴백 신호로 사용)
export function getDateDiffDays(fromDateStr: string, toDateStr: string): number {
  const from = new Date(fromDateStr);
  from.setHours(0, 0, 0, 0);

  const to = new Date(toDateStr);
  to.setHours(0, 0, 0, 0);

  return Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}
