"use client";

import { useEffect, useState } from "react";

// public/fridgey-logo.png는 1254x1254 정사각형 이미지.
// 냉장고 아이콘과 "Fridgey" 텍스트 사이의 여백 중앙(y≈925px)을 기준으로
// 이미지를 자르지 않고 CSS background-position만으로 나눠서 보여준다.
const LOGO_NATURAL_SIZE = 1254;
const SPLIT_Y = 925;

const LOGO_DISPLAY_SIZE = 168;
const TOP_HEIGHT = (LOGO_DISPLAY_SIZE * SPLIT_Y) / LOGO_NATURAL_SIZE;
const BOTTOM_HEIGHT = LOGO_DISPLAY_SIZE - TOP_HEIGHT;

export const SPLASH_DURATION_MS = 3000;

export default function SplashScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const sharedBackgroundStyle = {
    backgroundImage: "url(/fridgey-logo.png)",
    backgroundSize: `${LOGO_DISPLAY_SIZE}px ${LOGO_DISPLAY_SIZE}px`,
    backgroundRepeat: "no-repeat",
    width: LOGO_DISPLAY_SIZE,
  };

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white">
      {/* 냉장고 아이콘: 처음부터 그대로 표시 */}
      <div
        style={{
          ...sharedBackgroundStyle,
          height: TOP_HEIGHT,
          backgroundPosition: "top",
        }}
      />
      {/* Fridgey 텍스트: 아래에서 올라오며 흐릿한 상태에서 선명해짐 */}
      <div
        className="splash-text"
        style={{
          ...sharedBackgroundStyle,
          height: BOTTOM_HEIGHT,
          backgroundPosition: "bottom",
        }}
      />
    </div>
  );
}
