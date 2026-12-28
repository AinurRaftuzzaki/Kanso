"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";

export interface PresenceUser {
  user_id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  online_at: string;
}

export type RealtimeStatus = "connecting" | "connected" | "disconnected";

interface UseBoardRealtimeOptions {
  boardId: string;
  currentUser: {
    id: string;
    email: string;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
}

export function useBoardRealtime({
  boardId,
  currentUser,
}: UseBoardRealtimeOptions): {
  onlineUsers: PresenceUser[];
  status: RealtimeStatus;
} {
  const queryClient = useQueryClient();
  const [onlineUsers, setOnlineUsers] = useState<PresenceUser[]>([]);
  const [status, setStatus] = useState<RealtimeStatus>("connecting");
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const { isConfigured } = getSupabaseEnv();
    if (!isConfigured) {
      return;
    }

    const supabase = createClient();

    function scheduleInvalidate(includeExtras = false) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ["board", boardId] });
        if (includeExtras) {
          void queryClient.invalidateQueries({ queryKey: ["card-extras"] });
        }
      }, 150);
    }

    const changesChannel = supabase
      .channel(`board-changes:${boardId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "lists",
          filter: `board_id=eq.${boardId}`,
        },
        () => scheduleInvalidate(false)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cards",
          filter: `board_id=eq.${boardId}`,
        },
        () => scheduleInvalidate(false)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "labels",
          filter: `board_id=eq.${boardId}`,
        },
        () => scheduleInvalidate(false)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "board_members",
          filter: `board_id=eq.${boardId}`,
        },
        () => scheduleInvalidate(false)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "card_labels" },
        () => scheduleInvalidate(false)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "card_assignees" },
        () => scheduleInvalidate(false)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "checklists" },
        () => scheduleInvalidate(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "checklist_items" },
        () => scheduleInvalidate(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments" },
        () => scheduleInvalidate(true)
      )
      .subscribe((subStatus) => {
        if (subStatus === "SUBSCRIBED") {
          setStatus("connected");
        } else if (
          subStatus === "CHANNEL_ERROR" ||
          subStatus === "TIMED_OUT" ||
          subStatus === "CLOSED"
        ) {
          setStatus("disconnected");
        }
      });

    const presenceChannel = supabase.channel(`board-presence:${boardId}`, {
      config: {
        presence: {
          key: currentUser?.id ?? "anonymous",
        },
      },
    });

    function syncPresenceState() {
      const state = presenceChannel.presenceState<PresenceUser>();
      const usersMap = new Map<string, PresenceUser>();
      for (const entries of Object.values(state)) {
        for (const entry of entries) {
          if (entry.user_id) {
            usersMap.set(entry.user_id, entry);
          }
        }
      }
      setOnlineUsers(Array.from(usersMap.values()));
    }

    presenceChannel
      .on("presence", { event: "sync" }, syncPresenceState)
      .on("presence", { event: "join" }, syncPresenceState)
      .on("presence", { event: "leave" }, syncPresenceState)
      .subscribe(async (subStatus) => {
        if (subStatus === "SUBSCRIBED" && currentUser) {
          await presenceChannel.track({
            user_id: currentUser.id,
            full_name: currentUser.full_name,
            email: currentUser.email,
            avatar_url: currentUser.avatar_url,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      void supabase.removeChannel(changesChannel);
      void supabase.removeChannel(presenceChannel);
    };
  }, [boardId, currentUser, queryClient]);

  return { onlineUsers, status };
}
