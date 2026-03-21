import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { scrapeRecipe } from "@/lib/api/scraper";

export const maxDuration = 15;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { url } = await request.json();
  if (!url) return NextResponse.json({ error: "URL manquante" }, { status: 400 });

  try {
    const recipe = await scrapeRecipe(url);
    return NextResponse.json(recipe);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Impossible d'importer cette recette" },
      { status: 422 }
    );
  }
}
