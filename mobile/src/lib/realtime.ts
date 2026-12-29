import * as React from "react";
import { useFocusEffect } from "expo-router";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";

export type RealtimeTable =
  | "families"
  | "members"
  | "events"
  | "shok_sandesh"
  | "committee_members"
  | "site_content"
  | "gallery_albums"
  | "gallery_photos"
  | "businesses"
  | "matrimonial_profiles"
  | "blood_sos_requests"
  | "blood_donors"
  | "membership_requests";

/**
 * Subscribes to Supabase Realtime postgres_changes on the specified tables
 * AND automatically refetches whenever the mobile screen comes back into focus.
 */
export function useSupabaseRealtime(
  tables: RealtimeTable[],
  onChange: () => void
) {
  const callbackRef = React.useRef(onChange);
  callbackRef.current = onChange;

  const tablesKey = tables.join(",");

  // Refetch every time the screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      callbackRef.current();
    }, [])
  );

  // Live Supabase Realtime subscription when configured
  React.useEffect(() => {
    if (!isSupabaseConfigured() || tables.length === 0) return;

    const supabase = getSupabaseClient();
    const channelName = `samaj-mobile-${tablesKey}-${Math.random().toString(36).slice(2, 7)}`;
    const channel = supabase.channel(channelName);

    for (const table of tables) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => callbackRef.current()
      );
    }

    channel.subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tablesKey]);
}
