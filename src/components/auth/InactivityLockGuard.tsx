"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthContext";

const INACTIVITY_LOCK_MS = 4 * 60 * 1000; // 4 minutes
const HEARTBEAT_THROTTLE_MS = 30 * 1000; // 30 seconds
const LAST_ACTIVITY_STORAGE_KEY = "samaj_last_activity_at";

const PUBLIC_PATHS = [
  "/auth",
  "/verify-otp",
  "/setup-pin",
  "/request-membership",
  "/approval-pending",
];

function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
}

export function InactivityLockGuard() {
  const pathname = usePathname();
  const { user, hydrated } = useAuth();
  const lastHeartbeatRef = React.useRef(0);
  const redirectingRef = React.useRef(false);

  const lockNow = React.useCallback(() => {
    if (redirectingRef.current) return;
    redirectingRef.current = true;
    const current =
      window.location.pathname + window.location.search + window.location.hash;
    const nextParam = encodeURIComponent(current || "/directory");
    window.location.replace(`/auth?locked=1&next=${nextParam}`);
  }, []);

  React.useEffect(() => {
    if (!hydrated || !user || !pathname || isPublicAuthPath(pathname)) {
      return;
    }

    const readLastActivity = (): number => {
      try {
        const raw = window.localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
        const ts = raw ? Number(raw) : 0;
        return Number.isFinite(ts) ? ts : 0;
      } catch {
        return 0;
      }
    };

    const writeLastActivity = (ts: number) => {
      try {
        window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(ts));
      } catch {
        // Ignore restricted storage errors.
      }
    };

    const checkExpiry = (): boolean => {
      const last = readLastActivity();
      if (last > 0 && Date.now() - last > INACTIVITY_LOCK_MS) {
        lockNow();
        return true;
      }
      return false;
    };

    // Immediate check on mount / reload / tab reopen
    if (checkExpiry()) return;

    const sendHeartbeat = (force = false) => {
      const now = Date.now();
      if (!force && now - lastHeartbeatRef.current < HEARTBEAT_THROTTLE_MS) {
        return;
      }
      lastHeartbeatRef.current = now;
      void fetch("/api/auth/activity", { method: "POST" })
        .then((res) => {
          if (res.status === 401) {
            lockNow();
          }
        })
        .catch(() => {
          // Offline transient errors should not kick out an active user.
        });
    };

    // Record initial activity only if never recorded or still within window.
    // Avoid sending an extra heartbeat if we just pinged within the last 15s.
    const existingLast = readLastActivity();
    if (existingLast === 0) {
      writeLastActivity(Date.now());
      sendHeartbeat(true);
    } else if (Date.now() - existingLast > 15_000) {
      sendHeartbeat(true);
    }

    const onActivity = () => {
      if (checkExpiry()) return;
      writeLastActivity(Date.now());
      sendHeartbeat(false);
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === "hidden") {
        writeLastActivity(Date.now());
        return;
      }
      if (!checkExpiry()) {
        sendHeartbeat(true);
      }
    };

    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "keydown",
      "touchstart",
      "scroll",
    ];
    for (const evt of events) {
      window.addEventListener(evt, onActivity, { passive: true });
    }
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);

    const timer = window.setInterval(() => {
      checkExpiry();
    }, 5000);

    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, onActivity);
      }
      window.removeEventListener("focus", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.clearInterval(timer);
    };
  }, [hydrated, user, pathname, lockNow]);

  return null;
}
