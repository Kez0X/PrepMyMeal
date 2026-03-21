"use client";

import { useMemo } from "react";
import type { CalendarEvent, CalendarFilter } from "@/types";
import { CalendarEventChip } from "./CalendarEvent";
import {
  startOfWeek, addDays, format, isToday, isSameDay
} from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils/cn";

interface WeekViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  filter: CalendarFilter;
  currentUserId: string;
  firstMemberId: string | null;
  onOpenEvent: (event: CalendarEvent) => void;
}

export function WeekView({ currentDate, events, filter, currentUserId, firstMemberId, onOpenEvent }: WeekViewProps) {
  const days = useMemo(() => {
    const monday = startOfWeek(currentDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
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
      <div className="grid grid-cols-7 divide-x divide-gray-100">
        {days.map((day, index) => {
          const dayEvents = getEventsForDay(day);
          const today = isToday(day);

          return (
            <div key={index} className="flex flex-col">
              {/* En-tête */}
              <div className={cn(
                "py-3 text-center border-b border-gray-200",
                today && "bg-emerald-50"
              )}>
                <p className="text-xs font-medium text-gray-500 capitalize">
                  {format(day, "EEE", { locale: fr })}
                </p>
                <div className={cn(
                  "w-8 h-8 mx-auto mt-1 flex items-center justify-center text-sm font-semibold rounded-full",
                  today ? "bg-emerald-500 text-white" : "text-gray-800"
                )}>
                  {format(day, "d")}
                </div>
              </div>

              {/* Événements */}
              <div className="p-2 space-y-1.5 min-h-[200px]">
                {dayEvents.map((event) => (
                  <CalendarEventChip
                    key={event.id}
                    event={event}
                    currentUserId={currentUserId}
                    firstMemberId={firstMemberId}
                    onOpen={onOpenEvent}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
