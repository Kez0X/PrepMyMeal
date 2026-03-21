"use client";

import { useState } from "react";
import type { Meal } from "@/types";
import { format, addDays, startOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import { X, CalendarDays, Sun, Sunset } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

interface AddToCalendarDialogProps {
  meal: Meal;
  onClose: () => void;
}

const MEAL_TIMES = [
  { value: "lunch", label: "Midi", icon: Sun },
  { value: "dinner", label: "Soir", icon: Sunset },
] as const;

export function AddToCalendarDialog({ meal, onClose }: AddToCalendarDialogProps) {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [mealTime, setMealTime] = useState<"lunch" | "dinner">("lunch");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();
  const queryClient = useQueryClient();

  // Générer les 14 prochains jours
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(startOfDay(new Date()), i);
    return { value: format(d, "yyyy-MM-dd"), label: format(d, "EEEE d MMMM", { locale: fr }) };
  });

  async function handleSubmit() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: member } = await supabase
      .from("couple_members")
      .select("couple_id")
      .eq("user_id", user.id)
      .single();
    if (!member) return;

    const { error } = await supabase.from("calendar_events").insert({
      couple_id: member.couple_id,
      created_by: user.id,
      event_date: date,
      meal_time: mealTime,
      meal_id: meal.id,
    });

    setLoading(false);
    if (error) {
      toast.error("Erreur lors de l'ajout au calendrier");
      return;
    }

    toast.success(`${meal.name} ajouté au calendrier !`);
    queryClient.invalidateQueries({ queryKey: ["calendar"] });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full sm:max-w-md shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <CalendarDays size={20} className="text-emerald-600" />
            <h2 className="font-semibold text-gray-900">Ajouter au calendrier</h2>
          </div>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          <span className="font-medium text-gray-800">{meal.name}</span>
        </p>

        {/* Sélection du jour */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Jour</label>
          <select
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 capitalize"
          >
            {days.map((d) => (
              <option key={d.value} value={d.value} className="capitalize">
                {d.label}
              </option>
            ))}
          </select>
        </div>

        {/* Midi ou Soir */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Moment</label>
          <div className="grid grid-cols-2 gap-2">
            {MEAL_TIMES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setMealTime(value)}
                className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium border-2 transition-all ${
                  mealTime === value
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full bg-emerald-600 text-white rounded-xl py-3 font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
        >
          {loading ? "Ajout en cours..." : "Ajouter"}
        </button>
      </div>
    </div>
  );
}
