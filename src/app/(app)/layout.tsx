import { Navbar } from "@/components/shared/Navbar";
import { BlobBackground } from "@/components/shared/BlobBackground";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/signin");

  const [{ data: profile }, { data: coupleMembers }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("couple_members")
      .select("user_id, couple_id, profile:profiles(display_name, avatar_url)")
      .order("joined_at", { ascending: true }),
  ]);

  const coupleId = coupleMembers?.find((m) => m.user_id === user.id)?.couple_id ?? null;
  const partnerMember = coupleMembers?.find((m) => m.user_id !== user.id);
  const partnerId = partnerMember?.user_id ?? null;
  const rawProfile = partnerMember?.profile as unknown as { display_name: string; avatar_url: string | null } | null | undefined;
  const partnerProfile = rawProfile ?? null;

  return (
    <>
      <BlobBackground />
      <Navbar
        profile={profile}
        userId={user.id}
        coupleId={coupleId}
        partnerId={partnerId}
        partnerProfile={partnerProfile}
      />
      <main className="pt-14 min-h-screen">{children}</main>
    </>
  );
}
