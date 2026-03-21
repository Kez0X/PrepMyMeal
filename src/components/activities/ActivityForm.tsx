"use client";

import { useState } from "react";
import type { Activity } from "@/types";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { X, Save, Link2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface ActivityFormProps {
  initialData?: Partial<Activity>;
  userId: string;
  onClose: () => void;
}

export function ActivityForm({ initialData, userId, onClose }: ActivityFormProps) {
  const isEdit = !!initialData?.id;
  const [name, setName] = useState(initialData?.name ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(initialData?.image_url ?? null);
  const [externalUrl, setExternalUrl] = useState(initialData?.external_url ?? "");
  const [budgetMin, setBudgetMin] = useState(initialData?.budget_min?.toString() ?? "");
  const [budgetMax, setBudgetMax] = useState(initialData?.budget_max?.toString() ?? "");
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [showImportInput, setShowImportInput] = useState(false);
  const queryClient = useQueryClient();

  async function handleImport() {
    if (!importUrl.trim()) return;
    setImporting(true);
    try {
      const res = await fetch("/api/meals/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: importUrl.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.name) setName(data.name);
        if (data.description) setDescription(data.description);
        if (data.image_url) setImageUrl(data.image_url);
        setExternalUrl(importUrl.trim());
        toast.success("Informations importées !");
        setShowImportInput(false);
      } else {
        toast.error("Impossible d'importer cette page");
      }
    } catch {
      toast.error("Erreur réseau");
    } finally {
      setImporting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Le nom est obligatoire");
      return;
    }
    setLoading(true);

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      image_url: imageUrl,
      external_url: externalUrl.trim() || null,
      budget_min: budgetMin ? parseFloat(budgetMin) : null,
      budget_max: budgetMax ? parseFloat(budgetMax) : null,
    };

    const url = isEdit ? `/api/activities/${initialData!.id}` : "/api/activities";
    const method = isEdit ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setLoading(false);

    if (!res.ok) {
      toast.error("Erreur lors de la sauvegarde");
      return;
    }

    toast.success(isEdit ? "Activité modifiée !" : "Activité ajoutée !");
    queryClient.invalidateQueries({ queryKey: ["activities"] });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full sm:max-w-lg shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-gray-900">
            {isEdit ? "Modifier l'activité" : "Nouvelle activité"}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowImportInput(!showImportInput)}
              className="flex items-center gap-1.5 text-sm text-emerald-600 hover:text-emerald-700 border border-emerald-300 rounded-lg px-3 py-1.5"
            >
              <Link2 size={14} />
              Importer URL
            </button>
            <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
          </div>
        </div>

        {showImportInput && (
          <div className="flex gap-2 mb-4">
            <input
              type="url"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              placeholder="https://..."
              className="flex-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={handleImport}
              disabled={importing || !importUrl.trim()}
              className="bg-emerald-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1"
            >
              {importing ? <Loader2 size={14} className="animate-spin" /> : null}
              Importer
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 space-y-4 pr-1">
          <ImageUpload
            value={imageUrl}
            onChange={setImageUrl}
            bucket="activity-images"
            userId={userId}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Cinéma UGC, Randonnée forêt..."
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Détails, infos pratiques..."
              rows={3}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          {/* Budget */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Budget (€)</label>
            <div className="flex gap-3 items-center">
              <input
                type="number"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                placeholder="Min"
                min={0}
                step={0.5}
                className="flex-1 border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-gray-400">–</span>
              <input
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                placeholder="Max"
                min={0}
                step={0.5}
                className="flex-1 border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lien</label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 text-white rounded-xl py-3 font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Save size={16} />
            {loading ? "Sauvegarde..." : isEdit ? "Enregistrer" : "Ajouter l'activité"}
          </button>
        </form>
      </div>
    </div>
  );
}
