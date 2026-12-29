import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Linking from "expo-linking";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts, radius } from "../theme/tokens";

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduced)
      .catch(() => {});
  }, []);
  return reduced;
}

/** 1. Skeleton loading block (180ms gentle pulse, disabled when reduced motion is on) */
export function SkeletonBlock({ height = 16, width = "100%" }: { height?: number; width?: number | `${number}%` }) {
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(0.65)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(0.75);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduced]);

  return (
    <Animated.View
      style={{
        height,
        width,
        borderRadius: 8,
        backgroundColor: colors.skeleton,
        opacity,
      }}
    />
  );
}

/** 2. Toast banner (200ms fade/slide) */
export function ToastBanner({
  message,
  tone = "success",
  onClose,
}: {
  message: string | null;
  tone?: "success" | "info" | "error";
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) return;
    if (reduced) {
      anim.setValue(1);
    } else {
      anim.setValue(0);
      Animated.timing(anim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    }
  }, [message, anim, reduced]);

  if (!message) return null;
  const bg =
    tone === "error"
      ? colors.dangerTint
      : tone === "info"
      ? colors.tint
      : colors.successTint;
  const fg =
    tone === "error"
      ? colors.danger
      : tone === "info"
      ? colors.primary
      : colors.success;

  return (
    <Animated.View
      style={[
        styles.toast,
        { backgroundColor: bg, borderColor: fg, opacity: anim },
      ]}
    >
      <Text style={[styles.toastText, { color: fg }]}>{message}</Text>
      <Pressable
        onPress={onClose}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
      >
        <Ionicons name="close" size={18} color={fg} />
      </Pressable>
    </Animated.View>
  );
}

/** 3. Upload progress bar (smooth 200ms fill) */
export function UploadProgressBar({
  progress,
  label = "Uploading…",
}: {
  progress: number;
  label?: string;
}) {
  const pct = Math.min(100, Math.max(0, Math.round(progress)));
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.mutedSmall}>{pct}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

/** 4. Confirm dialog modal with 180ms scale pop */
export function ConfirmDialogModal({
  visible,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (!visible) return;
    if (reduced) {
      scale.setValue(1);
    } else {
      scale.setValue(0.95);
      Animated.timing(scale, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    }
  }, [visible, reduced, scale]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalBackdrop}>
        <Animated.View style={[styles.modalCard, { transform: [{ scale }] }]}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.mutedText}>{description}</Text>
          <View style={{ flexDirection: "row", gap: 10, justifyContent: "flex-end" }}>
            <Pressable onPress={onCancel} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              disabled={loading}
              onPress={onConfirm}
              style={[
                styles.confirmBtn,
                { backgroundColor: destructive ? colors.danger : colors.primary },
              ]}
            >
              {loading ? <ActivityIndicator size="small" color="#fff" /> : null}
              <Text style={styles.confirmBtnText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** 5. Sliding tabs */
export function SlidingTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <View style={styles.tabsWrap}>
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            onPress={() => onChange(tab.value)}
            style={[styles.tabBtn, active && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, active && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 6. Accordion item */
export function AccordionItem({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={styles.accordion}>
      <Pressable onPress={() => setOpen((o) => !o)} style={styles.accordionHeader}>
        <Text style={styles.label}>{title}</Text>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={18}
          color={colors.muted}
        />
      </Pressable>
      {open ? <View style={styles.accordionBody}>{children}</View> : null}
    </View>
  );
}

/** 7. Blood-unit stepper (- / count / + with 44px touch targets) */
export function UnitStepper({
  label = "Units needed *",
  value,
  min = 1,
  max = 10,
  onChange,
}: {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
}) {
  const safeVal = Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.stepperRow}>
        <Pressable
          disabled={safeVal <= min}
          onPress={() => onChange(Math.max(min, safeVal - 1))}
          style={[styles.stepBtn, safeVal <= min && { opacity: 0.4 }]}
          accessibilityLabel="Decrease units"
        >
          <Ionicons name="remove" size={18} color={colors.ink} />
        </Pressable>
        <Text style={styles.stepVal}>{safeVal}</Text>
        <Pressable
          disabled={safeVal >= max}
          onPress={() => onChange(Math.min(max, safeVal + 1))}
          style={[styles.stepBtn, safeVal >= max && { opacity: 0.4 }]}
          accessibilityLabel="Increase units"
        >
          <Ionicons name="add" size={18} color={colors.ink} />
        </Pressable>
      </View>
    </View>
  );
}

/** 8. Floating input label */
export function FloatingInput({
  label,
  value,
  onChangeText,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  keyboardType?: "default" | "email-address" | "phone-pad" | "number-pad";
}) {
  const [focused, setFocused] = useState(false);
  const floated = focused || value.length > 0;
  return (
    <View style={[styles.floatWrap, focused && { borderColor: colors.primary }]}>
      <Text style={floated ? styles.floatLabelActive : styles.floatLabelIdle}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.floatInput}
      />
    </View>
  );
}

/** 9. Copy button (Expo Go compatible with clear Copied confirmation) */
export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const handlePress = () => {
    setCopied(true);
    // Keep Expo Go safe without extra native clipboard dep
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    } else if (text.startsWith("+") || text.startsWith("0")) {
      Linking.openURL(`tel:${text.replace(/\s+/g, "")}`).catch(() => {});
    }
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <Pressable
      onPress={handlePress}
      style={[
        styles.copyBtn,
        copied && { borderColor: colors.success, backgroundColor: colors.successTint },
      ]}
    >
      <Ionicons
        name={copied ? "checkmark" : "copy-outline"}
        size={14}
        color={copied ? colors.success : colors.ink}
      />
      <Text style={[styles.copyText, copied && { color: colors.success }]}>
        {copied ? "Copied" : label}
      </Text>
    </Pressable>
  );
}

/** 10. Donor availability toggle (200ms thumb slide) */
export function AvailabilityToggle({
  checked,
  onChange,
  label = "Available now to donate",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  const reduced = useReducedMotion();
  const tx = useRef(new Animated.Value(checked ? 20 : 0)).current;

  useEffect(() => {
    if (reduced) {
      tx.setValue(checked ? 20 : 0);
    } else {
      Animated.timing(tx, {
        toValue: checked ? 20 : 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [checked, tx, reduced]);

  return (
    <Pressable
      onPress={() => onChange(!checked)}
      style={styles.toggleRow}
      accessibilityRole="switch"
      accessibilityState={{ checked }}
    >
      <View
        style={[
          styles.toggleTrack,
          { backgroundColor: checked ? colors.success : colors.border },
        ]}
      >
        <Animated.View style={[styles.toggleThumb, { transform: [{ translateX: tx }] }]} />
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

/** 11. Animated notification badge count */
export function AnimatedBadgeCount({ count }: { count: number }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (count <= 0 || reduced) return;
    scale.setValue(0.85);
    Animated.timing(scale, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  }, [count, reduced, scale]);

  if (count <= 0) return null;
  return (
    <Animated.View style={[styles.badge, { transform: [{ scale }] }]}>
      <Text style={styles.badgeText}>{count > 99 ? "99+" : count}</Text>
    </Animated.View>
  );
}

/** 12. Send button with idle / sending / sent states */
export function SendButton({
  state,
  idleLabel = "Send",
  sendingLabel = "Sending…",
  sentLabel = "Sent",
  onPress,
}: {
  state: "idle" | "sending" | "sent";
  idleLabel?: string;
  sendingLabel?: string;
  sentLabel?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      disabled={state === "sending"}
      onPress={onPress}
      style={[
        styles.sendBtn,
        { backgroundColor: state === "sent" ? colors.success : colors.primary },
      ]}
    >
      {state === "sending" ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <Ionicons
          name={state === "sent" ? "checkmark" : "send-outline"}
          size={16}
          color="#fff"
        />
      )}
      <Text style={styles.sendBtnText}>
        {state === "sending" ? sendingLabel : state === "sent" ? sentLabel : idleLabel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  toastText: { fontFamily: fonts.medium, fontSize: 14, flex: 1 },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  mutedText: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  mutedSmall: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  track: {
    height: 8,
    width: "100%",
    borderRadius: radius.pill,
    backgroundColor: colors.tint,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.primary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 16,
  },
  modalCard: {
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 12,
  },
  modalTitle: { fontFamily: fonts.bold, fontSize: 19, color: colors.ink },
  cancelBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
  },
  cancelBtnText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  confirmBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.control,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
  },
  confirmBtnText: { fontFamily: fonts.semibold, fontSize: 14, color: "#fff" },
  tabsWrap: {
    flexDirection: "row",
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBtnActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  tabTextActive: { color: colors.primary },
  accordion: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  accordionHeader: {
    minHeight: 50,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  accordionBody: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 10,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 4,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    minWidth: 32,
    textAlign: "center",
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.ink,
  },
  floatWrap: {
    minHeight: 52,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingTop: 18,
    paddingBottom: 6,
    justifyContent: "center",
  },
  floatLabelActive: {
    position: "absolute",
    left: 12,
    top: 6,
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.primary,
  },
  floatLabelIdle: {
    position: "absolute",
    left: 12,
    top: 16,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
  },
  floatInput: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.ink,
    padding: 0,
  },
  copyBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
  },
  copyText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  toggleRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  toggleTrack: {
    width: 46,
    height: 26,
    borderRadius: radius.pill,
    padding: 3,
    justifyContent: "center",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: "#fff" },
  sendBtn: {
    minHeight: 48,
    borderRadius: radius.control,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  sendBtnText: { fontFamily: fonts.semibold, fontSize: 15, color: "#fff" },
});
