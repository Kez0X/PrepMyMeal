"use client";

import { useState } from "react";
import type { Meal, IngredientInput } from "@/types";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { Plus, Trash2, X, Save, Link2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ImportUrlDialog } from "./ImportUrlDialog";
import type { ImportedRecipe } from "@/types";
import { cn } from "@/lib/utils/cn";

interface MealFormProps {
  initialData?: Partial<Meal>;
  userId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function MealForm({ initialData, userId, onClose, onSuccess }: MealFormProps) {
  const isEdit = !!initialData?.id;
  const [name, setName] = useState(initialData?.name ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [recipe, setRecipe] = useState(initialData?.recipe ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(initialData?.image_url ?? null);
  const [externalUrl, setExternalUrl] = useState(initialData?.external_url ?? "");
  const [ingredients, setIngredients] = useState<IngredientInput[]>(
    initialData?.ingredients?.map((i) => ({
      name: i.name,
      quantity: i.quantity ?? "",
      unit: i.unit ?? "",
      order_index: i.order_index,
    })) ?? [{ name: "", quantity: "", unit: "", order_index: 0 }]
  );
  const [loading, setLoading] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const queryClient = useQueryClient();

  function addIngredient() {
    setIngredients((prev) => [
      ...prev,
      { name: "", quantity: "", unit: "", order_index: prev.length },
    ]);
  }

  function updateIngredient(index: number, field: keyof IngredientInput, value: string | number) {
    setIngredients((prev) =>
      prev.map((ing, i) => (i === index ? { ...ing, [field]: value } : ing))
    );
  }

  function removeIngredient(index: number) {
    setIngredients((prev) => prev.filter((_, i) => i !== index));
  }

  function handleImport(recipe: ImportedRecipe) {
    setName(recipe.name);
    setDescription(recipe.description);
    setRecipe(recipe.recipe);
    if (recipe.image_url) setImageUrl(recipe.image_url);
    setExternalUrl(recipe.source_url);
    if (recipe.ingredients.length > 0) setIngredients(recipe.ingredients);
    toast.success("Recette importée ! Vérifie et complète les informations.");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Le nom est obligatoire");
      return;
    }
    setLoading(true);

    const validIngredients = ingredients.filter((i) => i.name.trim());
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      recipe: recipe.trim() || null,
      image_url: imageUrl,
      external_url: externalUrl.trim() || null,
      is_api_proposal: false,
      ingredients: validIngredients,
    };

    const url = isEdit ? `/api/meals/${initialData!.id}` : "/api/meals";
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

    toast.success(isEdit ? "Repas modifié !" : "Repas ajouté !");
    queryClient.invalidateQueries({ queryKey: ["meals"] });
    onSuccess?.();
    onClose();
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
        <div className="absolute inset-0 bg-black/40" onClick={onClose} />
        <div className="relative bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full sm:max-w-xl shadow-xl max-h-[90vh] flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-gray-900">
              {isEdit ? "Modifier le repas" : "Nouveau repas"}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowImport(true)}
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

          <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 space-y-4 pr-1">
            <ImageUpload
              value={imageUrl}
              onChange={setImageUrl}
              bucket="meal-images"
              userId={userId}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom du plat <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Poulet rôti aux herbes"
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Un bref descriptif du plat..."
                rows={2}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              />
            </div>

            {/* Ingrédients */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">Ingrédients</label>
                <button
                  type="button"
                  onClick={addIngredient}
                  className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700"
                >
                  <Plus size={14} />
                  Ajouter
                </button>
              </div>
              <div className="space-y-2">
                {ingredients.map((ing, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      value={ing.quantity}
                      onChange={(e) => updateIngredient(index, "quantity", e.target.value)}
                      placeholder="Quantité"
                      className="w-20 border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      value={ing.unit}
                      onChange={(e) => updateIngredient(index, "unit", e.target.value)}
                      placeholder="Unité"
                      className="w-16 border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      value={ing.name}
                      onChange={(e) => updateIngredient(index, "name", e.target.value)}
                      placeholder="Ingrédient"
                      className="flex-1 border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => removeIngredient(index)}
                      className="p-2 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Recette</label>
              <textarea
                value={recipe}
                onChange={(e) => setRecipe(e.target.value)}
                placeholder="Étapes de préparation..."
                rows={5}
                className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lien source</label>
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
              {loading ? "Sauvegarde..." : isEdit ? "Enregistrer" : "Ajouter le repas"}
            </button>
          </form>
        </div>
      </div>

      {showImport && (
        <ImportUrlDialog
          onImport={handleImport}
          onClose={() => setShowImport(false)}
        />
      )}
    </>
  );
}
