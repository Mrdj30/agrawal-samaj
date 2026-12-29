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

            <Card style={{ padding: 0, overflow: "hidden" }}>
              <Pressable
                onPress={() => router.push("/admin/blood-sos")}
                style={[styles.row, styles.rowBorder]}
              >
                <Ionicons name="water-outline" size={20} color={colors.primary} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rowTitle}>Blood SOS</Text>
                  <Text style={styles.meta}>
                    Pending, active, fulfilled & rejected requests
                  </Text>
                </View>
                {pendingSosCount > 0 ? (
                  <Badge label={String(pendingSosCount)} variant="saffron" />
                ) : null}
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              <Pressable
                onPress={() => router.push("/admin/business")}
                style={[styles.row, styles.rowBorder]}
              >
                <Ionicons name="storefront-outline" size={20} color={colors.primary} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rowTitle}>Business</Text>
                  <Text style={styles.meta}>
                    Pending, approved & rejected listings
                  </Text>
                </View>
                {pendingBusinessCount > 0 ? (
                  <Badge label={String(pendingBusinessCount)} variant="saffron" />
                ) : null}
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
              {[
                {
                  key: "content" as const,
                  label: "Content",
                  sub: "Events, Shok Sandesh, announcements",
                  icon: "document-text-outline" as const,
                },
                {
                  key: "profile" as const,
                  label: "Admin profile",
                  sub: "Name, email and role",
                  icon: "person-circle-outline" as const,
                },
                {
                  key: "security" as const,
                  label: "Account & security",
                  sub: "Lock app, PIN & trusted device",
                  icon: "key-outline" as const,
                },
              ].map((item, idx, arr) => (
                <Pressable
                  key={item.key}
                  onPress={() => setSection(item.key)}
                  style={[styles.row, idx < arr.length - 1 && styles.rowBorder]}
                >
                  <Ionicons name={item.icon} size={20} color={colors.primary} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.rowTitle}>{item.label}</Text>
                    <Text style={styles.meta}>{item.sub}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                </Pressable>
              ))}
            </Card>

            <Card style={{ padding: 16, gap: 10 }}>
              {confirmLogout ? (
                <>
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
                </>
              ) : (
                <Pressable
                  onPress={() => setConfirmLogout(true)}
                  style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 40 }}
                >
                  <Ionicons name="log-out-outline" size={20} color={colors.danger} />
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
              )}
            </Card>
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
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  listDivider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 2 },
});
