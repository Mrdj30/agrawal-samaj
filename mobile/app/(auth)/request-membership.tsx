import React, { useMemo, useState } from "react";
import {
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
import { Button, Card, Eyebrow, Input } from "@/components";
import { useAuth } from "@/auth/AuthContext";
import { BLOOD_GROUP_OPTIONS, GOTRA_OPTIONS } from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";

const STEPS = ["Personal", "Contact", "Family", "Review"];

function calcAge(dobIso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return "";
  const b = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(b.getTime())) return "";
  const today = new Date();
  if (b > today) return "";
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age -= 1;
  return age >= 0 ? `${age} years` : "";
}

export default function RequestMembershipScreen() {
  const router = useRouter();
  const { submitMembershipRequest } = useAuth();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");

  // Step 1: Personal
  const [fullName, setFullName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<"Female" | "Male" | "Other">("Female");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [gotra, setGotra] = useState("Garg");

  // Step 2: Contact + Email OTP
  const [mobile, setMobile] = useState("");
  const [waSame, setWaSame] = useState(true);
  const [waNumber, setWaNumber] = useState("");
  const [altNumber, setAltNumber] = useState("");
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("Akola");

  // Step 3: Family
  const [familyCount, setFamilyCount] = useState("1");
  const [reference, setReference] = useState("");

  // Step 4: Consent
  const [consentGiven, setConsentGiven] = useState(false);
  const [bloodDonorConsent, setBloodDonorConsent] = useState(false);

  const computedAge = useMemo(() => calcAge(dob), [dob]);

  const handleNext = () => {
    setError("");
    if (step === 0) {
      if (!fullName.trim() || !fatherName.trim() || !motherName.trim()) {
        setError("Full name, father's name, and mother's name are required.");
        return;
      }
      if (!computedAge) {
        setError("Enter a valid date of birth (YYYY-MM-DD, not in the future).");
        return;
      }
    } else if (step === 1) {
      if (mobile.replace(/\D/g, "").length < 10) {
        setError("Enter a valid 10-digit mobile number.");
        return;
      }
      if (!emailVerified) {
        setError("Please verify your email with OTP (demo: 123456).");
        return;
      }
      if (!address.trim() || !city.trim()) {
        setError("Address and city are required.");
        return;
      }
    } else if (step === 2) {
      // No mandatory reference required
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async () => {
    if (!consentGiven) {
      setError("Please confirm membership consent before submitting.");
      return;
    }
    setError("");
    await submitMembershipRequest({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      gotra,
      reference: reference.trim(),
    });
    router.replace("/(auth)/approval-pending");
  };

  const progressPct = ((step + 1) / STEPS.length) * 100;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => (step > 0 ? setStep((s) => s - 1) : router.back())}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>{step > 0 ? "Back" : "Sign in"}</Text>
        </Pressable>
        <Text style={styles.stepCounter}>Step {step + 1} of 4</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ gap: 4 }}>
            <Eyebrow>New member</Eyebrow>
            <Text style={styles.title}>Request membership</Text>
          </View>

          <View style={{ gap: 6 }}>
            <View style={styles.stepLabels}>
              {STEPS.map((label, idx) => (
                <Text
                  key={label}
                  style={[
                    styles.stepLabel,
                    idx <= step && { color: colors.primary, fontFamily: fonts.semibold },
                  ]}
                >
                  {idx + 1}. {label}
                </Text>
              ))}
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
            </View>
          </View>

          <Card style={{ gap: 12 }}>
            {step === 0 ? (
              <>
                <Input label="Full name *" value={fullName} onChangeText={setFullName} />
                <Input label="Father's name *" value={fatherName} onChangeText={setFatherName} />
                <Input label="Mother's name *" value={motherName} onChangeText={setMotherName} />
                <Input
                  label="Date of birth (YYYY-MM-DD) *"
                  value={dob}
                  onChangeText={setDob}
                  placeholder="1995-05-12"
                />
                <Input
                  label="Age (auto-calculated)"
                  value={computedAge || "—"}
                  editable={false}
                  style={{ backgroundColor: colors.canvas, color: colors.muted }}
                />
                <Text style={styles.label}>Gender *</Text>
                <View style={styles.chipRow}>
                  {(["Female", "Male", "Other"] as const).map((g) => (
                    <Pressable
                      key={g}
                      onPress={() => setGender(g)}
                      style={[styles.chip, gender === g && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>
                        {g}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.label}>Blood group</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <Pressable
                      key={bg}
                      onPress={() => setBloodGroup(bg)}
                      style={[styles.chip, bloodGroup === bg && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, bloodGroup === bg && styles.chipTextActive]}>
                        {bg}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <Text style={styles.label}>Gotra *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {GOTRA_OPTIONS.map((g) => (
                    <Pressable
                      key={g}
                      onPress={() => setGotra(g)}
                      style={[styles.chip, gotra === g && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, gotra === g && styles.chipTextActive]}>
                        {g}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            ) : step === 1 ? (
              <>
                <Input
                  label="Mobile number *"
                  value={mobile}
                  onChangeText={(v) => {
                    setMobile(v);
                    if (waSame) setWaNumber(v);
                  }}
                  keyboardType="phone-pad"
                />
                <Input
                  label="WhatsApp number"
                  value={waSame ? mobile : waNumber}
                  onChangeText={setWaNumber}
                  editable={!waSame}
                  keyboardType="phone-pad"
                  style={waSame ? { backgroundColor: colors.canvas, color: colors.muted } : undefined}
                />
                <Pressable
                  onPress={() => {
                    const next = !waSame;
                    setWaSame(next);
                    if (next) setWaNumber(mobile);
                  }}
                  style={styles.checkRow}
                >
                  <Ionicons
                    name={waSame ? "checkbox" : "square-outline"}
                    size={22}
                    color={colors.primary}
                  />
                  <Text style={styles.checkText}>Same as mobile</Text>
                </Pressable>
                <Input
                  label="Alternate number (Optional)"
                  value={altNumber}
                  onChangeText={setAltNumber}
                  keyboardType="phone-pad"
                />
                <Input
                  label="Email address *"
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    setEmailVerified(false);
                  }}
                  editable={!emailVerified}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {emailVerified ? (
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.success }}>
                    Email verified
                  </Text>
                ) : (
                  <Button
                    label={otpSent ? "Resend OTP" : "Send email OTP"}
                    variant="outline"
                    onPress={() => {
                      if (!email.includes("@")) {
                        setError("Enter a valid email first.");
                        return;
                      }
                      setError("");
                      setOtpSent(true);
                    }}
                  />
                )}
                {otpSent && !emailVerified ? (
                  <View style={{ gap: 8 }}>
                    <Input
                      label="6-digit OTP (demo: 123456)"
                      value={otpCode}
                      onChangeText={(t) => setOtpCode(t.replace(/\D/g, ""))}
                      maxLength={6}
                      keyboardType="number-pad"
                    />
                    <Button
                      label="Verify email"
                      onPress={() => {
                        if (otpCode.trim() !== "123456") {
                          setError("Use demo OTP 123456.");
                          return;
                        }
                        setError("");
                        setEmailVerified(true);
                        setOtpSent(false);
                      }}
                    />
                  </View>
                ) : null}
                <Input label="Address *" value={address} onChangeText={setAddress} multiline style={{ height: 72, paddingTop: 12, textAlignVertical: "top" }} />
                <Input label="Landmark" value={landmark} onChangeText={setLandmark} />
                <Input label="City *" value={city} onChangeText={setCity} />
              </>
            ) : step === 2 ? (
              <>
                <Input
                  label="Number of family members"
                  value={familyCount}
                  onChangeText={(t) => setFamilyCount(t.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                />
              </>
            ) : (
              <>
                <Text style={styles.summaryTitle}>Review your details</Text>
                <Text style={styles.meta}>
                  {fullName} · {computedAge} · {gender} · {bloodGroup} · {gotra}
                </Text>
                <Text style={styles.meta}>
                  Parents: {fatherName} / {motherName}
                </Text>
                <Text style={styles.meta}>
                  {mobile} · WhatsApp: {waSame ? mobile : waNumber} · {email} (Verified)
                </Text>
                <Text style={styles.meta}>
                  {address}{landmark ? `, ${landmark}` : ""}, {city}
                </Text>
                <Text style={styles.meta}>
                  Family members: {familyCount}
                </Text>

                <Pressable
                  onPress={() => setConsentGiven((v) => !v)}
                  style={styles.checkRow}
                >
                  <Ionicons
                    name={consentGiven ? "checkbox" : "square-outline"}
                    size={22}
                    color={colors.primary}
                  />
                  <Text style={styles.checkText}>
                    Membership consent *: I confirm these details are accurate.
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setBloodDonorConsent((v) => !v)}
                  style={styles.checkRow}
                >
                  <Ionicons
                    name={bloodDonorConsent ? "checkbox" : "square-outline"}
                    size={22}
                    color={colors.primary}
                  />
                  <Text style={styles.checkText}>
                    Blood donor consent (Optional)
                  </Text>
                </Pressable>
              </>
            )}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            {step < 3 ? (
              <Button label="Continue" onPress={handleNext} fullWidth />
            ) : (
              <Button label="Submit for approval" onPress={handleSubmit} fullWidth />
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  backText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  stepCounter: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  content: { backgroundColor: colors.canvas, padding: 16, gap: 14, flexGrow: 1, paddingBottom: 36 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  stepLabels: { flexDirection: "row", justifyContent: "space-between" },
  stepLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: colors.tint, overflow: "hidden" },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.tint, borderColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  chipTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  checkText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  summaryTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
});
