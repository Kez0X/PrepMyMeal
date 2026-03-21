"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks } from "date-fns";
import { fr } from "date-fns/locale";
import { ChevronLeft, ChevronRight, ShoppingCart, Loader2, Check, Printer } from "lucide-react";
import type { AggregatedIngredient } from "@/lib/utils/shopping";
import { cn } from "@/lib/utils/cn";

export function ShoppingListClient() {
  const [weekDate, setWeekDate] = useState(new Date());
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const monday = startOfWeek(weekDate, { weekStartsOn: 1 });
  const sunday = endOfWeek(weekDate, { weekStartsOn: 1 });
  const from = format(monday, "yyyy-MM-dd");
  const to = format(sunday, "yyyy-MM-dd");

  const weekLabel = `${format(monday, "d MMM", { locale: fr })} – ${format(sunday, "d MMM yyyy", { locale: fr })}`;

  const { data: items = [], isLoading } = useQuery<AggregatedIngredient[]>({
    queryKey: ["shopping-list", from, to],
    queryFn: () => fetch(`/api/shopping-list?from=${from}&to=${to}`).then((r) => r.json()),
  });

  function toggleCheck(name: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  const unchecked = items.filter((i) => !checked.has(i.name));
  const checkedItems = items.filter((i) => checked.has(i.name));

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Liste de courses</h1>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg px-3 py-2"
        >
          <Printer size={16} />
          Imprimer
        </button>
      </div>

      {/* Sélecteur de semaine */}
      <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 px-4 py-3 mb-6">
        <button
          onClick={() => setWeekDate(subWeeks(weekDate, 1))}
          className="p-1.5 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-lg"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="text-center">
          <p className="text-sm font-medium text-gray-900 capitalize">{weekLabel}</p>
          <p className="text-xs text-gray-400">Repas planifiés sur cette semaine</p>
        </div>
        <button
          onClick={() => setWeekDate(addWeeks(weekDate, 1))}
          className="p-1.5 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-lg"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-emerald-500" />
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <ShoppingCart size={48} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">Aucun repas planifié cette semaine</p>
          <p className="text-sm mt-1">Ajoute des repas au calendrier pour générer ta liste</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Compteur */}
          <div className="flex items-center justify-between text-sm text-gray-500">
            <span>{unchecked.length} article{unchecked.length !== 1 ? "s" : ""} restant{unchecked.length !== 1 ? "s" : ""}</span>
            {checked.size > 0 && (
              <button
                onClick={() => setChecked(new Set())}
                className="text-xs text-gray-400 hover:text-gray-600"
              >
                Tout décocher
              </button>
            )}
          </div>

          {/* À acheter */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {unchecked.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <Check size={24} className="mx-auto mb-2 text-emerald-500" />
                <p className="text-sm text-gray-500">Tout a été coché !</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {unchecked.map((item) => (
                  <li
                    key={item.name}
                    onClick={() => toggleCheck(item.name)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="w-5 h-5 rounded border-2 border-gray-300 flex-shrink-0 flex items-center justify-center hover:border-emerald-500" />
                    <span className="flex-1 text-sm text-gray-800">{item.name}</span>
                    {item.displayQuantity && (
                      <span className="text-sm text-gray-500 font-medium">{item.displayQuantity}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Cochés */}
          {checkedItems.length > 0 && (
            <div className="bg-gray-50 rounded-xl border border-gray-100 overflow-hidden">
              <p className="px-4 py-2 text-xs font-medium text-gray-400 border-b border-gray-100">
                Dans le panier ({checkedItems.length})
              </p>
              <ul className="divide-y divide-gray-100">
                {checkedItems.map((item) => (
                  <li
                    key={item.name}
                    onClick={() => toggleCheck(item.name)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-100 cursor-pointer transition-colors"
                  >
                    <div className="w-5 h-5 rounded border-2 border-emerald-400 bg-emerald-400 flex-shrink-0 flex items-center justify-center">
                      <Check size={12} className="text-white" />
                    </div>
                    <span className="flex-1 text-sm text-gray-400 line-through">{item.name}</span>
                    {item.displayQuantity && (
                      <span className="text-sm text-gray-400">{item.displayQuantity}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
