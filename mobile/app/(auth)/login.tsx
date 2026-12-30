import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, Eyebrow, Input } from "@/components";
import { PinKeypad } from "@/components/PinKeypad";
import { useAuth } from "@/auth/AuthContext";
import {
  isBiometricsAvailable,
  promptBiometrics,
} from "@/auth/secureAuth";
import { apiRequest } from "@/lib/api";
import { colors, fonts } from "@/theme/tokens";

export default function LoginScreen() {
  const router = useRouter();
  const {
    trustedAccount,
    hasPin,
    setPendingEmail,
    unlockWithPin,
    unlockSession,
    forgotPinAndReset,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    if (trustedAccount && hasPin) {
      isBiometricsAvailable().then(setBioAvailable);
    }
  }, [trustedAccount, hasPin]);

  const handleSendOtp = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.includes("@")) {
      setError("Enter your registered email address.");
      return;
    }
    setSending(true);
    setError("");
    const res = await apiRequest<{
      ok?: boolean;
      status?: "pending" | "rejected" | "unregistered";
      error?: string;
    }>("/api/mobile/auth", {
      method: "POST",
      body: { action: "send-otp", email: trimmed },
    });
    setSending(false);

    if (res.unreachable) {
      setError(res.error || "Cannot reach server.");
      return;
    }
    if (!res.ok) {
      if (res.data?.status === "pending") {
        setError("Your request is waiting for approval.");
      } else if (res.data?.status === "rejected") {
        setError(res.data.error || "Your application was rejected.");
      } else {
        setError("Account not found for this email. Request membership below.");
      }
      return;
    }
    setPendingEmail(trimmed);
    router.push("/(auth)/verify-otp");
  };

  const handlePinComplete = async (entered: string) => {
    if (verifyingPin) return;
    setVerifyingPin(true);
    setPinError("");
    const res = await unlockWithPin(entered);
    setVerifyingPin(false);
    if (res.ok) {
      const role = res.account?.role ?? trustedAccount?.role;
      router.replace(role === "admin" ? "/admin" : "/(tabs)");
      return;
    }
    setPin("");
    if (res.unreachable) {
      setPinError(res.error || "Cannot reach server. Please check connection.");
    } else if (res.locked) {
      setPinError(
        res.error ||
          "5 wrong attempts reached. Please sign in again with email OTP."
      );
    } else {
      setPinError(
        res.error ||
          `Incorrect PIN. ${res.attemptsRemaining} ${
            res.attemptsRemaining === 1 ? "attempt" : "attempts"
          } remaining.`
      );
    }
  };

  const handleBiometric = async () => {
    const ok = await promptBiometrics();
    if (ok) {
      unlockSession();
      router.replace(trustedAccount?.role === "admin" ? "/admin" : "/(tabs)");
    }
  };

  const handleForgotPin = async () => {
    const prevEmail = trustedAccount?.email ?? "";
    await forgotPinAndReset();
    if (prevEmail) {
      setPendingEmail(prevEmail);
      router.push("/(auth)/verify-otp");
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandRow}>
            <View style={styles.logoMark}>
              <Ionicons name="people" size={18} color={colors.white} />
            </View>
            <Text style={styles.brandText}>Akola Agrawal Samaj</Text>
          </View>

          {trustedAccount && hasPin ? (
            /* TRUSTED DEVICE: PIN + Fingerprint */
            <Card style={styles.card}>
              <View style={styles.centerHead}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {trustedAccount.name.charAt(0)}
                  </Text>
                </View>
                <Badge
                  label={trustedAccount.role === "admin" ? "Admin" : "Member"}
                  variant="primary"
                />
                <Text style={styles.title}>{trustedAccount.name}</Text>
                <Text style={styles.subtitle}>
                  Enter your 4-digit PIN or use fingerprint
                </Text>
              </View>

              <PinKeypad
                value={pin}
                onChange={(v) => {
                  setPin(v);
                  if (pinError) setPinError("");
                }}
                onComplete={handlePinComplete}
                disabled={verifyingPin}
                showBiometric={bioAvailable}
                onBiometricPress={handleBiometric}
              />

              {verifyingPin ? (
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8 }}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.primary }}>
                    Verifying PIN...
                  </Text>
                </View>
              ) : pinError ? (
                <Text style={styles.error}>{pinError}</Text>
              ) : null}

              <View style={styles.linksRow}>
                <Pressable onPress={handleForgotPin} style={styles.linkHit}>
                  <Text style={styles.linkText}>Forgot PIN</Text>
                </Pressable>
                <Text style={styles.dot}>·</Text>
                <Pressable
                  onPress={async () => {
                    await forgotPinAndReset();
                    setPin("");
                    setPinError("");
                  }}
                  style={styles.linkHit}
                >
                  <Text style={styles.linkMuted}>Use another account</Text>
                </Pressable>
              </View>
            </Card>
          ) : (
            /* FIRST LOGIN: Gmail + Email OTP */
            <>
              <Card style={styles.card}>
                <View style={styles.lockBox}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <Eyebrow color={colors.muted}>Members only</Eyebrow>
                <Text style={styles.titleLeft}>Welcome to the Samaj</Text>
                <Text style={styles.subtitleLeft}>
                  Enter your registered Gmail address. Approved members only.
                </Text>

                {pinError ? (
                  <Text style={styles.errorLeft}>{pinError}</Text>
                ) : null}

                <View style={{ marginTop: 18, gap: 14 }}>
                  <Input
                    label="Registered Gmail address"
                    value={email}
                    onChangeText={(t) => {
                      setEmail(t);
                      if (error) setError("");
                    }}
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  {error ? <Text style={styles.errorLeft}>{error}</Text> : null}
                  <Button
                    label={sending ? "Checking..." : "Send email OTP"}
                    onPress={handleSendOtp}
                    disabled={sending}
                    fullWidth
                  />
                </View>

                <Pressable
                  onPress={() => router.push("/(auth)/request-membership")}
                  style={{ marginTop: 16 }}
                >
                  <Text style={styles.linkText}>
                    New to the Samaj? Request membership
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => router.push("/(auth)/home")}
                  style={{
                    marginTop: 12,
                    paddingTop: 12,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    minHeight: 44,
                  }}
                >
                  <Text style={styles.linkMuted}>
                    View events, announcements & trustees
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.primary}
                  />
                </Pressable>
              </Card>

              <Card style={styles.demoCard}>
                <Eyebrow color={colors.muted}>Test emails (OTP: 123456)</Eyebrow>
                {[
                  { email: "admin@example.com", role: "Admin" },
                  { email: "member@example.com", role: "Member" },
                ].map((acc) => (
                  <Pressable
                    key={acc.email}
                    onPress={() => {
                      setEmail(acc.email);
                      setError("");
                    }}
                    style={styles.demoRow}
                  >
                    <Text style={styles.demoEmail}>{acc.email}</Text>
                    <Text style={styles.demoRole}>{acc.role}</Text>
                  </Pressable>
                ))}
              </Card>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 20, gap: 18, flexGrow: 1, justifyContent: "center" },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    justifyContent: "center",
    marginBottom: 4,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  card: { padding: 24, gap: 8 },
  lockBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  centerHead: { alignItems: "center", gap: 6, marginBottom: 16 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 20, color: colors.primary },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
  },
  titleLeft: {
    fontFamily: fonts.bold,
    fontSize: 26,
    color: colors.ink,
    marginTop: 4,
  },
  subtitleLeft: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.danger,
    textAlign: "center",
    marginTop: 8,
  },
  errorLeft: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.danger,
  },
  linksRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  linkHit: { paddingVertical: 8, paddingHorizontal: 4 },
  linkText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  linkMuted: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  dot: { color: colors.border },
  demoCard: { padding: 16, gap: 10 },
  demoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.canvas,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  demoEmail: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  demoRole: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
});
