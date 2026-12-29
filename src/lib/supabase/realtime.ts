"use client";

import * as React from "react";
import { createClient } from "./client";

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

const isSupabaseConfigured = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

/**
 * Subscribes to Supabase Realtime postgres_changes on the given tables
 * AND refetches automatically whenever the browser tab regains focus.
 */
export function useSupabaseRealtime(
  tables: RealtimeTable[],
  onChange: () => void
) {
  const callbackRef = React.useRef(onChange);
  callbackRef.current = onChange;

  const tablesKey = tables.join(",");

  React.useEffect(() => {
    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        callbackRef.current();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);

    if (!isSupabaseConfigured() || tables.length === 0) {
      return () => {
        window.removeEventListener("focus", handleFocus);
        document.removeEventListener("visibilitychange", handleFocus);
      };
    }

    const supabase = createClient();
    const channelName = `samaj-web-${tablesKey}-${Math.random().toString(36).slice(2, 7)}`;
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
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tablesKey]);
}
