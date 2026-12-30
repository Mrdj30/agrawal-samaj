import React, { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Eyebrow } from "@/components";
import { PinKeypad } from "@/components/PinKeypad";
import { useAuth } from "@/auth/AuthContext";
import { type MobileAccount, validateStrongPin } from "@/auth/secureAuth";
import { apiRequest } from "@/lib/api";
import { colors, fonts } from "@/theme/tokens";

export default function SetupPinScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    name?: string;
    email?: string;
    memberCode?: string;
    role?: string;
  }>();
  const { pendingEmail, completePinSetup } = useAuth();
  const [step, setStep] = useState<"create" | "confirm">("create");
  const [firstPin, setFirstPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleCreateComplete = (pin: string) => {
    const weak = validateStrongPin(pin);
    if (weak) {
      setError(weak);
      setFirstPin("");
      return;
    }
    setError("");
    setStep("confirm");
  };

  const handleConfirmComplete = async (entered: string) => {
    if (saving) return;
    if (entered !== firstPin) {
      setError("PINs do not match. Please try again.");
      setConfirmPin("");
      return;
    }
    const email = (params.email || pendingEmail || "").trim().toLowerCase();
    if (!email) {
      setError("Session expired. Please sign in again.");
      return;
    }
    setSaving(true);
    setError("");
    const role: "admin" | "member" = params.role === "admin" ? "admin" : "member";
    // Store salted PIN hash ONLY on the server (never on device)
    const saveRes = await apiRequest<{ ok?: boolean; error?: string }>(
      "/api/mobile/pin",
      {
        method: "POST",
        body: {
          action: "setup",
          email,
          pin: entered,
          confirmPin: entered,
        },
      }
    );
    setSaving(false);
    if (!saveRes.ok) {
      setError(saveRes.error || "Unable to save PIN on server.");
      setConfirmPin("");
      return;
    }

    const account: MobileAccount = {
      email,
      name: params.name || email.split("@")[0],
      memberCode: params.memberCode || (role === "admin" ? "ADMIN" : "MEMBER"),
      status: "approved",
      role,
    };
    await completePinSetup(account, "");
    router.replace(role === "admin" ? "/admin" : "/(tabs)");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <View style={styles.head}>
            <View style={styles.iconBox}>
              <Ionicons
                name="shield-checkmark-outline"
                size={24}
                color={colors.primary}
              />
            </View>
            <Eyebrow color={colors.muted}>
              {step === "create" ? "Step 1 of 2" : "Step 2 of 2"}
            </Eyebrow>
            <Text style={styles.title}>
              {step === "create" ? "Create a 4-digit PIN" : "Confirm your PIN"}
            </Text>
            <Text style={styles.subtitle}>
              {step === "create"
                ? "Stored securely in device SecureStore. Avoid easy PINs like 0000, 1111 or 1234."
                : "Re-enter your PIN to confirm and unlock quickly next time."}
            </Text>
          </View>

          <PinKeypad
            value={step === "create" ? firstPin : confirmPin}
            onChange={(v) => {
              if (error) setError("");
              if (step === "create") setFirstPin(v);
              else setConfirmPin(v);
            }}
            onComplete={
              step === "create" ? handleCreateComplete : handleConfirmComplete
            }
            disabled={saving}
          />

          {saving ? (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.primary }}>
                Saving PIN...
              </Text>
            </View>
          ) : error ? (
            <Text style={styles.error}>{error}</Text>
          ) : null}

          {step === "confirm" ? (
            <Button
              label="Start over"
              variant="outline"
              onPress={() => {
                setStep("create");
                setFirstPin("");
                setConfirmPin("");
                setError("");
              }}
              style={{ marginTop: 12 }}
            />
          ) : null}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 20, flexGrow: 1, justifyContent: "center" },
  card: { padding: 24, gap: 16 },
  head: { alignItems: "center", gap: 6 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: "center",
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.danger,
    textAlign: "center",
  },
});
