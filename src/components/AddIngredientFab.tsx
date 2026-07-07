import Link from "next/link";

export default function AddIngredientFab() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20">
      <div className="mx-auto flex max-w-md justify-end px-4">
        <Link
          href="/ingredients/new"
          aria-label="재료 직접 추가"
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-600 text-2xl text-white shadow-lg transition-colors hover:bg-green-700"
        >
          +
        </Link>
      </div>
    </div>
  );
}
