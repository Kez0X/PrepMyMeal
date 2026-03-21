import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { fetchDailyProposals } from "@/lib/api/themealdb";

export const maxDuration = 30;

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { data: member } = await supabase
    .from("couple_members")
    .select("couple_id")
    .eq("user_id", user.id)
    .single();
  if (!member) return NextResponse.json({ error: "Pas de couple" }, { status: 400 });

  const today = new Date().toISOString().split("T")[0];
  const refresh = new URL(request.url).searchParams.get("refresh") === "true";

  // Si refresh demandé, supprimer les propositions du jour
  if (refresh) {
    await supabase
      .from("daily_api_proposals")
      .delete()
      .eq("couple_id", member.couple_id)
      .eq("proposed_date", today);
  }

  // Vérifier si des propositions existent déjà aujourd'hui
  const { data: existing } = await supabase
    .from("daily_api_proposals")
    .select("meal_id, meals(*, ingredients(*))")
    .eq("couple_id", member.couple_id)
    .eq("proposed_date", today);

  if (!refresh && existing && existing.length >= 10) {
    return NextResponse.json(existing.map((p) => p.meals));
  }

  // Fetcher de nouveaux repas depuis TheMealDB
  const proposals = await fetchDailyProposals(member.couple_id, user.id);
  const savedMeals = [];

  for (const { meal, ingredients } of proposals) {
    // Éviter les doublons (même api_meal_id pour ce couple)
    if (meal.api_meal_id) {
      const { data: exists } = await supabase
        .from("meals")
        .select("id")
        .eq("couple_id", member.couple_id)
        .eq("api_meal_id", meal.api_meal_id)
        .single();
      if (exists) {
        savedMeals.push(exists);
        await supabase.from("daily_api_proposals").upsert({
          couple_id: member.couple_id,
          meal_id: exists.id,
          proposed_date: today,
        });
        continue;
      }
    }

    const { data: savedMeal, error } = await supabase
      .from("meals")
      .insert(meal)
      .select()
      .single();

    if (error || !savedMeal) continue;

    if (ingredients.length > 0) {
      await supabase.from("ingredients").insert(
        ingredients.map((ing) => ({ ...ing, meal_id: savedMeal.id }))
      );
    }

    await supabase.from("daily_api_proposals").upsert({
      couple_id: member.couple_id,
      meal_id: savedMeal.id,
      proposed_date: today,
    });

    savedMeals.push(savedMeal);
  }

  // Récupérer avec les ingrédients
  const { data: fullMeals } = await supabase
    .from("meals")
    .select("*, ingredients(*)")
    .in("id", savedMeals.map((m) => m.id));

  return NextResponse.json(fullMeals ?? []);
}
