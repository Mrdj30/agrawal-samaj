import React, { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/auth/AuthContext";
import { colors, fonts, radius, spacing } from "@/theme/tokens";
import { Button } from "./Button";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function NoticeBanner({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View style={styles.notice}>
      <View style={styles.iconBox}>
        <Ionicons name="lock-closed-outline" size={16} color={colors.primary} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.desc}>{description}</Text>
      </View>
    </View>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name="search-outline" size={22} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDesc}>{description}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} style={{ marginTop: 16 }} />
      ) : null}
    </View>
  );
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <View style={styles.stateCard} accessibilityRole="progressbar">
      <ActivityIndicator size="small" color={colors.primary} />
      <Text style={styles.emptyDesc}>{label}</Text>
    </View>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "Please check your connection and try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View
        style={[
          styles.emptyIcon,
          { backgroundColor: colors.dangerTint },
        ]}
      >
        <Ionicons name="alert-circle-outline" size={22} color={colors.danger} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDesc}>{description}</Text>
      {onRetry ? (
        <Button label="Try again" onPress={onRetry} style={{ marginTop: 16 }} />
      ) : null}
    </View>
  );
}

export function HeaderBar({ subtitle }: { subtitle?: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { trustedAccount, forgotPinAndReset } = useAuth();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const displayName = trustedAccount?.name ?? "Member";
  const initials = getInitials(displayName);
  const memberCode = trustedAccount?.memberCode ?? "M-1024";
  const isAdmin = trustedAccount?.role === "admin";

  const closeSheet = () => {
    setSheetOpen(false);
    setConfirmLogout(false);
  };

  return (
    <View style={styles.header}>
      <View style={styles.brandRow}>
        <View style={styles.logoMark}>
          <Ionicons name="people" size={18} color={colors.white} />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.brandText} numberOfLines={1}>
            Akola Agrawal Samaj
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Pressable
          onPress={() => router.push("/notifications")}
          accessibilityLabel="Notifications"
          hitSlop={8}
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="notifications-outline" size={22} color={colors.muted} />
        </Pressable>

        <Pressable
          onPress={() => setSheetOpen(true)}
          accessibilityLabel={`Account menu for ${displayName}`}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontFamily: fonts.bold,
                fontSize: 13,
                color: colors.white,
              }}
            >
              {initials}
            </Text>
          </View>
        </Pressable>
      </View>

      <Modal
        visible={sheetOpen}
        transparent
        animationType="slide"
        onRequestClose={closeSheet}
      >
        <Pressable
          onPress={closeSheet}
          style={{
            flex: 1,
            backgroundColor: "rgba(38, 27, 31, 0.35)",
            justifyContent: "flex-end",
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingHorizontal: 20,
              paddingTop: 10,
              paddingBottom: Math.max(24, insets.bottom + 12),
              gap: 4,
            }}
          >
            {/* Bottom-sheet grab handle */}
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.border,
                alignSelf: "center",
                marginBottom: 10,
              }}
            />
            <View
              style={{
                paddingBottom: 14,
                marginBottom: 4,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.bold,
                  fontSize: 18,
                  color: colors.ink,
                }}
              >
                {displayName}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.regular,
                  fontSize: 13,
                  color: colors.muted,
                  marginTop: 2,
                }}
              >
                {isAdmin
                  ? `${trustedAccount?.email ?? "admin@example.com"} · Admin`
                  : `${memberCode} · Member`}
              </Text>
            </View>

            {confirmLogout ? (
              <View style={{ paddingVertical: 10, gap: 12 }}>
                <Text
                  style={{
                    fontFamily: fonts.medium,
                    fontSize: 15,
                    color: colors.ink,
                  }}
                >
                  Log out and clear your PIN session on this device?
                </Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Button
                    label="Log out"
                    variant="primary"
                    style={{ flex: 1, backgroundColor: colors.danger }}
                    onPress={async () => {
                      closeSheet();
                      await forgotPinAndReset();
                      router.replace("/(auth)/login");
                    }}
                  />
                  <Button
                    label="Cancel"
                    variant="outline"
                    style={{ flex: 1 }}
                    onPress={() => setConfirmLogout(false)}
                  />
                </View>
              </View>
            ) : (
              <>
                {(isAdmin
                  ? [
                      {
                        label: "Admin profile",
                        icon: "shield-checkmark-outline" as const,
                        onPress: () => {
                          closeSheet();
                          router.push("/admin");
                        },
                      },
                      {
                        label: "Account & security",
                        icon: "key-outline" as const,
                        onPress: () => {
                          closeSheet();
                          router.push("/(tabs)/profile?tab=security");
                        },
                      },
                    ]
                  : [
                      {
                        label: "My Profile",
                        icon: "person-outline" as const,
                        onPress: () => {
                          closeSheet();
                          router.push("/(tabs)/profile");
                        },
                      },
                      {
                        label: "My Family",
                        icon: "people-outline" as const,
                        onPress: () => {
                          closeSheet();
                          router.push("/my-family");
                        },
                      },
                      {
                        label: "Account & security",
                        icon: "key-outline" as const,
                        onPress: () => {
                          closeSheet();
                          router.push("/(tabs)/profile?tab=security");
                        },
                      },
                    ]
                ).map((item) => (
                  <Pressable
                    key={item.label}
                    onPress={item.onPress}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      minHeight: 48,
                      paddingHorizontal: 8,
                      borderRadius: radius.control,
                      backgroundColor: pressed ? colors.canvas : "transparent",
                    })}
                  >
                    <Ionicons name={item.icon} size={20} color={colors.ink} />
                    <Text
                      style={{
                        fontFamily: fonts.medium,
                        fontSize: 15,
                        color: colors.ink,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}

                <View
                  style={{
                    height: 1,
                    backgroundColor: colors.border,
                    marginVertical: 6,
                  }}
                />

                <Pressable
                  onPress={() => setConfirmLogout(true)}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    minHeight: 48,
                    paddingHorizontal: 8,
                    borderRadius: radius.control,
                    backgroundColor: pressed ? colors.dangerTint : "transparent",
                  })}
                >
                  <Ionicons
                    name="log-out-outline"
                    size={20}
                    color={colors.danger}
                  />
                  <Text
                    style={{
                      fontFamily: fonts.semibold,
                      fontSize: 15,
                      color: colors.danger,
                    }}
                  >
                    Log out
                  </Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: "row",
    gap: spacing.s12,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.tint,
    borderWidth: 1,
    borderColor: colors.tintBorder,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.primary,
  },
  desc: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  empty: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: "center",
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.ink,
  },
  emptyDesc: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 60,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  stateCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.s12,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.s12,
    flex: 1,
    paddingRight: 8,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.muted,
  },
});
