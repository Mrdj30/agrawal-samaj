import React, { useCallback, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, Eyebrow, Input, NoticeBanner } from "@/components";
import { useAndroidBack } from "@/hooks/useAndroidBack";
import { useAuth } from "@/auth/AuthContext";
import { colors, fonts } from "@/theme/tokens";

const DELIVERIES = [
  { label: "Recipient 01024", time: "11:30 AM", status: "Delivered" },
  { label: "Recipient 01027", time: "11:30 AM", status: "Delivered" },
  { label: "Recipient 01031", time: "11:31 AM", status: "Queued" },
  { label: "Recipient 01033", time: "11:31 AM", status: "Failed" },
];

export default function MobileBulkMessageScreen() {
  const router = useRouter();
  const { trustedAccount } = useAuth();
  const [step, setStep] = useState<"compose" | "preview" | "delivery">("compose");
  const [msgType, setMsgType] = useState<"Event" | "Shok Sandesh">("Event");
  const [message, setMessage] = useState(
    "Namaste! Join us for New Year Samaj Milan on Sunday, 10 January 2027 at 10:00 AM at Samaj Bhavan, Akola. — Akola Agrawal Samaj"
  );
  const [confirmed, setConfirmed] = useState(false);

  useAndroidBack(
    useCallback(() => {
      if (step === "delivery") {
        setStep("preview");
        return true;
      }
      if (step === "preview") {
        setStep("compose");
        return true;
      }
      return false;
    }, [step])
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
        <Badge label="Test mode" variant="saffron" />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          <Eyebrow>
            {step === "compose"
              ? "Communications / Compose"
              : step === "preview"
              ? "Communications / Preview"
              : "Communications / Delivery"}
          </Eyebrow>
          <Text style={styles.title}>
            {step === "compose"
              ? "Bulk WhatsApp"
              : step === "preview"
              ? "Message preview"
              : "Delivery status"}
          </Text>
        </View>

        {step === "compose" ? (
          <Card style={{ gap: 14 }}>
            <View style={styles.typeRow}>
              {(["Event", "Shok Sandesh"] as const).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setMsgType(t)}
                  style={[styles.chip, msgType === t && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      msgType === t && styles.chipTextActive,
                    ]}
                  >
                    {t}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Input
              label="Message"
              value={message}
              onChangeText={setMessage}
              multiline
              style={{ height: 112, paddingTop: 12, textAlignVertical: "top" }}
            />
            <NoticeBanner
              title="Simulated WhatsApp test mode"
              description="248 eligible opted-in recipients. Nothing is sent externally."
            />
            <Button
              label="Preview message"
              onPress={() => setStep("preview")}
              fullWidth
            />
          </Card>
        ) : step === "preview" ? (
          <Card style={{ gap: 14 }}>
            <Text style={styles.meta}>
              {msgType} · Opted-in members · Akola
            </Text>
            <View style={styles.previewBubble}>
              <Text style={styles.previewSender}>Akola Agrawal Samaj</Text>
              <Text style={styles.previewBody}>{message}</Text>
            </View>
            <View style={styles.confirmRow}>
              <Switch
                value={confirmed}
                onValueChange={setConfirmed}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
              <Text style={styles.confirmText}>
                I confirm this preview message (test mode — sends nothing).
              </Text>
            </View>
            <Button
              label="Simulate send (248 recipients)"
              disabled={!confirmed}
              onPress={() => setStep("delivery")}
              fullWidth
            />
            <Button
              label="Back to edit"
              variant="outline"
              onPress={() => setStep("compose")}
              fullWidth
            />
          </Card>
        ) : (
          <>
            <NoticeBanner
              title="Campaign simulated (nothing sent)"
              description="238 delivered · 8 queued · 2 failed out of 248 recipients."
            />
            <View style={styles.statsRow}>
              <Card style={styles.statBox}>
                <Text style={styles.statVal}>238</Text>
                <Text style={styles.meta}>Delivered</Text>
              </Card>
              <Card style={styles.statBox}>
                <Text style={styles.statVal}>8</Text>
                <Text style={styles.meta}>Queued</Text>
              </Card>
              <Card style={styles.statBox}>
                <Text style={styles.statVal}>2</Text>
                <Text style={styles.meta}>Failed</Text>
              </Card>
            </View>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              {DELIVERIES.map((row, idx) => (
                <View
                  key={row.label}
                  style={[
                    styles.deliveryRow,
                    idx < DELIVERIES.length - 1 && styles.rowBorder,
                  ]}
                >
                  <View>
                    <Text style={styles.rowTitle}>{row.label}</Text>
                    <Text style={styles.meta}>{row.time}</Text>
                  </View>
                  <Badge
                    label={row.status}
                    variant={
                      row.status === "Delivered"
                        ? "success"
                        : row.status === "Queued"
                        ? "saffron"
                        : "danger"
                    }
                  />
                </View>
              ))}
            </Card>
            <Button
              label="Compose new message"
              variant="secondary"
              onPress={() => {
                setConfirmed(false);
                setStep("compose");
              }}
              fullWidth
            />
          </>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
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
  typeRow: { flexDirection: "row", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.tint, borderColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  chipTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  previewBubble: {
    backgroundColor: colors.successTint,
    borderColor: colors.successBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 6,
  },
  previewSender: { fontFamily: fonts.semibold, fontSize: 13, color: colors.success },
  previewBody: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.ink },
  confirmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.tint,
    borderRadius: 12,
    padding: 12,
  },
  confirmText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.ink },
  statsRow: { flexDirection: "row", gap: 8 },
  statBox: { flex: 1, alignItems: "center", padding: 14, gap: 2 },
  statVal: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  deliveryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
});
