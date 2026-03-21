"use client";

import type { CalendarEvent } from "@/types";
import {
  X, Trash2, Sun, Sunset, Footprints, ExternalLink, Euro,
  UtensilsCrossed, ChefHat,
} from "lucide-react";
import Image from "next/image";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useState } from "react";

interface Props {
  event: CalendarEvent;
  currentUserId: string;
  firstMemberId: string | null;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function getAccent(event: CalendarEvent, firstMemberId: string | null) {
  if (event.meal?.is_api_proposal) return { bg: "bg-emerald-500", text: "text-white" };
  if (event.created_by === firstMemberId) return { bg: "bg-blue-500", text: "text-white" };
  return { bg: "bg-pink-500", text: "text-white" };
}

export function CalendarEventDetailDialog({ event, currentUserId, firstMemberId, onDelete, onClose }: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const accent = getAccent(event, firstMemberId);
  const isActivity = !!event.activity;
  const item = event.meal ?? event.activity;
  const name = item?.name ?? "Événement";
  const dateLabel = format(new Date(event.event_date + "T12:00:00"), "EEEE d MMMM", { locale: fr });

  function handleDelete() {
    onDelete(event.id);
    onClose();
  }

  return (
    <>
      {/* Overlay sombre — z-[60] pour être au-dessus de tout */}
      <div
        className="fixed inset-0 z-[60] bg-black/60"
        onClick={onClose}
      />

      {/* Bottom sheet — ancré en bas, fond blanc solide */}
      <div className="fixed bottom-0 left-0 right-0 z-[61] flex flex-col bg-white rounded-t-2xl shadow-[0_-4px_30px_rgba(0,0,0,0.15)] max-h-[70dvh]">

        {/* Poignée */}
        <div className="flex justify-center pt-2 pb-1 shrink-0">
          <div className="w-8 h-1 rounded-full bg-gray-300" />
        </div>

        {/* Bandeau coloré en haut */}
        <div className={`${accent.bg} ${accent.text} px-4 py-3 flex items-center gap-3 shrink-0`}>
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isActivity
              ? <Footprints size={16} className="shrink-0 opacity-90" />
              : event.meal_time === "lunch"
              ? <Sun size={16} className="shrink-0 opacity-90" />
              : <Sunset size={16} className="shrink-0 opacity-90" />}
            <div className="min-w-0">
              <p className="font-bold text-sm truncate">{name}</p>
              <p className="text-xs opacity-80 capitalize">{dateLabel}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 p-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Contenu scrollable */}
        <div className="overflow-y-auto flex-1">
          {item?.image_url && (
            <div className="relative w-full h-36">
              <Image src={item.image_url} alt={name} fill className="object-cover" />
            </div>
          )}

          <div className="px-4 py-3 space-y-3">
            {item?.description && (
              <p className="text-sm text-gray-700 leading-relaxed">{item.description}</p>
            )}

            {event.meal?.ingredients && event.meal.ingredients.length > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  <UtensilsCrossed size={11} /> Ingrédients
                </p>
                <ul className="divide-y divide-gray-100">
                  {event.meal.ingredients.map((ing) => (
                    <li key={ing.id} className="flex items-center justify-between py-1.5 text-sm">
                      <span className="text-gray-800">{ing.name}</span>
                      {(ing.quantity || ing.unit) && (
                        <span className="text-gray-500 text-xs ml-4 shrink-0">
                          {[ing.quantity, ing.unit].filter(Boolean).join(" ")}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {event.meal?.recipe && (
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  <ChefHat size={11} /> Recette
                </p>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line line-clamp-5">
                  {event.meal.recipe}
                </p>
              </div>
            )}

            {isActivity && (event.activity?.budget_min != null || event.activity?.budget_max != null) && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Euro size={13} className="text-gray-400 shrink-0" />
                <span>
                  {event.activity?.budget_min != null && event.activity?.budget_max != null
                    ? `${event.activity.budget_min} – ${event.activity.budget_max} €`
                    : event.activity?.budget_min != null
                    ? `À partir de ${event.activity.budget_min} €`
                    : `Jusqu'à ${event.activity?.budget_max} €`}
                </span>
              </div>
            )}

            {item?.external_url && (
              <a
                href={item.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-blue-600 font-medium"
              >
                <ExternalLink size={13} />
                Voir la recette originale
              </a>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="px-4 py-3 border-t border-gray-100 flex items-center gap-2 shrink-0">
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-red-500 bg-red-50 active:bg-red-100"
            >
              <Trash2 size={14} />
              Retirer
            </button>
          ) : (
            <>
              <button
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-500 text-white active:bg-red-600"
              >
                Confirmer
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-gray-100 text-gray-600"
              >
                Annuler
              </button>
            </>
          )}
          <button
            onClick={onClose}
            className="ml-auto px-4 py-2 rounded-xl text-sm font-medium bg-gray-100 text-gray-700 active:bg-gray-200"
          >
            Fermer
          </button>
        </div>
      </div>
    </>
  );
}
