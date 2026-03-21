"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import {
  CalendarDays,
  ShoppingCart,
  UtensilsCrossed,
  Footprints,
  LogOut,
  UserCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types";
import Image from "next/image";

const NAV_LINKS = [
  { href: "/meals", label: "Repas", icon: UtensilsCrossed, activeColor: "bg-emerald-100 text-emerald-700" },
  { href: "/activities", label: "Sorties", icon: Footprints, activeColor: "bg-violet-100 text-violet-700" },
  { href: "/calendar", label: "Calendrier", icon: CalendarDays, activeColor: "bg-blue-100 text-blue-700" },
  { href: "/shopping-list", label: "Courses", icon: ShoppingCart, activeColor: "bg-amber-100 text-amber-700" },
];

interface NavbarProps {
  profile: Profile | null;
}

export function Navbar({ profile }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/auth/signin");
    router.refresh();
  }

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 border-b border-white/40 shadow-sm"
      style={{ background: "rgba(255,249,240,0.85)", backdropFilter: "blur(16px)" }}
    >
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/calendar" className="font-bold text-lg shrink-0 flex items-center gap-1.5">
          <span className="text-2xl">🍽️</span>
          <span
            className="hidden sm:inline bg-gradient-to-r from-emerald-500 via-pink-500 to-violet-500 bg-clip-text text-transparent"
          >
            PrepMyMeal
          </span>
        </Link>

        {/* Navigation */}
        <nav className="flex items-center gap-1">
          {NAV_LINKS.map(({ href, label, icon: Icon, activeColor }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all",
                  isActive
                    ? `${activeColor} shadow-sm scale-[1.03]`
                    : "text-gray-500 hover:bg-white/70 hover:text-gray-800"
                )}
              >
                <Icon size={16} />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Profil + déconnexion */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/profile"
            className="flex items-center gap-2 bg-white/60 hover:bg-white/90 transition-all rounded-xl px-2.5 py-1.5 border border-white/50"
          >
            {profile?.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={profile.display_name}
                width={26}
                height={26}
                className="rounded-full object-cover ring-2 ring-white"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-pink-400 to-violet-400 flex items-center justify-center text-white text-xs font-bold">
                {profile?.display_name?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <span className="text-sm font-medium text-gray-700 hidden md:inline">
              {profile?.display_name}
            </span>
          </Link>
          <button
            onClick={handleSignOut}
            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
            title="Se déconnecter"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
