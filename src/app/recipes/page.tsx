"use client";

import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/client";
import { computeIngredientStatus } from "@/lib/ingredient-status";

type Recipe = {
  name: string;
  matchRate: number;
  haveIngredients: string[];
  missingIngredients: string[];
  steps: string[];
};

function youtubeSearchUrl(recipeName: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${recipeName} 레시피`,
  )}`;
}

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRecommend() {
    setIsLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: fetchError } = await supabase
        .from("ingredients")
        .select("name, expected_expiry_date");

      if (fetchError) throw fetchError;

      if (!data || data.length === 0) {
        throw new Error("냉장고에 재료가 없어요. 먼저 재료를 추가해주세요.");
      }

      const inventory = data.map((item) => ({
        name: item.name,
        status: computeIngredientStatus(item.expected_expiry_date),
      }));

      const response = await fetch("/api/recipes/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inventory }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "레시피 추천에 실패했습니다.");
      }

      setRecipes(result.recipes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "레시피 추천에 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col">
      <PageHeader title="🍳 레시피 추천" description="유통기한 임박 재료를 우선 활용해요" />

      <div className="p-4">
        <button
          type="button"
          onClick={handleRecommend}
          disabled={isLoading}
          className="w-full rounded-md bg-green-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-zinc-300 disabled:hover:bg-zinc-300"
        >
          {isLoading ? "AI가 레시피를 찾고 있어요..." : "냉장고 재료로 레시피 추천받기"}
        </button>
        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
      </div>

      {recipes && (
        <ul className="flex flex-col gap-3 px-4 pb-4">
          {recipes.map((recipe, index) => (
            <li key={index} className="rounded-md border border-zinc-200 p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-medium text-zinc-900">{recipe.name}</h2>
                <span className="text-xs text-green-600">재료 매칭률 {recipe.matchRate}%</span>
              </div>

              <p className="mt-2 text-sm text-zinc-600">
                보유: {recipe.haveIngredients.join(", ")}
                {recipe.missingIngredients.length > 0 &&
                  ` · 미보유: ${recipe.missingIngredients.join(", ")}`}
              </p>

              <ol className="mt-2 list-decimal space-y-0.5 pl-4 text-sm text-zinc-600">
                {recipe.steps.map((step, stepIndex) => (
                  <li key={stepIndex}>{step}</li>
                ))}
              </ol>

              <a
                href={youtubeSearchUrl(recipe.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 rounded-md bg-red-500 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-red-600"
              >
                🎬 만드는 영상 보기
              </a>
            </li>
          ))}

          {recipes.length === 0 && (
            <p className="text-center text-sm text-zinc-400">추천할 레시피를 찾지 못했어요.</p>
          )}
        </ul>
      )}
    </div>
  );
}
