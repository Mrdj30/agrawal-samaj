import React, { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Card, Eyebrow, HeaderBar } from "@/components";
import { useAuth } from "@/auth/AuthContext";
import { colors, fonts, radius } from "@/theme/tokens";

export default function ProfileTab() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { trustedAccount, lockSession, forgotPinAndReset } = useAuth();
  const [activeTab, setActiveTab] = useState<"profile" | "security">(
    params.tab === "security" ? "security" : "profile"
  );

  useEffect(() => {
    if (params.tab === "security") setActiveTab("security");
    else if (params.tab === "profile") setActiveTab("profile");
  }, [params.tab]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar subtitle="Member account" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Slim ~80px header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.card,
            paddingHorizontal: 16,
            paddingVertical: 14,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.white }}>
              {(trustedAccount?.name ?? "M")
                .trim()
                .split(/\s+/)
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>
                {trustedAccount?.name ?? "Member"}
              </Text>
              <View
                style={{
                  backgroundColor: colors.successTint,
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                }}
              >
                <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: colors.success }}>
                  Approved
                </Text>
              </View>
            </View>
            <Text style={styles.subtitle}>
              {trustedAccount?.memberCode ?? "M-1024"} · {trustedAccount?.email ?? ""}
            </Text>
          </View>
        </View>

        <View style={styles.tabRow}>
          <Pressable
            onPress={() => setActiveTab("profile")}
            style={[
              styles.tabBtn,
              activeTab === "profile" && styles.tabBtnActive,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "profile" && styles.tabTextActive,
              ]}
            >
              Profile
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab("security")}
            style={[
              styles.tabBtn,
              activeTab === "security" && styles.tabBtnActive,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "security" && styles.tabTextActive,
              ]}
            >
              Account & security
            </Text>
          </Pressable>
        </View>

        {activeTab === "profile" ? (
          <Card style={{ padding: 0, overflow: "hidden" }}>
            <Pressable
              onPress={() => router.push("/edit-profile")}
              style={[styles.row, styles.rowBorder]}
            >
              <View style={styles.copy}>
                <Text style={styles.rowTitle}>Edit profile</Text>
                <Text style={styles.rowDesc}>
                  Personal details, parents&apos; names, DOB & blood donor status
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={() => router.push("/my-family")}
              style={styles.row}
            >
              <View style={styles.copy}>
                <Text style={styles.rowTitle}>My Family</Text>
                <Text style={styles.rowDesc}>
                  Add and update members in your family
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          </Card>
        ) : (
          <Card style={{ padding: 0, overflow: "hidden" }}>
            <Pressable
              onPress={() => {
                lockSession();
                router.replace("/(auth)/login");
              }}
              style={[styles.row, styles.rowBorder]}
            >
              <View style={styles.copy}>
                <Text style={styles.rowTitle}>Lock app</Text>
                <Text style={styles.rowDesc}>
                  Require PIN or fingerprint to reopen
                </Text>
              </View>
              <Ionicons name="lock-closed-outline" size={18} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={async () => {
                await forgotPinAndReset();
                router.replace("/(auth)/login");
              }}
              style={styles.row}
            >
              <View style={styles.copy}>
                <Text style={[styles.rowTitle, { color: colors.danger }]}>
                  Reset PIN / Sign out
                </Text>
                <Text style={styles.rowDesc}>
                  Clears SecureStore and requires email OTP next time
                </Text>
              </View>
              <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            </Pressable>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  content: {
    backgroundColor: colors.canvas,
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  headerBlock: { gap: 4 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  approvedBanner: {
    backgroundColor: colors.successTint,
    borderColor: colors.successBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: 16,
    gap: 2,
  },
  approvedTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.success,
  },
  approvedSub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.ink,
  },
  tabRow: {
    flexDirection: "row",
    gap: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBtn: {
    minHeight: 44,
    justifyContent: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    marginBottom: -1,
  },
  tabBtnActive: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.muted,
  },
  tabTextActive: {
    color: colors.primary,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  copy: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  rowDesc: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});
