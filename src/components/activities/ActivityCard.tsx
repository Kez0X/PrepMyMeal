"use client";

import type { Activity } from "@/types";
import { EVENT_COLOR_DOT } from "@/lib/utils/colors";
import Image from "next/image";
import { CalendarPlus, Trash2, Pencil, ExternalLink, Footprints, Euro } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ActivityCardProps {
  activity: Activity;
  currentUserId: string;
  partnerFirstJoined: boolean;
  onAddToCalendar: (activity: Activity) => void;
  onEdit?: () => void;
  onDelete?: (id: string) => void;
}

function getColor(activity: Activity, currentUserId: string, partnerFirstJoined: boolean) {
  if (activity.created_by === currentUserId) return partnerFirstJoined ? "pink" : "blue";
  return partnerFirstJoined ? "blue" : "pink";
}

export function ActivityCard({ activity, currentUserId, partnerFirstJoined, onAddToCalendar, onEdit, onDelete }: ActivityCardProps) {
  const color = getColor(activity, currentUserId, partnerFirstJoined);
  const hasBudget = activity.budget_min != null || activity.budget_max != null;

  return (
    <div className={cn(
      "rounded-2xl border shadow-sm overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5 border-l-4",
      "bg-white/70 backdrop-blur-sm",
      color === "blue" ? "border-l-blue-400" : "border-l-pink-400"
    )}>
      {activity.image_url && (
        <div className="relative h-40 w-full">
          <Image src={activity.image_url} alt={activity.name} fill className="object-cover" />
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-start gap-2 flex-1 min-w-0">
            <span className={cn("w-2.5 h-2.5 rounded-full shrink-0 mt-1.5", EVENT_COLOR_DOT[color])} />
            <h3 className="font-semibold text-gray-900 leading-tight">{activity.name}</h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onAddToCalendar(activity)}
              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
              title="Ajouter au calendrier"
            >
              <CalendarPlus size={16} />
            </button>
            {onEdit && (
              <button
                onClick={onEdit}
                className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                title="Modifier"
              >
                <Pencil size={16} />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(activity.id)}
                className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                title="Supprimer"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>

        {activity.description && (
          <p className="text-sm text-gray-500 mb-3 line-clamp-2">{activity.description}</p>
        )}

        {hasBudget && (
          <div className="flex items-center gap-1 text-sm text-gray-600 mb-2">
            <Euro size={14} />
            {activity.budget_min != null && activity.budget_max != null
              ? `${activity.budget_min} – ${activity.budget_max} €`
              : activity.budget_min != null
              ? `À partir de ${activity.budget_min} €`
              : `Jusqu'à ${activity.budget_max} €`}
          </div>
        )}

        {activity.external_url && (
          <a
            href={activity.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700"
          >
            <ExternalLink size={12} />
            Voir le lien
          </a>
        )}
      </div>
    </div>
  );
}
