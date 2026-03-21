import type { Ingredient } from "@/types";

export interface AggregatedIngredient {
  name: string;
  quantities: string[];
  displayQuantity: string;
}

// Normalise un nom d'ingrédient pour le regroupement
function normalizeIngredientName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // supprimer les accents
    .replace(/\(.*?\)/g, "") // supprimer les parenthèses
    .trim();
}

// Agrège les ingrédients de plusieurs repas en une liste de courses
export function aggregateIngredients(
  ingredients: Ingredient[]
): AggregatedIngredient[] {
  const map = new Map<string, AggregatedIngredient>();

  for (const ing of ingredients) {
    const key = normalizeIngredientName(ing.name);
    const quantityStr = [ing.quantity, ing.unit]
      .filter(Boolean)
      .join(" ")
      .trim();

    if (map.has(key)) {
      const existing = map.get(key)!;
      if (quantityStr && !existing.quantities.includes(quantityStr)) {
        existing.quantities.push(quantityStr);
        existing.displayQuantity = existing.quantities.join(" + ");
      }
    } else {
      map.set(key, {
        name: ing.name, // garder le nom d'origine (avec accents)
        quantities: quantityStr ? [quantityStr] : [],
        displayQuantity: quantityStr,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.name.localeCompare(b.name, "fr")
  );
}
