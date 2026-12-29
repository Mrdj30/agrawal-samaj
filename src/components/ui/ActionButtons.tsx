"use client";

import * as React from "react";
import {
  Check,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";

function normalizeDialNumber(raw: string): string {
  return raw.replace(/[^+\d]/g, "");
}

function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildGoogleMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    query
  )}`;
}

interface ActionBtnBaseProps {
  label?: string;
  className?: string;
  size?: "sm" | "md";
}

function useTransientActionFeedback() {
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle");
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const trigger = (cb: () => void) => {
    if (state === "loading") return;
    setState("loading");
    setTimeout(() => {
      cb();
      setState("done");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setState("idle"), 2000);
    }, 180);
  };

  return { state, trigger };
}

export function CallButton({
  phone,
  label = "Call",
  className = "",
  size = "sm",
}: ActionBtnBaseProps & { phone: string }) {
  const { state, trigger } = useTransientActionFeedback();
  const clean = normalizeDialNumber(phone);
  if (!clean) return null;

  const pad =
    size === "sm"
      ? "min-h-[44px] sm:min-h-[38px] px-3.5 text-[14px]"
      : "min-h-[48px] px-4 text-[15px]";

  return (
    <button
      type="button"
      disabled={state === "loading"}
      onClick={() =>
        trigger(() => {
          window.location.href = `tel:${clean}`;
        })
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-surface font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98] disabled:opacity-70 cursor-pointer ${pad} ${className}`}
    >
      {state === "loading" ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : state === "done" ? (
        <Check className="h-4 w-4 text-success" aria-hidden="true" />
      ) : (
        <Phone className="h-4 w-4" aria-hidden="true" />
      )}
      <span>
        {state === "loading"
          ? "Opening…"
          : state === "done"
          ? "Dialer opened"
          : label}
      </span>
    </button>
  );
}

export function WhatsAppButton({
  phone,
  message = "Namaskar, I am reaching out via the Akola Agrawal Samaj portal.",
  label = "WhatsApp",
  className = "",
  size = "sm",
}: ActionBtnBaseProps & { phone: string; message?: string }) {
  const { state, trigger } = useTransientActionFeedback();
  const clean = normalizeWhatsappNumber(phone);
  if (!clean) return null;

  const pad =
    size === "sm"
      ? "min-h-[44px] sm:min-h-[38px] px-3.5 text-[14px]"
      : "min-h-[48px] px-4 text-[15px]";

  return (
    <button
      type="button"
      disabled={state === "loading"}
      onClick={() =>
        trigger(() => {
          const url = `https://wa.me/${clean}?text=${encodeURIComponent(
            message
          )}`;
          window.open(url, "_blank", "noopener,noreferrer");
        })
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-success/30 bg-surface font-semibold text-success transition-colors hover:bg-success/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success active:scale-[0.98] disabled:opacity-70 cursor-pointer ${pad} ${className}`}
    >
      {state === "loading" ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : state === "done" ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
      )}
      <span>
        {state === "loading"
          ? "Opening…"
          : state === "done"
          ? "WhatsApp opened"
          : label}
      </span>
    </button>
  );
}

export function DirectionsButton({
  destination,
  label = "Get directions",
  variant = "outline",
  className = "",
  size = "sm",
}: ActionBtnBaseProps & {
  destination: string;
  variant?: "outline" | "dark";
}) {
  const { state, trigger } = useTransientActionFeedback();
  if (!destination.trim()) return null;

  const pad =
    size === "sm"
      ? "min-h-[44px] sm:min-h-[38px] px-3.5 text-[14px]"
      : "min-h-[48px] px-4 text-[15px]";

  const tone =
    variant === "dark"
      ? "border border-white/30 bg-white/10 text-white hover:bg-white/20 focus-visible:ring-white"
      : "border border-border bg-surface text-ink hover:border-primary/40 hover:bg-tint focus-visible:ring-primary";

  return (
    <button
      type="button"
      disabled={state === "loading"}
      onClick={() =>
        trigger(() => {
          window.open(
            buildGoogleMapsUrl(destination),
            "_blank",
            "noopener,noreferrer"
          );
        })
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 disabled:opacity-70 cursor-pointer ${tone} ${pad} ${className}`}
    >
      {state === "loading" ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : state === "done" ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <MapPin className="h-4 w-4" aria-hidden="true" />
      )}
      <span>
        {state === "loading"
          ? "Opening…"
          : state === "done"
          ? "Maps opened"
          : label}
      </span>
    </button>
  );
}
