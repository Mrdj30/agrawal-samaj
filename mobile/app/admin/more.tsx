import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, Eyebrow, HeaderBar } from "@/components";
import { useAuth } from "@/auth/AuthContext";
import { apiRequest } from "@/lib/api";
import { colors, fonts } from "@/theme/tokens";

export default function AdminMoreScreen() {
  const router = useRouter();
  const { trustedAccount, lockSession, forgotPinAndReset } = useAuth();
  const [section, setSection] = useState<
    "menu" | "content" | "profile" | "security"
  >("menu");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [pendingSosCount, setPendingSosCount] = useState(0);
  const [pendingBusinessCount, setPendingBusinessCount] = useState(0);

  useEffect(() => {
    apiRequest<{
      ok?: boolean;
      pendingSosCount?: number;
      pendingBusinessCount?: number;
    }>("/api/admin/summary").then((res) => {
      if (res.ok && res.data) {
        if (typeof res.data.pendingSosCount === "number") {
          setPendingSosCount(res.data.pendingSosCount);
        }
        if (typeof res.data.pendingBusinessCount === "number") {
          setPendingBusinessCount(res.data.pendingBusinessCount);
        }
      }
    });
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar subtitle="Admin portal" />
      <ScrollView contentContainerStyle={styles.content}>
        {section !== "menu" ? (
          <Pressable onPress={() => setSection("menu")} style={styles.backRow}>
            <Ionicons name="arrow-back" size={18} color={colors.primary} />
            <Text style={styles.backText}>Back to More</Text>
          </Pressable>
        ) : null}

        {section === "content" ? (
          <Card style={{ gap: 10 }}>
            <Eyebrow>Administration</Eyebrow>
            <Text style={styles.title}>Content</Text>
            <Text style={styles.meta}>
              Manage Events / Karyakram, Shok Sandesh, and Important announcements.
            </Text>
            <View style={styles.listDivider}>
              <Text style={styles.rowTitle}>Important announcements</Text>
              <Text style={styles.meta}>Pinned at top of logged-in home.</Text>
            </View>
            <View style={styles.listDivider}>
              <Text style={styles.rowTitle}>Events / Karyakram</Text>
              <Text style={styles.meta}>Schedule, preview, and publish.</Text>
            </View>
            <View style={styles.listDivider}>
              <Text style={styles.rowTitle}>Shok Sandesh</Text>
              <Text style={styles.meta}>Plain and respectful, no animation.</Text>
            </View>
          </Card>
        ) : section === "profile" ? (
          <Card style={{ gap: 12 }}>
            <Eyebrow>Admin account</Eyebrow>
            <Text style={styles.title}>Admin profile</Text>
            <Badge label="Owner Admin" variant="primary" />
            <Text style={styles.rowTitle}>
              {trustedAccount?.name ?? "Samaj Administrator"}
            </Text>
            <Text style={styles.meta}>
              Email: {trustedAccount?.email ?? "admin@example.com"}
            </Text>
            <Text style={styles.meta}>
              Separate administrator account — no family record, member ID, or
              blood group.
            </Text>
          </Card>
        ) : section === "security" ? (
          <Card style={{ gap: 12 }}>
            <Eyebrow>Security</Eyebrow>
            <Text style={styles.title}>Account & security</Text>
            <Button
              label="Lock app (require PIN)"
              variant="outline"
              onPress={() => {
                lockSession();
                router.replace("/(auth)/login");
              }}
              fullWidth
            />
            <Button
              label="Reset PIN & sign out"
              variant="primary"
              style={{ backgroundColor: colors.danger }}
              onPress={async () => {
                await forgotPinAndReset();
                router.replace("/(auth)/login");
              }}
              fullWidth
            />
          </Card>
        ) : (
          <>
            <View style={{ gap: 4 }}>
              <Eyebrow>Admin portal</Eyebrow>
              <Text style={styles.title}>More</Text>
              <Text style={styles.meta}>
                {trustedAccount?.name ?? "Samaj Administrator"} ·{" "}
                {trustedAccount?.email ?? "admin@example.com"}
              </Text>
            </View>

            <View style={styles.grid}>
              {[
                {
                  key: "blood-sos",
                  label: "Blood SOS",
                  sub: "Pending & active",
                  icon: "water-outline" as const,
                  badge: pendingSosCount > 0 ? String(pendingSosCount) : "",
                  badgeVariant: "saffron" as const,
                  onPress: () => router.push("/admin/blood-sos"),
                },
                {
                  key: "business",
                  label: "Business",
                  sub: "Listings & approvals",
                  icon: "storefront-outline" as const,
                  badge: pendingBusinessCount > 0 ? String(pendingBusinessCount) : "",
                  badgeVariant: "saffron" as const,
                  onPress: () => router.push("/admin/business"),
                },
                {
                  key: "content",
                  label: "Content",
                  sub: "Events & Shok Sandesh",
                  icon: "document-text-outline" as const,
                  badge: "",
                  badgeVariant: "primary" as const,
                  onPress: () => setSection("content"),
                },
                {
                  key: "profile",
                  label: "Admin profile",
                  sub: "Name, email & role",
                  icon: "person-circle-outline" as const,
                  badge: "",
                  badgeVariant: "primary" as const,
                  onPress: () => setSection("profile"),
                },
                {
                  key: "security",
                  label: "Account & security",
                  sub: "PIN & lock settings",
                  icon: "key-outline" as const,
                  badge: "",
                  badgeVariant: "primary" as const,
                  onPress: () => setSection("security"),
                },
                {
                  key: "logout",
                  label: "Log out",
                  sub: "End admin session",
                  icon: "log-out-outline" as const,
                  badge: "",
                  badgeVariant: "danger" as const,
                  danger: true,
                  onPress: () => setConfirmLogout(true),
                },
              ].map((item) => (
                <Pressable
                  key={item.key}
                  onPress={item.onPress}
                  style={styles.tileWrap}
                >
                  <Card style={styles.tile}>
                    <View style={styles.tileTop}>
                      <View
                        style={[
                          styles.iconBox,
                          item.danger && { backgroundColor: colors.dangerTint },
                        ]}
                      >
                        <Ionicons
                          name={item.icon}
                          size={20}
                          color={item.danger ? colors.danger : colors.primary}
                        />
                      </View>
                      {item.badge ? (
                        <Badge label={item.badge} variant={item.badgeVariant} />
                      ) : null}
                    </View>
                    <View style={{ gap: 2 }}>
                      <Text
                        style={[
                          styles.rowTitle,
                          item.danger && { color: colors.danger },
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      <Text style={styles.tileSub} numberOfLines={2}>
                        {item.sub}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              ))}
            </View>

            {confirmLogout ? (
              <Card style={{ padding: 16, gap: 10 }}>
                <Text style={styles.rowTitle}>
                  Log out of the admin portal?
                </Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Button
                    label="Log out"
                    style={{ flex: 1, backgroundColor: colors.danger }}
                    onPress={async () => {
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
              </Card>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  content: { backgroundColor: colors.canvas, padding: 16, gap: 14, flexGrow: 1, paddingBottom: 32 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 },
  backText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  tileWrap: {
    width: "48.2%",
  },
  tile: {
    padding: 14,
    gap: 12,
    minHeight: 118,
    justifyContent: "space-between",
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  tileSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
  },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  listDivider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 2 },
});
