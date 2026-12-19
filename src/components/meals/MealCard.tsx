"use client";

import type { Meal, Profile } from "@/types";
import { EVENT_COLOR_CLASSES, EVENT_COLOR_DOT } from "@/lib/utils/colors";
import Image from "next/image";
import { CalendarPlus, ChevronDown, ChevronUp, Trash2, Pencil, ExternalLink, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";

interface MealCardProps {
  meal: Meal;
  currentUserId: string;
  partnerFirstJoined: boolean;
  onAddToCalendar: (meal: Meal) => void;
  onEdit?: () => void;
  onDelete?: (id: string) => void;
}

function getColor(meal: Meal, currentUserId: string, partnerFirstJoined: boolean) {
  if (meal.is_api_proposal) return "green";
  if (meal.created_by === currentUserId) return partnerFirstJoined ? "pink" : "blue";
  return partnerFirstJoined ? "blue" : "pink";
}

export function MealCard({ meal, currentUserId, partnerFirstJoined, onAddToCalendar, onEdit, onDelete }: MealCardProps) {
  const [expanded, setExpanded] = useState(false);
  const color = getColor(meal, currentUserId, partnerFirstJoined);
  const canDelete = meal.created_by === currentUserId || meal.is_api_proposal === false;

  return (
    <div className={cn("rounded-2xl border shadow-sm overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5 border-l-4", "bg-white/70 backdrop-blur-sm", color === "green" ? "border-l-emerald-400" : color === "blue" ? "border-l-blue-400" : "border-l-pink-400")}>
      {/* Image */}
      {meal.image_url && (
        <div className="relative h-40 w-full">
          <Image src={meal.image_url} alt={meal.name} fill className="object-cover" />
        </div>
      )}

      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-start gap-2 flex-1 min-w-0">
            <span className={cn("w-2.5 h-2.5 rounded-full shrink-0 mt-1.5", EVENT_COLOR_DOT[color])} />
            <h3 className="font-semibold text-gray-900 leading-tight">{meal.name}</h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onAddToCalendar(meal)}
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
                onClick={() => onDelete(meal.id)}
                className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                title="Supprimer"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Description */}
        {meal.description && (
          <p className="text-sm text-gray-500 mb-3 line-clamp-2">{meal.description}</p>
        )}

        {/* Ingrédients & recette */}
        {(meal.ingredients && meal.ingredients.length > 0 || meal.recipe) && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 transition-colors"
          >
            <UtensilsCrossed size={12} />
            {expanded ? "Masquer" : `Voir détails`}
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}

        {expanded && (
          <div className="mt-3 space-y-3 text-sm">
            {meal.ingredients && meal.ingredients.length > 0 && (
              <div>
                <p className="font-medium text-gray-700 mb-1">Ingrédients</p>
                <ul className="space-y-0.5">
                  {meal.ingredients.map((ing) => (
                    <li key={ing.id} className="text-gray-600 flex gap-2">
                      <span className="text-gray-400">•</span>
                      <span>
                        {ing.quantity && `${ing.quantity}${ing.unit ? ` ${ing.unit}` : ""} `}
                        {ing.name}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {meal.recipe && (
              <div>
                <p className="font-medium text-gray-700 mb-1">Recette</p>
                <p className="text-gray-600 whitespace-pre-line text-xs leading-relaxed max-h-48 overflow-y-auto">
                  {meal.recipe}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Lien externe */}
        {meal.external_url && (
          <a
            href={meal.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700"
          >
            <ExternalLink size={12} />
            Voir la source
          </a>
        )}
      </div>
    </div>
  );
}
