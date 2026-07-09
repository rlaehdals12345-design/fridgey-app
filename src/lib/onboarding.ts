const ONBOARDING_STORAGE_KEY = "fridgey_onboarded";

export function isOnboarded(): boolean {
  return localStorage.getItem(ONBOARDING_STORAGE_KEY) === "true";
}

export function markOnboarded(): void {
  localStorage.setItem(ONBOARDING_STORAGE_KEY, "true");
}
