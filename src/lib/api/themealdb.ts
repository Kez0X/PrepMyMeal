import type { TheMealDBMeal, Meal, Ingredient } from "@/types";
import { getCurrentSeason, SEASON_CATEGORIES } from "@/lib/utils/season";

const BASE_URL = "https://www.themealdb.com/api/json/v1/1";

// Récupérer un repas aléatoire depuis TheMealDB
async function getRandomMeal(): Promise<TheMealDBMeal | null> {
  const res = await fetch(`${BASE_URL}/random.php`, { cache: "no-store" });
  if (!res.ok) return null;
  const data = await res.json();
  return data.meals?.[0] ?? null;
}

// Récupérer des repas par catégorie
async function getMealsByCategory(
  category: string
): Promise<TheMealDBMeal[]> {
  const res = await fetch(`${BASE_URL}/filter.php?c=${category}`, {
    next: { revalidate: 3600 },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.meals ?? [];
}

// Récupérer les détails d'un repas par ID
async function getMealById(id: string): Promise<TheMealDBMeal | null> {
  const res = await fetch(`${BASE_URL}/lookup.php?i=${id}`, {
    next: { revalidate: 86400 },
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.meals?.[0] ?? null;
}

// Extraire les ingrédients d'un repas TheMealDB (format étrange: strIngredient1..20)
export function extractIngredients(
  meal: TheMealDBMeal
): Omit<Ingredient, "id" | "meal_id">[] {
  const ingredients: Omit<Ingredient, "id" | "meal_id">[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (name && name.trim()) {
      ingredients.push({
        name: name.trim(),
        quantity: measure?.trim() || null,
        unit: null,
        order_index: i - 1,
      });
    }
  }
  return ingredients;
}

// Convertir un repas TheMealDB en format Meal partiel
export function theMealToMeal(
  apiMeal: TheMealDBMeal,
  coupleId: string,
  createdBy: string
): Omit<Meal, "id" | "created_at"> {
  return {
    couple_id: coupleId,
    created_by: createdBy,
    is_api_proposal: true,
    api_meal_id: apiMeal.idMeal,
    name: apiMeal.strMeal,
    description: apiMeal.strCategory
      ? `Cuisine ${apiMeal.strArea || ""} • ${apiMeal.strCategory}`
      : null,
    recipe: apiMeal.strInstructions,
    image_url: apiMeal.strMealThumb,
    external_url: apiMeal.strSource || apiMeal.strYoutube || null,
  };
}

// Récupérer 10 repas de saison aléatoires
export async function fetchDailyProposals(
  coupleId: string,
  userId: string
): Promise<{ meal: Omit<Meal, "id" | "created_at">; ingredients: Omit<Ingredient, "id" | "meal_id">[] }[]> {
  const season = getCurrentSeason();
  const categories = SEASON_CATEGORIES[season];

  // Mélanger les catégories et prendre des repas de chacune
  const shuffledCategories = [...categories].sort(() => Math.random() - 0.5);
  const results: { meal: Omit<Meal, "id" | "created_at">; ingredients: Omit<Ingredient, "id" | "meal_id">[] }[] = [];

  const seen = new Set<string>();

  for (const category of shuffledCategories) {
    if (results.length >= 10) break;

    const meals = await getMealsByCategory(category);
    const shuffled = meals.sort(() => Math.random() - 0.5).slice(0, 3);

    for (const m of shuffled) {
      if (results.length >= 10 || seen.has(m.idMeal)) continue;
      const details = await getMealById(m.idMeal);
      if (!details) continue;
      seen.add(m.idMeal);
      results.push({
        meal: theMealToMeal(details, coupleId, userId),
        ingredients: extractIngredients(details),
      });
    }
  }

  // Compléter avec des repas aléatoires si nécessaire
  while (results.length < 10) {
    const random = await getRandomMeal();
    if (!random || seen.has(random.idMeal)) continue;
    seen.add(random.idMeal);
    results.push({
      meal: theMealToMeal(random, coupleId, userId),
      ingredients: extractIngredients(random),
    });
  }

  return results.slice(0, 10);
}
