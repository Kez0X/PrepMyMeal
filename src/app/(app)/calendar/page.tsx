import { createClient } from "@/lib/supabase/server";
import { CalendarClient } from "@/components/calendar/CalendarClient";
import { redirect } from "next/navigation";

export default async function CalendarPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin");

  const { data: members } = await supabase
    .from("couple_members")
    .select("user_id, joined_at")
    .order("joined_at", { ascending: true });

  const firstMemberId = members?.[0]?.user_id ?? null;

  return (
    <CalendarClient
      userId={user.id}
      firstMemberId={firstMemberId}
    />
  );
}
