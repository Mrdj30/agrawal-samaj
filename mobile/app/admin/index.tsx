import React, { useCallback } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, Eyebrow } from "@/components";
import { useAuth } from "@/auth/AuthContext";
import { useApprovalsStore } from "@/data/approvalsStore";
import { BIRTHDAYS_LIST, SITE_META } from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";

export default function MobileAdminOverviewScreen() {
  const router = useRouter();
  const { trustedAccount } = useAuth();
  const {
    pendingItems,
    pendingCount,
    totalFamilies,
    totalMembers,
    loading,
    refresh,
  } = useApprovalsStore();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  if (trustedAccount?.role !== "admin") {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.deniedWrap}>
          <Card style={{ alignItems: "center", gap: 10 }}>
            <Ionicons name="shield-outline" size={32} color={colors.danger} />
            <Text style={styles.deniedTitle}>Admin access required</Text>
            <Text style={styles.metaCenter}>
              This section is only available to approved Samaj admins.
            </Text>
            <Button label="Go back" onPress={() => router.back()} />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Badge label="Admin" variant="primary" />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={{ gap: 4 }}>
          <Eyebrow>Admin workspace</Eyebrow>
          <Text style={styles.title}>Admin overview</Text>
          <Text style={styles.meta}>{SITE_META.demoDate}</Text>
        </View>

        <View style={styles.kpiGrid}>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiVal}>{totalFamilies}</Text>
            <Text style={styles.meta}>Total families</Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiVal}>{totalMembers}</Text>
            <Text style={styles.meta}>Total members</Text>
          </Card>
          <Card
            style={[
              styles.kpiCard,
              {
                backgroundColor: colors.saffronTint,
                borderColor: colors.saffronBorder,
              },
            ]}
          >
            <Text style={styles.kpiVal}>{pendingCount}</Text>
            <Text style={styles.meta}>Pending approvals</Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiVal}>{BIRTHDAYS_LIST.length}</Text>
            <Text style={styles.meta}>Birthdays listed</Text>
          </Card>
        </View>

        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>Needs attention</Text>
          {pendingItems.length === 0 ? (
            <Text style={styles.meta}>No pending approvals right now.</Text>
          ) : (
            pendingItems.slice(0, 3).map((item) => (
              <View key={item.id} style={styles.row}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rowTitle}>
                    {item.type} · {item.title}
                  </Text>
                  <Text style={styles.meta}>
                    {item.ref} · {item.detail}
                  </Text>
                </View>
                <Badge label="Pending" variant="saffron" />
              </View>
            ))
          )}
          <Button
            label={`Review approvals (${pendingCount})`}
            onPress={() => router.push("/admin/approvals")}
            fullWidth
          />
        </Card>

        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>WhatsApp communications</Text>
          <Text style={styles.meta}>
            Test mode active — messages are simulated and nothing is sent externally.
          </Text>
          <Button
            label="Open bulk message"
            variant="secondary"
            onPress={() => router.push("/admin/bulk-message")}
            fullWidth
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  deniedWrap: { flex: 1, backgroundColor: colors.canvas, padding: 20, justifyContent: "center" },
  deniedTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  metaCenter: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: "center" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  content: { backgroundColor: colors.canvas, padding: 16, gap: 14, paddingBottom: 32 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiCard: { width: "48%", gap: 4, padding: 16 },
  kpiVal: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
});
