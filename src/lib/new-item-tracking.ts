const STORAGE_PREFIX = "fridgey:lastViewed:";

// 처음 보는 탭이면 "지금까지는 다 확인함"으로 간주해 기존 재료가 갑자기
// 전부 N으로 표시되는 것을 방지한다.
export function getLastViewed(tab: string): number {
  if (typeof window === "undefined") return Date.now();

  const stored = localStorage.getItem(STORAGE_PREFIX + tab);
  if (stored) return Number(stored);

  const now = Date.now();
  localStorage.setItem(STORAGE_PREFIX + tab, String(now));
  return now;
}

export function markTabViewed(tab: string): number {
  const now = Date.now();
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_PREFIX + tab, String(now));
  }
  return now;
}
