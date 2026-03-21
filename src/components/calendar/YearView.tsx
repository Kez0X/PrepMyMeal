"use client";

import { useMemo } from "react";
import type { CalendarEvent, CalendarFilter } from "@/types";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isToday, isSameDay, setMonth
} from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils/cn";
import { EVENT_COLOR_DOT } from "@/lib/utils/colors";

interface YearViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  filter: CalendarFilter;
  currentUserId: string;
  firstMemberId: string | null;
}

function MiniMonth({ date, events, filter, currentUserId, firstMemberId }: {
  date: Date;
  events: CalendarEvent[];
  filter: CalendarFilter;
  currentUserId: string;
  firstMemberId: string | null;
}) {
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(date), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(date), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [date]);

  function getDayDots(day: Date) {
    return events.filter((e) => {
      const match = isSameDay(new Date(e.event_date + "T12:00:00"), day);
      if (!match) return false;
      if (filter === "meals") return !!e.meal_id;
      if (filter === "activities") return !!e.activity_id;
      return true;
    });
  }

  return (
    <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-white/60 shadow-sm p-3">
      <p className="text-sm font-semibold text-gray-700 mb-2 capitalize text-center">
        {format(date, "MMMM", { locale: fr })}
      </p>
      <div className="grid grid-cols-7 gap-0.5">
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <div key={i} className="text-center text-[10px] text-gray-400 py-0.5">{d}</div>
        ))}
        {days.map((day, i) => {
          const inMonth = isSameMonth(day, date);
          const dayEvents = getDayDots(day);
          const hasEvents = dayEvents.length > 0;

          return (
            <div
              key={i}
              className={cn(
                "relative flex flex-col items-center justify-center rounded py-0.5",
                !inMonth && "opacity-30",
                isToday(day) && "bg-emerald-100"
              )}
            >
              <span className={cn(
                "text-[10px] leading-none",
                isToday(day) ? "text-emerald-700 font-bold" : "text-gray-600"
              )}>
                {format(day, "d")}
              </span>
              {hasEvents && inMonth && (
                <div className="flex gap-0.5 mt-0.5">
                  {dayEvents.slice(0, 3).map((e, idx) => {
                    const color = e.meal?.is_api_proposal ? "green"
                      : e.created_by === firstMemberId ? "blue"
                      : "pink";
                    return (
                      <span key={idx} className={cn("w-1 h-1 rounded-full", EVENT_COLOR_DOT[color])} />
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function YearView({ currentDate, events, filter, currentUserId, firstMemberId }: YearViewProps) {
  const months = useMemo(() =>
    Array.from({ length: 12 }, (_, i) => setMonth(new Date(currentDate.getFullYear(), 0, 1), i)),
    [currentDate]
  );

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {months.map((month, i) => (
        <MiniMonth
          key={i}
          date={month}
          events={events}
          filter={filter}
          currentUserId={currentUserId}
          firstMemberId={firstMemberId}
        />
      ))}
    </div>
  );
}
