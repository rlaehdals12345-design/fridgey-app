import type { SupabaseClient, User } from "@supabase/supabase-js";

// 로그인 UI 없이 브라우저별로 익명 세션을 발급/재사용한다.
// Supabase 대시보드에서 Authentication → Anonymous Sign-Ins가 켜져 있어야 동작한다.
export async function ensureAnonymousSession(supabase: SupabaseClient): Promise<User> {
  const { data } = await supabase.auth.getUser();
  if (data.user) return data.user;

  const { data: signInData, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  if (!signInData.user) throw new Error("익명 로그인에 실패했습니다.");

  return signInData.user;
}
