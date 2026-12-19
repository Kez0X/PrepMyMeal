"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Activity } from "@/types";
import { ActivityCard } from "./ActivityCard";
import { ActivityForm } from "./ActivityForm";
import { AddActivityToCalendarDialog } from "./AddActivityToCalendarDialog";
import { Plus, Loader2, Footprints, Users } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

type Tab = "all" | "partner" | "mine";

interface ActivitiesClientProps {
  userId: string;
  partnerFirstJoined: boolean;
}

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "all", label: "Toutes nos idées", icon: Users },
  { id: "partner", label: "Idées de ta moitiée", icon: Footprints },
  { id: "mine", label: "Mes idées", icon: Footprints },
];

export function ActivitiesClient({ userId, partnerFirstJoined }: ActivitiesClientProps) {
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [showForm, setShowForm] = useState(false);
  const [editActivity, setEditActivity] = useState<Activity | null>(null);
  const [calendarActivity, setCalendarActivity] = useState<Activity | null>(null);
  const queryClient = useQueryClient();

  const { data: activities = [], isLoading } = useQuery<Activity[]>({
    queryKey: ["activities"],
    queryFn: () => fetch("/api/activities").then((r) => r.json()),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/activities/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Activité supprimée");
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
    onError: () => toast.error("Erreur lors de la suppression"),
  });

  const myActivities = activities.filter((a) => a.created_by === userId);
  const partnerActivities = activities.filter((a) => a.created_by !== userId);

  const displayedActivities =
    activeTab === "all" ? activities :
    activeTab === "mine" ? myActivities :
    partnerActivities;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Idées sorties</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-emerald-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-emerald-700 transition-colors"
        >
          <Plus size={16} />
          Nouvelle sortie
        </button>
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

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-emerald-500" />
        </div>
      ) : displayedActivities.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <Footprints size={48} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">Aucune sortie pour l&apos;instant</p>
          <p className="text-sm mt-1">Ajoute une idée de sortie !</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedActivities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              currentUserId={userId}
              partnerFirstJoined={partnerFirstJoined}
              onAddToCalendar={setCalendarActivity}
              onEdit={activity.created_by === userId ? () => setEditActivity(activity) : undefined}
              onDelete={
                activity.created_by === userId
                  ? (id) => deleteMutation.mutate(id)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {showForm && (
        <ActivityForm userId={userId} onClose={() => setShowForm(false)} />
      )}
      {editActivity && (
        <ActivityForm
          userId={userId}
          initialData={editActivity}
          onClose={() => setEditActivity(null)}
        />
      )}
      {calendarActivity && (
        <AddActivityToCalendarDialog
          activity={calendarActivity}
          onClose={() => setCalendarActivity(null)}
        />
      )}
    </div>
  );
}
