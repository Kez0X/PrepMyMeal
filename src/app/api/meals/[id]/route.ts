import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { data, error } = await supabase
    .from("meals")
    .select("*, ingredients(*), creator:profiles!meals_created_by_fkey(id,display_name,avatar_url)")
    .eq("id", id)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await request.json();
  const { ingredients, ...mealData } = body;

  const { data: meal, error: mealError } = await supabase
    .from("meals")
    .update(mealData)
    .eq("id", id)
    .select()
    .single();

  if (mealError) return NextResponse.json({ error: mealError.message }, { status: 500 });

  if (ingredients !== undefined) {
    await supabase.from("ingredients").delete().eq("meal_id", id);
    if (ingredients.length > 0) {
      await supabase.from("ingredients").insert(
        ingredients.map((ing: { name: string; quantity: string; unit: string; order_index: number }) => ({
          ...ing,
          meal_id: id,
        }))
      );
    }
  }

  return NextResponse.json(meal);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { error } = await supabase.from("meals").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
