"use client";

import type { CalendarFilter, CalendarViewMode } from "@/types";
import { UtensilsCrossed, Footprints, LayoutGrid, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { format, addMonths, subMonths, addWeeks, subWeeks, addYears, subYears } from "date-fns";
import { fr } from "date-fns/locale";

interface CalendarFiltersProps {
  filter: CalendarFilter;
  onFilterChange: (f: CalendarFilter) => void;
  viewMode: CalendarViewMode;
  onViewModeChange: (v: CalendarViewMode) => void;
  currentDate: Date;
  onDateChange: (d: Date) => void;
}

const FILTERS: { id: CalendarFilter; label: string; icon: React.ElementType }[] = [
  { id: "all", label: "Tout", icon: LayoutGrid },
  { id: "meals", label: "Repas", icon: UtensilsCrossed },
  { id: "activities", label: "Sorties", icon: Footprints },
];

const VIEWS: { id: CalendarViewMode; label: string }[] = [
  { id: "month", label: "Mois" },
  { id: "week", label: "Semaine" },
  { id: "year", label: "Année" },
];

export function CalendarFilters({
  filter, onFilterChange,
  viewMode, onViewModeChange,
  currentDate, onDateChange,
}: CalendarFiltersProps) {
  function navigate(direction: "prev" | "next") {
    const fn = direction === "prev"
      ? { month: subMonths, week: subWeeks, year: subYears }[viewMode]
      : { month: addMonths, week: addWeeks, year: addYears }[viewMode];
    onDateChange(fn(currentDate, 1));
  }

  function getTitle() {
    if (viewMode === "year") return format(currentDate, "yyyy");
    if (viewMode === "month") return format(currentDate, "MMMM yyyy", { locale: fr });
    // Semaine : afficher "semaine du DD MMM"
    const start = new Date(currentDate);
    start.setDate(currentDate.getDate() - currentDate.getDay() + 1); // lundi
    return `Semaine du ${format(start, "d MMM", { locale: fr })}`;
  }

  return (
    <div className="flex flex-wrap items-center gap-3 mb-6">
      {/* Navigation date */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate("prev")}
          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          onClick={() => onDateChange(new Date())}
          className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors capitalize min-w-[140px] text-center"
        >
          {getTitle()}
        </button>
        <button
          onClick={() => navigate("next")}
          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Séparateur */}
      <div className="h-6 w-px bg-gray-200" />

      {/* Vue */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
        {VIEWS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => onViewModeChange(id)}
            className={cn(
              "px-3 py-1 rounded-md text-sm font-medium transition-all",
              viewMode === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-800"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Séparateur */}
      <div className="h-6 w-px bg-gray-200" />

      {/* Filtre */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
        {FILTERS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onFilterChange(id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 rounded-md text-sm font-medium transition-all",
              filter === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-800"
            )}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
