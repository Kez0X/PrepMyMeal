// Saisons basées sur le mois (hémisphère nord)
export type Season = "winter" | "spring" | "summer" | "fall";

export function getCurrentSeason(date = new Date()): Season {
  const month = date.getMonth() + 1; // 1-12
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "fall";
  return "winter";
}

// Tags TheMealDB par saison (catégories de repas)
export const SEASON_CATEGORIES: Record<Season, string[]> = {
  winter: ["Beef", "Lamb", "Pork", "Pasta", "Side"],
  spring: ["Chicken", "Vegetarian", "Seafood", "Salad"],
  summer: ["Seafood", "Vegetarian", "Salad", "Chicken"],
  fall: ["Beef", "Pasta", "Pork", "Vegetarian", "Chicken"],
};
