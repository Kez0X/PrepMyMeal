"use client";

import type { CalendarEvent } from "@/types";
import { EVENT_COLOR_CLASSES } from "@/lib/utils/colors";
import { Sun, Sunset, Footprints } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface CalendarEventChipProps {
  event: CalendarEvent;
  currentUserId: string;
  firstMemberId: string | null;
  onOpen: (event: CalendarEvent) => void;
  compact?: boolean;
}

function getEventColor(event: CalendarEvent, firstMemberId: string | null) {
  if (event.meal?.is_api_proposal) return "green";
  if (event.created_by === firstMemberId) return "blue";
  return "pink";
}

export function CalendarEventChip({ event, currentUserId, firstMemberId, onOpen, compact = false }: CalendarEventChipProps) {
  const color = getEventColor(event, firstMemberId);
  const colorClass = EVENT_COLOR_CLASSES[color];
  const isActivity = !!event.activity;
  const label = event.meal?.name ?? event.activity?.name ?? "Événement";

  if (compact) {
    return (
      <button
        onClick={() => onOpen(event)}
        className={cn("w-full text-left rounded px-1 py-0.5 text-xs truncate border active:opacity-70 transition-opacity", colorClass)}
      >
        {isActivity
          ? <Footprints size={10} className="inline mr-0.5" />
          : event.meal_time === "lunch"
          ? <Sun size={10} className="inline mr-0.5" />
          : <Sunset size={10} className="inline mr-0.5" />}
        {label}
      </button>
    );
  }

  return (
    <button
      onClick={() => onOpen(event)}
      className={cn(
        "w-full text-left flex items-center gap-1.5 rounded-lg px-2 py-1.5 border text-xs active:opacity-70 transition-opacity",
        colorClass
      )}
    >
      <div className="shrink-0">
        {isActivity ? (
          <Footprints size={12} />
        ) : event.meal_time === "lunch" ? (
          <Sun size={12} />
        ) : (
          <Sunset size={12} />
        )}
      </div>
      <span className="flex-1 truncate font-medium">{label}</span>
    </button>
  );
}
