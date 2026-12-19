"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Meal } from "@/types";
import { MealCard } from "./MealCard";
import { MealForm } from "./MealForm";
import { AddToCalendarDialog } from "./AddToCalendarDialog";
import { Plus, Loader2, Shuffle, ChefHat, User, Users } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

type Tab = "proposals" | "all" | "partner" | "mine";

interface MealsClientProps {
  userId: string;
  partnerFirstJoined: boolean;
}

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "proposals", label: "Propositions du jour", icon: ChefHat },
  { id: "all", label: "Toutes nos idées", icon: Users },
  { id: "partner", label: "Idées de ta moitiée", icon: User },
  { id: "mine", label: "Mes idées", icon: User },
];

export function MealsClient({ userId, partnerFirstJoined }: MealsClientProps) {
  const [activeTab, setActiveTab] = useState<Tab>("proposals");
  const [showForm, setShowForm] = useState(false);
  const [editMeal, setEditMeal] = useState<Meal | null>(null);
  const [calendarMeal, setCalendarMeal] = useState<Meal | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const queryClient = useQueryClient();

  // Propositions API du jour
  const { data: proposals = [], isLoading: proposalsLoading } = useQuery<Meal[]>({
    queryKey: ["meals", "proposals"],
    queryFn: () => fetch("/api/meals/daily-proposals").then((r) => r.json()),
    enabled: activeTab === "proposals",
  });

  async function handleShuffle() {
    setShuffling(true);
    try {
      await fetch("/api/meals/daily-proposals?refresh=true");
      await queryClient.invalidateQueries({ queryKey: ["meals", "proposals"] });
    } catch {
      toast.error("Erreur lors du tirage");
    } finally {
      setShuffling(false);
    }
  }

  // Repas des utilisateurs
  const { data: userMeals = [], isLoading: userMealsLoading } = useQuery<Meal[]>({
    queryKey: ["meals", "user"],
    queryFn: () => fetch("/api/meals?source=user").then((r) => r.json()),
    enabled: activeTab !== "proposals",
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/meals/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Repas supprimé");
      queryClient.invalidateQueries({ queryKey: ["meals"] });
    },
    onError: () => toast.error("Erreur lors de la suppression"),
  });

  const myMeals = userMeals.filter((m) => m.created_by === userId);
  const partnerMeals = userMeals.filter((m) => m.created_by !== userId);

  const displayedMeals =
    activeTab === "proposals" ? proposals :
    activeTab === "all" ? userMeals :
    activeTab === "mine" ? myMeals :
    partnerMeals;

  const isLoading = activeTab === "proposals" ? proposalsLoading : userMealsLoading;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Idées repas</h1>
        {activeTab !== "proposals" && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-emerald-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-emerald-700 transition-colors"
          >
            <Plus size={16} />
            Nouveau repas
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 overflow-x-auto">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
              activeTab === id
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-800"
            )}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Propositions : bouton nouveau tirage */}
      {activeTab === "proposals" && (
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-500">10 repas de saison du jour</p>
          <button
            onClick={handleShuffle}
            disabled={shuffling}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium bg-emerald-500 text-white hover:bg-emerald-600 active:scale-95 transition-all disabled:opacity-60 shadow-sm shadow-emerald-200"
          >
            {shuffling
              ? <Loader2 size={14} className="animate-spin" />
              : <Shuffle size={14} />}
            Nouveau tirage
          </button>
        </div>
      )}

      {/* Contenu */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-emerald-500" />
        </div>
      ) : displayedMeals.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <ChefHat size={48} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">Aucun repas pour l&apos;instant</p>
          {activeTab !== "proposals" && (
            <p className="text-sm mt-1">Ajoute ton premier repas !</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedMeals.map((meal) => (
            <MealCard
              key={meal.id}
              meal={meal}
              currentUserId={userId}
              partnerFirstJoined={partnerFirstJoined}
              onAddToCalendar={setCalendarMeal}
              onEdit={meal.created_by === userId ? () => setEditMeal(meal) : undefined}
              onDelete={
                meal.created_by === userId
                  ? (id) => deleteMutation.mutate(id)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {/* Dialogs */}
      {showForm && (
        <MealForm userId={userId} onClose={() => setShowForm(false)} />
      )}
      {editMeal && (
        <MealForm
          userId={userId}
          initialData={editMeal}
          onClose={() => setEditMeal(null)}
        />
      )}
      {calendarMeal && (
        <AddToCalendarDialog
          meal={calendarMeal}
          onClose={() => setCalendarMeal(null)}
        />
      )}
    </div>
  );
}
