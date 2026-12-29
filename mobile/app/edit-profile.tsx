import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Eyebrow, Input } from "@/components";
import { BLOOD_GROUP_OPTIONS } from "@/data/dummy";
import { useAuth } from "@/auth/AuthContext";
import { colors, fonts } from "@/theme/tokens";

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function calcAge(dobIso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return "";
  const birth = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "";
  const today = new Date();
  if (birth > today) return "";
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= 0 ? `${age} years` : "";
}

export default function EditProfileScreen() {
  const router = useRouter();
  const { trustedAccount } = useAuth();
  const todayIso = getTodayIso();

  const [fullName, setFullName] = useState(trustedAccount?.name ?? "Kavita Goyal");
  const [fatherName, setFatherName] = useState("Sanjay Goyal");
  const [motherName, setMotherName] = useState("Meera Goyal");
  const [dob, setDob] = useState("1996-12-28");
  const [gender, setGender] = useState<"Female" | "Male" | "Other">("Female");
  const [bloodGroup, setBloodGroup] = useState("B+");
  const [address, setAddress] = useState("Plot 12, Civil Lines, Akola");
  const [landmark, setLandmark] = useState("Near Samaj Bhavan");
  const [mobile, setMobile] = useState("+91 00000 01024");
  const [whatsappSameAsMobile, setWhatsappSameAsMobile] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState("+91 00000 01024");
  const [alternateNumber, setAlternateNumber] = useState("");
  const [familyMembers, setFamilyMembers] = useState("3");
  const [bloodDonorAgree, setBloodDonorAgree] = useState(false);
  const [availableNow, setAvailableNow] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const computedAge = useMemo(() => calcAge(dob), [dob]);

  const handleSave = () => {
    setSaved(false);
    if (!fullName.trim() || !fatherName.trim() || !motherName.trim()) {
      setError("Full name, father's name, and mother's name are mandatory.");
      return;
    }
    if (dob && dob > todayIso) {
      setError("Date of birth cannot be in the future.");
      return;
    }
    setError("");
    setSaved(true);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>Profile</Text>
        </Pressable>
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
            <Eyebrow>Member profile</Eyebrow>
            <Text style={styles.title}>Edit profile</Text>
            <Text style={styles.meta}>
              Full name, father&apos;s name, and mother&apos;s name are required.
            </Text>
          </View>

          {saved ? (
            <View style={styles.savedBox}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.savedText}>Profile saved in demo mode.</Text>
            </View>
          ) : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Card style={{ gap: 14 }}>
            <Input label="Full name *" value={fullName} onChangeText={setFullName} />
            <Input label="Father's name *" value={fatherName} onChangeText={setFatherName} />
            <Input label="Mother's name *" value={motherName} onChangeText={setMotherName} />

            <Input
              label="Date of birth (YYYY-MM-DD)"
              value={dob}
              onChangeText={(t) => {
                setDob(t);
                setSaved(false);
              }}
              placeholder="1996-12-28"
            />
            <Input
              label="Age (auto-calculated, read-only)"
              value={computedAge || "—"}
              editable={false}
              style={{ backgroundColor: colors.canvas, color: colors.muted }}
            />

            <Text style={styles.fieldLabel}>Gender</Text>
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

            <Text style={styles.fieldLabel}>Blood group</Text>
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

            <Input
              label="Address"
              value={address}
              onChangeText={setAddress}
              multiline
              style={{ height: 76, paddingTop: 12, textAlignVertical: "top" }}
            />
            <Input label="Landmark" value={landmark} onChangeText={setLandmark} />
            <Input
              label="Mobile number"
              value={mobile}
              onChangeText={(val) => {
                setMobile(val);
                if (whatsappSameAsMobile) setWhatsappNumber(val);
              }}
              keyboardType="phone-pad"
            />
            <Input
              label="WhatsApp number"
              value={whatsappSameAsMobile ? mobile : whatsappNumber}
              onChangeText={setWhatsappNumber}
              editable={!whatsappSameAsMobile}
              keyboardType="phone-pad"
              style={
                whatsappSameAsMobile
                  ? { backgroundColor: colors.canvas, color: colors.muted }
                  : undefined
              }
            />
            <Pressable
              onPress={() => {
                const next = !whatsappSameAsMobile;
                setWhatsappSameAsMobile(next);
                if (next) setWhatsappNumber(mobile);
              }}
              style={styles.checkRow}
            >
              <Ionicons
                name={whatsappSameAsMobile ? "checkbox" : "square-outline"}
                size={22}
                color={colors.primary}
              />
              <Text style={styles.checkLabel}>Same as mobile number</Text>
            </Pressable>
            <Input
              label="Alternate number (Optional)"
              value={alternateNumber}
              onChangeText={setAlternateNumber}
              placeholder="Optional"
              keyboardType="phone-pad"
            />
            <Input
              label="Number of family members"
              value={familyMembers}
              onChangeText={(t) => setFamilyMembers(t.replace(/\D/g, ""))}
              keyboardType="number-pad"
            />

            {/* Blood donor consent & availability */}
            <View style={styles.donorBox}>
              <Pressable
                onPress={() => {
                  const next = !bloodDonorAgree;
                  setBloodDonorAgree(next);
                  if (!next) setAvailableNow(false);
                }}
                style={styles.checkRow}
              >
                <Ionicons
                  name={bloodDonorAgree ? "checkbox" : "square-outline"}
                  size={22}
                  color={colors.primary}
                />
                <Text style={styles.checkLabel}>
                  I agree to be a blood donor
                </Text>
              </Pressable>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.checkLabel}>Available now</Text>
                  <Text style={styles.meta}>
                    Ready for urgent Blood SOS matching.
                  </Text>
                </View>
                <Switch
                  value={availableNow}
                  onValueChange={(next) => {
                    if (next && !bloodDonorAgree) setBloodDonorAgree(true);
                    setAvailableNow(next);
                  }}
                  trackColor={{ false: colors.border, true: colors.success }}
                />
              </View>
            </View>

            <Button label="Save profile" onPress={handleSave} fullWidth />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  topBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  backText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  content: { backgroundColor: colors.canvas, padding: 16, gap: 14, paddingBottom: 36 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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
  donorBox: {
    backgroundColor: colors.tint,
    borderColor: colors.tintBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 36 },
  checkLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.tintBorder,
    paddingTop: 10,
  },
  savedBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.successTint,
    borderColor: colors.successBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  savedText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.success },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
});
