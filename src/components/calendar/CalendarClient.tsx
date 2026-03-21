"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { CalendarEvent, CalendarFilter, CalendarViewMode } from "@/types";
import { CalendarFilters } from "./CalendarFilters";
import { MonthView } from "./MonthView";
import { WeekView } from "./WeekView";
import { YearView } from "./YearView";
import { CalendarEventDetailDialog } from "./CalendarEventDetailDialog";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  startOfYear, endOfYear, format,
} from "date-fns";
import { createClient } from "@/lib/supabase/client";

interface CalendarClientProps {
  userId: string;
  firstMemberId: string | null;
}

export function CalendarClient({ userId, firstMemberId }: CalendarClientProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>("week");
  const [filter, setFilter] = useState<CalendarFilter>("all");
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  function getDateRange() {
    if (viewMode === "year") {
      return {
        from: format(startOfYear(currentDate), "yyyy-MM-dd"),
        to: format(endOfYear(currentDate), "yyyy-MM-dd"),
      };
    }
    if (viewMode === "week") {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return {
        from: format(start, "yyyy-MM-dd"),
        to: format(end, "yyyy-MM-dd"),
      };
    }
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    return {
      from: format(start, "yyyy-MM-dd"),
      to: format(end, "yyyy-MM-dd"),
    };
  }

  const { from, to } = getDateRange();

  const { data: events = [], isLoading } = useQuery<CalendarEvent[]>({
    queryKey: ["calendar", from, to],
    queryFn: () => fetch(`/api/calendar?from=${from}&to=${to}`).then((r) => r.json()),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/calendar/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Événement supprimé");
      queryClient.invalidateQueries({ queryKey: ["calendar"] });
      queryClient.invalidateQueries({ queryKey: ["shopping-list"] });
    },
    onError: () => toast.error("Erreur lors de la suppression"),
  });

  useEffect(() => {
    const channel = supabase
      .channel("calendar-realtime")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "calendar_events",
      }, () => {
        queryClient.invalidateQueries({ queryKey: ["calendar"] });
        queryClient.invalidateQueries({ queryKey: ["shopping-list"] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [supabase, queryClient]);

  const legend = [
    { color: "bg-emerald-400", label: "Proposition API" },
    { color: "bg-blue-400", label: firstMemberId === userId ? "Mes idées" : "Idées partenaire 1" },
    { color: "bg-pink-400", label: firstMemberId === userId ? "Idées partenaire" : "Mes idées" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Calendrier</h1>
        <div className="flex items-center gap-3 overflow-x-auto scrollbar-none">
          {legend.map(({ color, label }) => (
            <div key={label} className="flex items-center gap-1.5 text-xs text-gray-600 whitespace-nowrap">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${color}`} />
              {label}
            </div>
          ))}
        </div>
      </div>

      <CalendarFilters
        filter={filter}
        onFilterChange={setFilter}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        currentDate={currentDate}
        onDateChange={setCurrentDate}
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 size={32} className="animate-spin text-emerald-500" />
        </div>
      ) : (
        <>
          {viewMode === "month" && (
            <MonthView
              currentDate={currentDate}
              events={events}
              filter={filter}
              currentUserId={userId}
              firstMemberId={firstMemberId}
              onOpenEvent={setSelectedEvent}
            />
          )}
          {viewMode === "week" && (
            <WeekView
              currentDate={currentDate}
              events={events}
              filter={filter}
              currentUserId={userId}
              firstMemberId={firstMemberId}
              onOpenEvent={setSelectedEvent}
            />
          )}
          {viewMode === "year" && (
            <YearView
              currentDate={currentDate}
              events={events}
              filter={filter}
              currentUserId={userId}
              firstMemberId={firstMemberId}
            />
          )}
        </>
      )}

      {selectedEvent && (
        <CalendarEventDetailDialog
          event={selectedEvent}
          currentUserId={userId}
          firstMemberId={firstMemberId}
          onDelete={(id) => deleteMutation.mutate(id)}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  );
}
