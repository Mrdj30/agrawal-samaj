import React, { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, Eyebrow } from "@/components";
import { useAuth } from "@/auth/AuthContext";
import { useApprovalsStore } from "@/data/approvalsStore";
import { colors, fonts } from "@/theme/tokens";

export default function MobileApprovalsScreen() {
  const router = useRouter();
  const { trustedAccount } = useAuth();
  const {
    pendingItems,
    pendingCount,
    loading,
    approveItem,
    rejectItem,
    refresh,
  } = useApprovalsStore();
  const [feedback, setFeedback] = useState("");

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  if (trustedAccount?.role !== "admin") {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.deniedWrap}>
          <Text style={styles.title}>Admin access required</Text>
          <Button label="Back" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>Admin overview</Text>
        </Pressable>
        <Badge
          label={`${pendingCount} pending`}
          variant={pendingCount > 0 ? "saffron" : "success"}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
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
          <Eyebrow>Approval queue</Eyebrow>
          <Text style={styles.title}>Approvals ({pendingCount})</Text>
          <Text style={styles.meta}>
            Review membership, Blood SOS, business and matrimonial submissions.
          </Text>
        </View>

        {feedback ? (
          <View style={styles.feedbackBox}>
            <Text style={styles.feedbackText}>{feedback}</Text>
          </View>
        ) : null}

        {pendingItems.length === 0 ? (
          <EmptyState
            title="All caught up"
            description="No pending approvals remaining."
          />
        ) : (
          <View style={{ gap: 12 }}>
            {pendingItems.map((item) => (
              <Card key={item.id} style={{ gap: 10 }}>
                <View style={styles.row}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.rowTitle}>
                      {item.type} · {item.title}
                    </Text>
                    <Text style={styles.meta}>{item.ref}</Text>
                    <Text style={styles.meta}>{item.detail}</Text>
                  </View>
                  <Badge label="Pending" variant="saffron" />
                </View>
                <View style={styles.btnRow}>
                  <Button
                    label="Approve"
                    onPress={async () => {
                      await approveItem(item.id);
                      setFeedback(`Approved ${item.title}.`);
                    }}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Reject"
                    variant="outline"
                    onPress={async () => {
                      await rejectItem(item.id);
                      setFeedback(`Rejected ${item.title}.`);
                    }}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  deniedWrap: { flex: 1, backgroundColor: colors.canvas, padding: 20, justifyContent: "center", gap: 12 },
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
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  feedbackBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.successBorder,
    backgroundColor: colors.successTint,
    padding: 12,
  },
  feedbackText: { fontFamily: fonts.medium, fontSize: 13, color: colors.success },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  btnRow: { flexDirection: "row", gap: 10 },
});
