import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, Eyebrow } from "@/components";
import { useAuth } from "@/auth/AuthContext";
import { colors, fonts } from "@/theme/tokens";

export default function ApprovalPendingScreen() {
  const router = useRouter();
  const { pendingRequest } = useAuth();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <View style={styles.iconBox}>
            <Ionicons name="time-outline" size={24} color={colors.primary} />
          </View>
          <Eyebrow color={colors.muted}>Request received</Eyebrow>
          <Text style={styles.title}>Approval pending</Text>
          <Text style={styles.subtitle}>
            Your membership request is with the Samaj team. You&apos;ll be
            notified once it&apos;s approved.
          </Text>

          <View style={{ marginTop: 10, gap: 8 }}>
            <Badge label="PENDING REVIEW" variant="saffron" />
            <Text style={styles.ref}>
              Reference: {pendingRequest?.referenceCode ?? "M-1042"}
            </Text>
            {pendingRequest?.fullName ? (
              <Text style={styles.meta}>
                {pendingRequest.fullName} · {pendingRequest.gotra} gotra
              </Text>
            ) : null}
          </View>

          <Button
            label="Back to sign in"
            onPress={() => router.replace("/(auth)/login")}
            fullWidth
            style={{ marginTop: 20 }}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 20, flexGrow: 1, justifyContent: "center" },
  card: { padding: 24, gap: 8 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  ref: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});
