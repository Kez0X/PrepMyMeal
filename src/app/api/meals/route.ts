import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const url = new URL(request.url);
  const source = url.searchParams.get("source"); // "api" | "user" | null

  let query = supabase
    .from("meals")
    .select("*, ingredients(*), creator:profiles!meals_created_by_fkey(id,display_name,avatar_url)")
    .order("created_at", { ascending: false });

  if (source === "api") {
    query = query.eq("is_api_proposal", true);
  } else if (source === "user") {
    query = query.eq("is_api_proposal", false);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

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
  const { ingredients, ...mealData } = body;

  const { data: meal, error: mealError } = await supabase
    .from("meals")
    .insert({ ...mealData, couple_id: member.couple_id, created_by: user.id })
    .select()
    .single();

  if (mealError) return NextResponse.json({ error: mealError.message }, { status: 500 });

  if (ingredients && ingredients.length > 0) {
    const { error: ingError } = await supabase.from("ingredients").insert(
      ingredients.map((ing: { name: string; quantity: string; unit: string; order_index: number }) => ({
        ...ing,
        meal_id: meal.id,
      }))
    );
    if (ingError) return NextResponse.json({ error: ingError.message }, { status: 500 });
  }

  return NextResponse.json(meal, { status: 201 });
}
