import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const url = new URL(request.url);
  const from = url.searchParams.get("from"); // "YYYY-MM-DD"
  const to = url.searchParams.get("to");

  let query = supabase
    .from("calendar_events")
    .select(`
      *,
      meal:meals(*, ingredients(*)),
      activity:activities(*),
      creator:profiles!calendar_events_created_by_fkey(id,display_name,avatar_url)
    `)
    .order("event_date", { ascending: true });

  if (from) query = query.gte("event_date", from);
  if (to) query = query.lte("event_date", to);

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
  const { data, error } = await supabase
    .from("calendar_events")
    .insert({ ...body, couple_id: member.couple_id, created_by: user.id })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
