"use client";

import { useState } from "react";
import type { Profile } from "@/types";
import { ImageUpload } from "./ImageUpload";
import { SetupCoupleForm } from "./SetupCoupleForm";
import { UserCircle, Users, Copy, Check, Link } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";

interface ProfileClientProps {
  profile: Profile | null;
  partner: { id: string; display_name: string; avatar_url: string | null; email: string } | null;
  userId: string;
  inviteCode: string | null;
  hasCouple: boolean;
}

export function ProfileClient({ profile, partner, userId, inviteCode, hasCouple }: ProfileClientProps) {
  const [name, setName] = useState(profile?.display_name ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url ?? null);
  const [loading, setLoading] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  async function handleSave() {
    if (!name.trim()) {
      toast.error("Le nom est obligatoire");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ display_name: name.trim(), avatar_url: avatarUrl }),
    });
    setLoading(false);
    if (res.ok) {
      toast.success("Profil mis à jour !");
    } else {
      toast.error("Erreur lors de la mise à jour");
    }
  }

  async function copyCode() {
    if (!inviteCode) return;
    await navigator.clipboard.writeText(inviteCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  }

  async function copyLink() {
    if (!inviteCode) return;
    const url = `${window.location.origin}/auth/setup-couple?code=${inviteCode}`;
    await navigator.clipboard.writeText(url);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
    toast.success("Lien copié !");
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Mon profil</h1>

      {/* Profil */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
        <h2 className="font-semibold text-gray-800">Informations personnelles</h2>

        <div className="flex items-start gap-6">
          <div className="shrink-0">
            {avatarUrl ? (
              <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200">
                <Image src={avatarUrl} alt="Avatar" fill className="object-cover" />
              </div>
            ) : (
              <UserCircle size={80} className="text-gray-300" />
            )}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-700 mb-2">Photo de profil</p>
            <ImageUpload
              value={avatarUrl}
              onChange={setAvatarUrl}
              bucket="avatars"
              userId={userId}
              className="max-w-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Prénom affiché</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <p className="text-xs text-gray-400 mt-1">{profile?.email}</p>
        </div>

        <button
          onClick={handleSave}
          disabled={loading}
          className="bg-emerald-600 text-white rounded-xl px-6 py-2.5 text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
        >
          {loading ? "Sauvegarde..." : "Enregistrer"}
        </button>
      </div>

      {/* Partenaire / couple */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users size={20} className="text-gray-600" />
          <h2 className="font-semibold text-gray-800">Mon couple</h2>
        </div>

        {partner ? (
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
            {partner.avatar_url ? (
              <Image
                src={partner.avatar_url}
                alt={partner.display_name}
                width={40}
                height={40}
                className="rounded-full object-cover"
              />
            ) : (
              <UserCircle size={40} className="text-gray-400" />
            )}
            <div>
              <p className="font-medium text-gray-900">{partner.display_name}</p>
              <p className="text-xs text-gray-500">{partner.email}</p>
            </div>
          </div>
        ) : hasCouple ? (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">
              Ton partenaire n&apos;a pas encore rejoint. Partage ce code :
            </p>
            {inviteCode ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-gray-100 rounded-xl px-4 py-3 font-mono text-xl font-bold tracking-widest text-center text-gray-800">
                    {inviteCode}
                  </div>
                  <button
                    onClick={copyCode}
                    title="Copier le code"
                    className="p-3 bg-emerald-100 text-emerald-700 rounded-xl hover:bg-emerald-200 transition-colors"
                  >
                    {codeCopied ? <Check size={18} /> : <Copy size={18} />}
                  </button>
                </div>
                <button
                  onClick={copyLink}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 text-emerald-700 text-sm font-medium hover:bg-emerald-50 transition-colors"
                >
                  {linkCopied ? <Check size={15} /> : <Link size={15} />}
                  {linkCopied ? "Lien copié !" : "Copier le lien d'invitation"}
                </button>
              </>
            ) : (
              <p className="text-sm text-gray-400">Code indisponible</p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">
              Tu n&apos;es dans aucun couple. Crée-en un ou rejoins celui de ton partenaire :
            </p>
            <SetupCoupleForm userId={userId} />
          </div>
        )}
      </div>

      {/* Légende couleurs */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-800 mb-4">Couleurs du calendrier</h2>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-4 h-4 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-sm text-gray-700">Propositions automatiques (TheMealDB)</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-4 h-4 rounded-full bg-blue-500 shrink-0" />
            <span className="text-sm text-gray-700">Idées du 1er membre du couple</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-4 h-4 rounded-full bg-pink-500 shrink-0" />
            <span className="text-sm text-gray-700">Idées du 2ème membre du couple</span>
          </div>
        </div>
      </div>
    </div>
  );
}
