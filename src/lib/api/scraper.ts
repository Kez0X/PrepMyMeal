import * as cheerio from "cheerio";
import type { ImportedRecipe, IngredientInput } from "@/types";

// Schéma JSON-LD Recipe (schema.org)
interface RecipeJsonLd {
  "@type": string | string[];
  name?: string;
  description?: string;
  recipeIngredient?: string[];
  recipeInstructions?: string | { text?: string; "@type"?: string }[];
  image?: string | { url?: string } | string[];
  thumbnailUrl?: string;
}

function findRecipeJsonLd(html: string): RecipeJsonLd | null {
  const $ = cheerio.load(html);
  let found: RecipeJsonLd | null = null;

  $('script[type="application/ld+json"]').each((_, el) => {
    if (found) return;
    try {
      const raw = $(el).html();
      if (!raw) return;
      const json = JSON.parse(raw);

      // Peut être un objet ou un tableau
      const items = Array.isArray(json) ? json : [json];
      for (const item of items) {
        // Peut être imbriqué dans @graph
        if (item["@graph"]) {
          const graphItem = item["@graph"].find((g: RecipeJsonLd) => {
            const t = g["@type"];
            return t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"));
          });
          if (graphItem) { found = graphItem; return; }
        }
        const type = item["@type"];
        if (type === "Recipe" || (Array.isArray(type) && type.includes("Recipe"))) {
          found = item;
          return;
        }
      }
    } catch {
      // JSON invalide, ignorer
    }
  });

  return found;
}

function extractInstructionsText(
  instructions: RecipeJsonLd["recipeInstructions"]
): string {
  if (!instructions) return "";
  if (typeof instructions === "string") return instructions;
  return instructions
    .map((step) => (typeof step === "string" ? step : step.text || ""))
    .filter(Boolean)
    .join("\n\n");
}

function extractImageUrl(
  image: RecipeJsonLd["image"] | string | null | undefined
): string | null {
  if (!image) return null;
  if (typeof image === "string") return image;
  if (Array.isArray(image)) {
    const first = image[0];
    if (!first) return null;
    return typeof first === "string" ? first : (first as { url?: string }).url || null;
  }
  return (image as { url?: string }).url || null;
}

function parseIngredients(raw: string[]): IngredientInput[] {
  return raw.map((line, i) => ({
    name: line.trim(),
    quantity: "",
    unit: "",
    order_index: i,
  }));
}

// Scraper principal : JSON-LD d'abord, Cheerio en fallback
export async function scrapeRecipe(url: string): Promise<ImportedRecipe> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let html = "";
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    html = await res.text();
  } finally {
    clearTimeout(timeout);
  }

  // Stratégie 1 : JSON-LD
  const jsonLd = findRecipeJsonLd(html);
  if (jsonLd) {
    return {
      name: jsonLd.name || "",
      description: jsonLd.description || "",
      recipe: extractInstructionsText(jsonLd.recipeInstructions),
      ingredients: parseIngredients(jsonLd.recipeIngredient || []),
      image_url: extractImageUrl(jsonLd.image ?? jsonLd.thumbnailUrl ?? null),
      source_url: url,
    };
  }

  // Stratégie 2 : Cheerio fallback
  const $ = cheerio.load(html);

  // Nom
  const name =
    $('h1[class*="recipe"], h1[class*="title"], h1[itemprop="name"]').first().text().trim() ||
    $("h1").first().text().trim() ||
    $("title").text().replace(/[|\-–].*$/, "").trim();

  // Description
  const description =
    $('[itemprop="description"], [class*="recipe-desc"], meta[name="description"]')
      .first()
      .attr("content") ||
    $('[itemprop="description"], [class*="recipe-desc"]').first().text().trim();

  // Ingrédients
  const rawIngredients: string[] = [];
  $('[class*="ingredient"] li, [itemprop="recipeIngredient"]').each((_, el) => {
    const text = $(el).text().trim();
    if (text) rawIngredients.push(text);
  });

  // Image
  const imageUrl =
    $('img[class*="recipe"], [class*="recipe"] img').first().attr("src") ||
    $('meta[property="og:image"]').attr("content") ||
    null;

  return {
    name,
    description: typeof description === "string" ? description : "",
    recipe: "",
    ingredients: parseIngredients(rawIngredients),
    image_url: imageUrl || null,
    source_url: url,
  };
}
