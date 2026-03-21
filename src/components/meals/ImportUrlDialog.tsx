"use client";

import { useState } from "react";
import type { ImportedRecipe, IngredientInput } from "@/types";
import { X, Link2, Loader2, AlertCircle } from "lucide-react";

interface ImportUrlDialogProps {
  onImport: (recipe: ImportedRecipe) => void;
  onClose: () => void;
}

export function ImportUrlDialog({ onImport, onClose }: ImportUrlDialogProps) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleImport() {
    if (!url.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/meals/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible d'importer cette recette");
        return;
      }

      onImport(data as ImportedRecipe);
      onClose();
    } catch {
      setError("Erreur réseau. Vérifie l'URL et réessaie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full sm:max-w-md shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Link2 size={20} className="text-emerald-600" />
            <h2 className="font-semibold text-gray-900">Importer une recette</h2>
          </div>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          Colle le lien d&apos;une recette (Marmiton, 750g, etc.) et on récupère les infos automatiquement.
        </p>

        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.marmiton.org/recettes/..."
          className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mb-4"
          onKeyDown={(e) => e.key === "Enter" && handleImport()}
        />

        {error && (
          <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm rounded-xl px-4 py-3 mb-4">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          onClick={handleImport}
          disabled={loading || !url.trim()}
          className="w-full bg-emerald-600 text-white rounded-xl py-3 font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Importation en cours...
            </>
          ) : (
            "Importer la recette"
          )}
        </button>
      </div>
    </div>
  );
}
