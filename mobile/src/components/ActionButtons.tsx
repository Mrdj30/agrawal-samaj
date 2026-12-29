import React, { useState, useRef, useEffect } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme/tokens";

function cleanDial(raw: string): string {
  return raw.replace(/[^+\d]/g, "");
}

function cleanWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

export function buildGoogleMapsUrl(destination: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    destination
  )}`;
}

function useActionFeedback() {
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const run = async (url: string) => {
    if (state === "loading") return;
    setState("loading");
    try {
      await Linking.openURL(url);
      setState("done");
    } catch {
      setState("idle");
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };

  return { state, run };
}

export function CallButton({
  phone,
  label = "Call",
}: {
  phone: string;
  label?: string;
}) {
  const { state, run } = useActionFeedback();
  const clean = cleanDial(phone);
  if (!clean) return null;

  return (
    <Pressable
      onPress={() => run(`tel:${clean}`)}
      style={({ pressed }) => [
        styles.btn,
        styles.callBtn,
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {state === "loading" ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <Ionicons
          name={state === "done" ? "checkmark" : "call-outline"}
          size={16}
          color={state === "done" ? colors.success : colors.primary}
        />
      )}
      <Text style={[styles.label, { color: state === "done" ? colors.success : colors.primary }]}>
        {state === "loading" ? "Opening…" : state === "done" ? "Opened" : label}
      </Text>
    </Pressable>
  );
}

export function WhatsAppButton({
  phone,
  message = "Namaskar, I am reaching out via Akola Agrawal Samaj app.",
  label = "WhatsApp",
}: {
  phone: string;
  message?: string;
  label?: string;
}) {
  const { state, run } = useActionFeedback();
  const clean = cleanWhatsapp(phone);
  if (!clean) return null;

  return (
    <Pressable
      onPress={() =>
        run(`https://wa.me/${clean}?text=${encodeURIComponent(message)}`)
      }
      style={({ pressed }) => [
        styles.btn,
        styles.waBtn,
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {state === "loading" ? (
        <ActivityIndicator size="small" color={colors.success} />
      ) : (
        <Ionicons
          name={state === "done" ? "checkmark" : "logo-whatsapp"}
          size={16}
          color={colors.success}
        />
      )}
      <Text style={[styles.label, { color: colors.success }]}>
        {state === "loading" ? "Opening…" : state === "done" ? "Opened" : label}
      </Text>
    </Pressable>
  );
}

export function DirectionsButton({
  destination,
  label = "Get directions",
  dark = false,
}: {
  destination: string;
  label?: string;
  dark?: boolean;
}) {
  const { state, run } = useActionFeedback();
  if (!destination.trim()) return null;

  const fg = dark ? colors.white : colors.ink;
  return (
    <Pressable
      onPress={() => run(buildGoogleMapsUrl(destination))}
      style={({ pressed }) => [
        styles.btn,
        dark ? styles.dirBtnDark : styles.dirBtn,
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {state === "loading" ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <Ionicons
          name={state === "done" ? "checkmark" : "navigate-outline"}
          size={16}
          color={fg}
        />
      )}
      <Text style={[styles.label, { color: fg }]}>
        {state === "loading" ? "Opening…" : state === "done" ? "Maps opened" : label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  callBtn: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  waBtn: {
    backgroundColor: colors.surface,
    borderColor: "rgba(35,100,71,0.35)",
  },
  dirBtn: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  dirBtnDark: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderColor: "rgba(255,255,255,0.32)",
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
});
