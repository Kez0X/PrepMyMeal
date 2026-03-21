import { createClient } from "@/lib/supabase/server";
import { MealsClient } from "@/components/meals/MealsClient";
import { redirect } from "next/navigation";

export default async function MealsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin");

  const { data: members } = await supabase
    .from("couple_members")
    .select("user_id, joined_at")
    .order("joined_at", { ascending: true });

  // Le premier membre est celui qui a créé le couple (couleur bleue)
  const firstMemberId = members?.[0]?.user_id ?? null;
  const partnerFirstJoined = firstMemberId !== null && firstMemberId !== user.id;

  return (
    <MealsClient
      userId={user.id}
      partnerFirstJoined={partnerFirstJoined}
    />
  );
}
