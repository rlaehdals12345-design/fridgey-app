"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { ensureAnonymousSession } from "@/lib/supabase/session";

// 로그인 UI 없이, 방문 시점에 브라우저별 익명 세션을 미리 확보해둔다.
export default function AuthBootstrap() {
  useEffect(() => {
    ensureAnonymousSession(createClient()).catch((error) => {
      console.error("익명 로그인 초기화 실패:", error);
    });
  }, []);

  return null;
}
