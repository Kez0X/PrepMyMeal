"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function usePartnerPresence(
  userId: string | null,
  partnerId: string | null,
  coupleId: string | null
): boolean {
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    if (!userId || !partnerId || !coupleId) return;

    const supabase = createClient();
    const channel = supabase.channel(`presence:couple:${coupleId}`, {
      config: { presence: { key: userId } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        setIsOnline(Array.isArray(state[partnerId]) && state[partnerId].length > 0);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [userId, partnerId, coupleId]);

  return isOnline;
}
