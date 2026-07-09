"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "마이 프릿지", iconSrc: "/nav-fridge-icon.png" },
  { href: "/upload", label: "재료 추가", icon: "🛒" },
  { href: "/recipes", label: "레시피", icon: "🍳" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-10 border-t border-zinc-200 bg-white/95 backdrop-blur">
      <ul className="mx-auto flex max-w-md items-stretch justify-between">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2 text-xs transition-colors hover:bg-zinc-50 ${
                  isActive ? "text-green-600 font-medium" : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                <span
                  className={`flex h-6 items-center justify-center transition-[filter] ${
                    isActive ? "" : "grayscale"
                  }`}
                >
                  {item.iconSrc ? (
                    <Image src={item.iconSrc} alt="" width={20} height={24} />
                  ) : (
                    <span className="text-xl leading-none">{item.icon}</span>
                  )}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
