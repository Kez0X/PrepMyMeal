import { createClient } from "@/lib/supabase/server";
import { ProfileClient } from "@/components/shared/ProfileClient";
import { redirect } from "next/navigation";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const { data: members } = await supabase
    .from("couple_members")
    .select("user_id, joined_at, profile:profiles(id,display_name,avatar_url,email)")
    .order("joined_at", { ascending: true });

  const partner = members?.find((m) => m.user_id !== user.id)?.profile ?? null;
  const couple = members?.[0] ? await supabase
    .from("couple_members")
    .select("couple_id")
    .eq("user_id", user.id)
    .single()
    .then(({ data }) => data) : null;

  let inviteCode: string | null = null;
  if (couple?.couple_id && !partner) {
    const { data: coupleData } = await supabase
      .from("couples")
      .select("invite_code")
      .eq("id", couple.couple_id)
      .single();
    inviteCode = coupleData?.invite_code ?? null;
  }

  return (
    <ProfileClient
      profile={profile}
      partner={partner as { id: string; display_name: string; avatar_url: string | null; email: string } | null}
      userId={user.id}
      inviteCode={inviteCode}
      hasCouple={!!couple}
    />
  );
}
