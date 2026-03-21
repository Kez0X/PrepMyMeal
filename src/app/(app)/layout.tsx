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

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (
    <>
      <BlobBackground />
      <Navbar profile={profile} />
      <main className="pt-14 min-h-screen">{children}</main>
    </>
  );
}
