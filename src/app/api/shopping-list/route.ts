import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { aggregateIngredients } from "@/lib/utils/shopping";
import type { Ingredient } from "@/types";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");

  if (!from || !to) {
    return NextResponse.json({ error: "Paramètres from et to requis" }, { status: 400 });
  }

  // Récupérer les événements repas de la plage
  const { data: events, error } = await supabase
    .from("calendar_events")
    .select("meal:meals(*, ingredients(*))")
    .gte("event_date", from)
    .lte("event_date", to)
    .not("meal_id", "is", null);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Extraire tous les ingrédients
  const allIngredients: Ingredient[] = [];
  for (const event of events ?? []) {
    const meal = event.meal as { ingredients?: Ingredient[] } | null;
    if (meal?.ingredients) {
      allIngredients.push(...meal.ingredients);
    }
  }

  const aggregated = aggregateIngredients(allIngredients);
  return NextResponse.json(aggregated);
}

// Sauvegarder le statut coché d'un item
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { data: member } = await supabase
    .from("couple_members")
    .select("couple_id")
    .eq("user_id", user.id)
    .single();
  if (!member) return NextResponse.json({ error: "Pas de couple" }, { status: 400 });

  const body = await request.json();
  const { data, error } = await supabase
    .from("shopping_list_items")
    .upsert({ ...body, couple_id: member.couple_id })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
