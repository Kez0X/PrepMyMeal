"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Users, Plus, LogIn } from "lucide-react";

interface SetupCoupleFormProps {
  userId: string;
  initialCode?: string;
}

function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

export function SetupCoupleForm({ userId, initialCode }: SetupCoupleFormProps) {
  const [mode, setMode] = useState<"choose" | "create" | "join">(initialCode ? "join" : "choose");
  const [inviteCode, setInviteCode] = useState(initialCode ?? "");
  const [generatedCode, setGeneratedCode] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleCreate() {
    setLoading(true);
    const code = generateInviteCode();

    const { error } = await supabase.rpc("create_couple", {
      p_invite_code: code,
    });

    if (error) {
      toast.error("Erreur lors de la création du couple");
      setLoading(false);
      return;
    }

    setGeneratedCode(code);
    setLoading(false);
  }

  async function handleJoin() {
    if (!inviteCode.trim()) return;
    setLoading(true);

    const { error } = await supabase.rpc("join_couple", {
      p_invite_code: inviteCode.trim(),
    });

    if (error) {
      toast.error(
        error.message.includes("complet") || error.message.includes("2 membres")
          ? "Ce couple est déjà complet"
          : error.message.includes("invalide")
          ? "Code invalide ou introuvable"
          : "Erreur lors de l'inscription"
      );
      setLoading(false);
      return;
    }

    toast.success("Vous avez rejoint le couple !");
    router.push("/calendar");
    router.refresh();
  }

  if (generatedCode) {
    return (
      <div className="text-center space-y-6">
        <div className="bg-emerald-50 rounded-xl p-6">
          <p className="text-sm text-gray-600 mb-2">Votre code d&apos;invitation :</p>
          <p className="text-3xl font-bold font-mono text-emerald-700 tracking-widest">
            {generatedCode}
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Partagez ce code avec votre partenaire pour qu&apos;il/elle vous rejoigne
          </p>
        </div>
        <button
          onClick={() => { router.push("/calendar"); router.refresh(); }}
          className="w-full bg-emerald-600 text-white rounded-xl py-3 font-medium hover:bg-emerald-700 transition-colors"
        >
          Continuer vers l&apos;app
        </button>
      </div>
    );
  }

  if (mode === "choose") {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setMode("create")}
          className="w-full flex items-center gap-3 border-2 border-emerald-200 rounded-xl p-4 hover:bg-emerald-50 hover:border-emerald-400 transition-all text-left"
        >
          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
            <Plus size={20} className="text-emerald-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">Créer un couple</p>
            <p className="text-xs text-gray-500">Générer un code à partager</p>
          </div>
        </button>
        <button
          onClick={() => setMode("join")}
          className="w-full flex items-center gap-3 border-2 border-blue-200 rounded-xl p-4 hover:bg-blue-50 hover:border-blue-400 transition-all text-left"
        >
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <LogIn size={20} className="text-blue-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">Rejoindre un couple</p>
            <p className="text-xs text-gray-500">Entrer le code de votre partenaire</p>
          </div>
        </button>
      </div>
    );
  }

  if (mode === "create") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-gray-600 mb-4">
          <Users size={20} />
          <span className="font-medium">Créer votre couple</span>
        </div>
        <p className="text-sm text-gray-500">
          Un code d&apos;invitation sera généré. Partagez-le avec votre partenaire pour qu&apos;il/elle rejoigne votre espace commun.
        </p>
        <button
          onClick={handleCreate}
          disabled={loading}
          className="w-full bg-emerald-600 text-white rounded-xl py-3 font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
        >
          {loading ? "Création..." : "Créer le couple"}
        </button>
        <button
          onClick={() => setMode("choose")}
          className="w-full text-gray-500 text-sm hover:text-gray-700"
        >
          Retour
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-gray-600 mb-4">
        <LogIn size={20} />
        <span className="font-medium">Rejoindre un couple</span>
      </div>
      <input
        type="text"
        value={inviteCode}
        onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
        placeholder="CODE123"
        maxLength={8}
        className="w-full border border-gray-300 rounded-xl px-4 py-3 text-center font-mono text-xl tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />
      <button
        onClick={handleJoin}
        disabled={loading || !inviteCode.trim()}
        className="w-full bg-blue-600 text-white rounded-xl py-3 font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
      >
        {loading ? "Vérification..." : "Rejoindre"}
      </button>
      <button
        onClick={() => setMode("choose")}
        className="w-full text-gray-500 text-sm hover:text-gray-700"
      >
        Retour
      </button>
    </div>
  );
}
