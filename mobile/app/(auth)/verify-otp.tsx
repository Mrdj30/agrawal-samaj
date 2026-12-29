import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button, Card, Eyebrow, Input } from "@/components";
import { useAuth } from "@/auth/AuthContext";
import { DEMO_OTP, type MobileAccount } from "@/auth/secureAuth";
import { apiRequest, saveApiToken } from "@/lib/api";
import { colors, fonts } from "@/theme/tokens";

export default function VerifyOtpScreen() {
  const router = useRouter();
  const { pendingEmail, completePinSetup } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const handleVerify = async () => {
    setVerifying(true);
    setError("");
    const res = await apiRequest<{
      ok?: boolean;
      token?: string;
      hasPin?: boolean;
      account?: MobileAccount;
      error?: string;
    }>("/api/mobile/auth", {
      method: "POST",
      body: {
        action: "verify-otp",
        email: pendingEmail.trim().toLowerCase(),
        code: code.trim(),
      },
    });
    setVerifying(false);

    if (res.unreachable) {
      setError(res.error || "Cannot reach server.");
      return;
    }
    if (!res.ok || !res.data?.token || !res.data?.account) {
      setError(res.error || `Invalid code. Use the demo OTP ${DEMO_OTP}.`);
      return;
    }

    await saveApiToken(res.data.token);

    // If this account already created a PIN on the website, DO NOT ask to create a new one!
    if (res.data.hasPin) {
      await completePinSetup(res.data.account, "");
      router.replace(res.data.account.role === "admin" ? "/admin" : "/(tabs)");
      return;
    }

    router.push({
      pathname: "/(auth)/setup-pin",
      params: {
        name: res.data.account.name,
        email: res.data.account.email,
        memberCode: res.data.account.memberCode,
        role: res.data.account.role,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.card}>
          <Eyebrow color={colors.muted}>Email verification</Eyebrow>
          <Text style={styles.title}>Enter verification code</Text>
          <Text style={styles.subtitle}>
            We sent a 6-digit code to {pendingEmail || "your Gmail address"}.
          </Text>

          <View style={styles.demoNote}>
            <Text style={styles.demoText}>
              Demo mode: use OTP{" "}
              <Text style={{ fontFamily: fonts.bold, color: colors.primary }}>
                {DEMO_OTP}
              </Text>
            </Text>
          </View>

          <View style={{ marginTop: 18, gap: 14 }}>
            <Input
              label="6-digit OTP"
              value={code}
              onChangeText={(t) => {
                setCode(t.replace(/\D/g, "").slice(0, 6));
                if (error) setError("");
              }}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button
              label={verifying ? "Verifying..." : "Verify email OTP"}
              onPress={handleVerify}
              disabled={verifying}
              fullWidth
            />
          </View>

          <Pressable
            onPress={() => router.back()}
            style={{ marginTop: 16, alignSelf: "flex-start" }}
          >
            <Text style={styles.link}>← Change email</Text>
          </Pressable>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 20, flexGrow: 1, justifyContent: "center" },
  card: { padding: 24, gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  demoNote: {
    marginTop: 8,
    backgroundColor: colors.tint,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  demoText: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
});
