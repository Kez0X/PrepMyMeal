"use client";

import { useMemo } from "react";
import type { CalendarEvent, CalendarFilter } from "@/types";
import { CalendarEventChip } from "./CalendarEvent";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isToday, isSameDay
} from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils/cn";

interface MonthViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  filter: CalendarFilter;
  currentUserId: string;
  firstMemberId: string | null;
  onOpenEvent: (event: CalendarEvent) => void;
}

const WEEK_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export function MonthView({ currentDate, events, filter, currentUserId, firstMemberId, onOpenEvent }: MonthViewProps) {
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  function getEventsForDay(day: Date) {
    return events.filter((e) => {
      const match = isSameDay(new Date(e.event_date + "T12:00:00"), day);
      if (!match) return false;
      if (filter === "meals") return !!e.meal_id;
      if (filter === "activities") return !!e.activity_id;
      return true;
    });
  }

  return (
    <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-white/60 shadow-sm overflow-hidden">
      {/* En-têtes jours */}
      <div className="grid grid-cols-7 border-b border-gray-200">
        {WEEK_DAYS.map((day) => (
          <div key={day} className="py-2 text-center text-xs font-medium text-gray-500">
            {day}
          </div>
        ))}
      </div>

      {/* Grille */}
      <div className="grid grid-cols-7 divide-x divide-gray-100">
        {days.map((day, index) => {
          const dayEvents = getEventsForDay(day);
          const isCurrentMonth = isSameMonth(day, currentDate);
          const isCurrentDay = isToday(day);

          return (
            <div
              key={index}
              className={cn(
                "min-h-[100px] p-1.5 border-b border-gray-100",
                !isCurrentMonth && "bg-gray-50/50",
                (index + 1) % 7 === 0 && "border-r-0"
              )}
            >
              {/* Numéro du jour */}
              <div className={cn(
                "w-7 h-7 flex items-center justify-center text-sm font-medium rounded-full mb-1",
                isCurrentDay
                  ? "bg-emerald-500 text-white"
                  : isCurrentMonth
                  ? "text-gray-800"
                  : "text-gray-300"
              )}>
                {format(day, "d")}
              </div>

              {/* Événements */}
              <div className="space-y-0.5">
                {dayEvents.slice(0, 3).map((event) => (
                  <CalendarEventChip
                    key={event.id}
                    event={event}
                    currentUserId={currentUserId}
                    firstMemberId={firstMemberId}
                    onOpen={onOpenEvent}
                    compact
                  />
                ))}
                {dayEvents.length > 3 && (
                  <div className="text-xs text-gray-400 pl-1">
                    +{dayEvents.length - 3} autre{dayEvents.length - 3 > 1 ? "s" : ""}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
