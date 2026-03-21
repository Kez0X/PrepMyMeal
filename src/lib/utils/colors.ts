import type { EventColor } from "@/types";

// Retourne la couleur d'un événement selon qui l'a créé
// - vert : proposition API
// - bleu : premier membre du couple (Luka par défaut)
// - rose : deuxième membre du couple (Moitiépar défaut)
export function getEventColor(
  isApiProposal: boolean,
  createdBy: string,
  currentUserId: string,
  partnerFirstJoined: boolean // true = current user est le 1er membre
): EventColor {
  if (isApiProposal) return "green";
  if (createdBy === currentUserId) {
    return partnerFirstJoined ? "pink" : "blue";
  }
  return partnerFirstJoined ? "blue" : "pink";
}

export const EVENT_COLOR_CLASSES: Record<EventColor, string> = {
  green: "bg-emerald-100 text-emerald-800 border-emerald-300",
  blue: "bg-blue-100 text-blue-800 border-blue-300",
  pink: "bg-pink-100 text-pink-800 border-pink-300",
};

export const EVENT_COLOR_DOT: Record<EventColor, string> = {
  green: "bg-emerald-500",
  blue: "bg-blue-500",
  pink: "bg-pink-500",
};
