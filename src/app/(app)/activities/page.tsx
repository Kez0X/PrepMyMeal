import { createClient } from "@/lib/supabase/server";
import { ActivitiesClient } from "@/components/activities/ActivitiesClient";
import { redirect } from "next/navigation";

export default async function ActivitiesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin");

  const { data: members } = await supabase
    .from("couple_members")
    .select("user_id, joined_at")
    .order("joined_at", { ascending: true });

  const firstMemberId = members?.[0]?.user_id ?? null;
  const partnerFirstJoined = firstMemberId !== null && firstMemberId !== user.id;

  return (
    <ActivitiesClient
      userId={user.id}
      partnerFirstJoined={partnerFirstJoined}
    />
  );
}
