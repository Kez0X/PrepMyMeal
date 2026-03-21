import { SetupCoupleForm } from "@/components/shared/SetupCoupleForm";
import { BlobBackground } from "@/components/shared/BlobBackground";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function SetupCouplePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/signin");

  // Déjà dans un couple → rediriger
  const { data: member } = await supabase
    .from("couple_members")
    .select("couple_id")
    .eq("user_id", user.id)
    .single();

  if (member) redirect("/calendar");

  const { code } = await searchParams;
  const initialCode = typeof code === "string" ? code.toUpperCase() : undefined;

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#fef9f0" }}>
      <BlobBackground />
      <div
        className="relative rounded-3xl shadow-xl p-8 w-full max-w-md border border-white/60"
        style={{ background: "rgba(255,255,255,0.75)", backdropFilter: "blur(20px)" }}
      >
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">💑</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Créer ou rejoindre un couple
          </h1>
          <p className="text-gray-500 text-sm">
            Connectez votre compte avec votre partenaire pour partager repas et sorties
          </p>
        </div>
        <SetupCoupleForm userId={user.id} initialCode={initialCode} />
      </div>
    </div>
  );
}
