import React, { useCallback, useMemo, useState } from "react";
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
import { Badge, Button, Card, Eyebrow, Input, NoticeBanner, SearchInput } from "@/components";
import { ResponsiveCardGrid } from "@/components/ResponsiveCardGrid";
import { useAndroidBack } from "@/hooks/useAndroidBack";
import { useAuth } from "@/auth/AuthContext";
import { MATRIMONIAL_PROFILES } from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";
import type { MatrimonialProfile } from "@/types/community";

function getTodayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(n.getDate()).padStart(2, "0")}`;
}

function calcAge(dobIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return null;
  const b = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(b.getTime())) return null;
  const today = new Date();
  if (b > today) return null;
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age -= 1;
  return age >= 0 ? age : null;
}

export default function MatrimonialScreen() {
  const router = useRouter();
  const { trustedAccount } = useAuth();
  const isAdmin = trustedAccount?.role === "admin";
  const [view, setView] = useState<"list" | "detail" | "sent" | "create" | "mine">("list");
  const [mySubmitted, setMySubmitted] = useState(false);
  const [selected, setSelected] = useState<MatrimonialProfile | null>(null);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [page, setPage] = useState(1);

  // Full profile fields
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<"female" | "male">("female");
  const [dob, setDob] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [education, setEducation] = useState("");
  const [occupation, setOccupation] = useState("");
  const [currentAddress, setCurrentAddress] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [fatherOccupation, setFatherOccupation] = useState("");
  const [fatherMobile, setFatherMobile] = useState("");
  const [motherName, setMotherName] = useState("");
  const [motherOccupation, setMotherOccupation] = useState("");
  const [motherMobile, setMotherMobile] = useState("");
  const [siblings, setSiblings] = useState("");
  const [biodataNote, setBiodataNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const computedAge = useMemo(() => calcAge(dob), [dob]);

  useAndroidBack(
    useCallback(() => {
      if (view !== "list") {
        setView("list");
        return true;
      }
      return false;
    }, [view])
  );

  const handleCreate = () => {
    if (!fullName.trim() || !birthPlace.trim() || !education.trim() || !occupation.trim() || !fatherName.trim() || !motherName.trim()) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!dob || dob > getTodayIso() || computedAge === null) {
      setError("Enter a valid date of birth (YYYY-MM-DD, not in the future).");
      return;
    }
    // Client mirror of server legal marriage age check (female 18+, male 21+)
    const minAge = gender === "female" ? 18 : 21;
    if (computedAge < minAge) {
      setError(
        `Profile does not meet legal marriage age requirement (${
          gender === "female" ? "female 18+" : "male 21+"
        }).`
      );
      return;
    }
    if (!consent) {
      setError("Consent is required before submitting.");
      return;
    }
    setError("");
    setSubmittedNotice(true);
    setMySubmitted(true);
    setView("mine");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => (view === "list" ? router.back() : setView("list"))}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>
            {view === "list" ? "Services" : "Matrimonial"}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {view === "create" ? (
            <Card style={{ gap: 12 }}>
              <Eyebrow>Matrimonial</Eyebrow>
              <Text style={styles.title}>Create profile</Text>
              <Text style={styles.meta}>
                Visible only to approved members after admin verification.
              </Text>

              <Input label="Full name *" value={fullName} onChangeText={setFullName} />
              <Text style={styles.fieldLabel}>Gender *</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {(["female", "male"] as const).map((g) => (
                  <Pressable
                    key={g}
                    onPress={() => setGender(g)}
                    style={[styles.chip, gender === g && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>
                      {g === "female" ? "Female" : "Male"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Input
                label="Date of birth (YYYY-MM-DD) *"
                value={dob}
                onChangeText={setDob}
                placeholder="1998-05-12"
              />
              <Input
                label="Age (auto-calculated)"
                value={computedAge !== null ? `${computedAge} years` : "—"}
                editable={false}
                style={{ backgroundColor: colors.canvas, color: colors.muted }}
              />
              <Input label="Birth place *" value={birthPlace} onChangeText={setBirthPlace} />
              <Input label="Education *" value={education} onChangeText={setEducation} />
              <Input label="Occupation *" value={occupation} onChangeText={setOccupation} />
              <Input
                label="Current address *"
                value={currentAddress}
                onChangeText={setCurrentAddress}
                multiline
                style={{ height: 72, paddingTop: 12, textAlignVertical: "top" }}
              />
              <Input label="Father's name *" value={fatherName} onChangeText={setFatherName} />
              <Input label="Father's occupation *" value={fatherOccupation} onChangeText={setFatherOccupation} />
              <Input
                label="Father's mobile number (Optional)"
                value={fatherMobile}
                onChangeText={setFatherMobile}
                placeholder="Hidden until accepted or admin"
                keyboardType="phone-pad"
              />
              <Input label="Mother's name *" value={motherName} onChangeText={setMotherName} />
              <Input label="Mother's occupation *" value={motherOccupation} onChangeText={setMotherOccupation} />
              <Input
                label="Mother's mobile number (Optional)"
                value={motherMobile}
                onChangeText={setMotherMobile}
                placeholder="Hidden until accepted or admin"
                keyboardType="phone-pad"
              />
              <Input
                label="Brothers' and sisters' names"
                value={siblings}
                onChangeText={setSiblings}
                placeholder="Optional"
              />
              <View style={styles.pdfBox}>
                <Ionicons name="document-text-outline" size={18} color={colors.primary} />
                <Text style={styles.meta}>
                  {biodataNote || "PDF biodata upload (PDF only, max 5 MB) available on the web portal or after Supabase storage setup."}
                </Text>
              </View>

              <View style={styles.consentRow}>
                <Switch
                  value={consent}
                  onValueChange={setConsent}
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
                <Text style={styles.consentText}>
                  I agree to share this profile with approved members after admin verification. Contact stays private until mutual consent.
                </Text>
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button label="Submit profile for verification" onPress={handleCreate} fullWidth />
            </Card>
          ) : view === "sent" && selected ? (
            <Card style={{ alignItems: "center", padding: 28, gap: 10 }}>
              <Ionicons name="checkmark-circle" size={40} color={colors.success} />
              <Text style={styles.savedTitle}>
                Request sent to {selected.displayName.split(" ")[0]}
              </Text>
              <Text style={styles.metaCenter}>
                Personal contact details stay private until both members agree.
              </Text>
              <Button label="Back to profiles" onPress={() => setView("list")} style={{ marginTop: 8 }} />
            </Card>
          ) : view === "detail" && selected ? (
            <>
              <View style={{ gap: 4 }}>
                <Eyebrow>Verified profile · {selected.profileCode}</Eyebrow>
                <Text style={styles.title}>{selected.displayName}</Text>
                <Text style={styles.meta}>{selected.city}, Maharashtra</Text>
              </View>
              <Card style={{ gap: 10 }}>
                <Badge label="VERIFIED PROFILE" variant="success" />
                <Text style={styles.body}>
                  {selected.age} years · {selected.gotra} gotra
                </Text>
                <Text style={styles.body}>{selected.educationOccupation}</Text>
                <Text style={styles.meta}>{selected.about}</Text>
              </Card>
              {isAdmin ? (
                <Card style={{ gap: 6, backgroundColor: colors.tint, borderColor: colors.border }}>
                  <Text style={styles.fieldLabel}>Parent contact numbers (Admin only)</Text>
                  <Text style={styles.meta}>
                    Father: +91 00000 02101 · Mother: +91 00000 02102
                  </Text>
                </Card>
              ) : (
                <NoticeBanner
                  title="Parent contact numbers are private"
                  description="Visible only to admins and members whose contact request has been accepted."
                />
              )}
              <Button label="Request contact" onPress={() => setView("sent")} fullWidth />
            </>
          ) : view === "mine" ? (
            <>
              <View style={{ gap: 4 }}>
                <Eyebrow>Matrimonial / My profile</Eyebrow>
                <Text style={styles.title}>My matrimonial profile</Text>
                <Text style={styles.meta}>
                  Only visible to approved members after admin verification.
                </Text>
              </View>
              {!mySubmitted ? (
                <Card style={{ alignItems: "center", padding: 24, gap: 10 }}>
                  <Text style={styles.savedTitle}>No profile yet</Text>
                  <Text style={styles.metaCenter}>
                    Create your profile to submit it for admin verification.
                  </Text>
                  <Button
                    label="Create my profile"
                    onPress={() => setView("create")}
                    fullWidth
                  />
                </Card>
              ) : (
                <Card style={{ gap: 8 }}>
                  <Badge label="Pending verification" variant="saffron" />
                  <Text style={styles.name}>{fullName || "My profile"}</Text>
                  <Text style={styles.meta}>
                    {gender === "female" ? "Female" : "Male"} ·{" "}
                    {computedAge !== null ? `${computedAge} years` : "—"} ·{" "}
                    {birthPlace || "—"}
                  </Text>
                  <Text style={styles.meta}>Education: {education || "Not provided"}</Text>
                  <Text style={styles.meta}>Occupation: {occupation || "Not provided"}</Text>
                  <Text style={styles.meta}>Father: {fatherName || "Not provided"} · {fatherMobile || "Not provided"}</Text>
                  <Text style={styles.meta}>Mother: {motherName || "Not provided"} · {motherMobile || "Not provided"}</Text>
                  <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
                    <Button
                      label="Edit"
                      variant="outline"
                      onPress={() => setView("create")}
                      style={{ flex: 1 }}
                    />
                    <Button
                      label="Delete"
                      style={{ flex: 1, backgroundColor: colors.danger }}
                      onPress={() => setMySubmitted(false)}
                    />
                  </View>
                </Card>
              )}
            </>
          ) : (
            <>
              <View style={{ gap: 4 }}>
                <Eyebrow>Matrimonial</Eyebrow>
                <Text style={styles.title}>Matrimonial directory</Text>
                <Text style={styles.meta}>
                  Verified profiles visible only to approved members after admin verification.
                </Text>
              </View>

              {submittedNotice ? (
                <View style={styles.noticeOk}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text style={styles.noticeOkText}>
                    Submitted for admin verification.
                  </Text>
                </View>
              ) : null}

              <View style={{ flexDirection: "row", gap: 10 }}>
                <Button
                  label="View my profile"
                  variant="outline"
                  onPress={() => setView("mine")}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Create my profile"
                  onPress={() => setView("create")}
                  style={{ flex: 1 }}
                />
              </View>
              <SearchInput
                value={query}
                onChangeText={(t) => {
                  setQuery(t);
                  setPage(1);
                }}
                placeholder="Search by name, city or gotra"
              />
              <ResponsiveCardGrid
                items={MATRIMONIAL_PROFILES.filter((p) => {
                  const q = query.trim().toLowerCase();
                  return (
                    !q ||
                    p.displayName.toLowerCase().includes(q) ||
                    p.city.toLowerCase().includes(q) ||
                    p.gotra.toLowerCase().includes(q) ||
                    p.educationOccupation.toLowerCase().includes(q)
                  );
                })}
                keyExtractor={(p) => p.id}
                showAll={showAll}
                onToggleShowAll={setShowAll}
                hasActiveFilter={Boolean(query.trim())}
                page={page}
                onPageChange={setPage}
                pageSize={12}
                previewCount={6}
                entityLabel="profiles"
                renderItem={(p) => (
                  <Pressable
                    onPress={() => {
                      setSelected(p);
                      setView("detail");
                    }}
                  >
                    <Card style={styles.row}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.name}>{p.displayName}</Text>
                        <Text style={styles.meta}>
                          {p.age} years · {p.city} · {p.gotra}
                        </Text>
                      </View>
                      <Badge label="Verified" variant="success" />
                    </Card>
                  </Pressable>
                )}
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
  topBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  backText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  content: { backgroundColor: colors.canvas, padding: 16, gap: 14, flexGrow: 1, paddingBottom: 36 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  savedTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  body: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  meta: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  metaCenter: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 16 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.tint, borderColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  chipTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  pdfBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },
  consentRow: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.tint, padding: 12, borderRadius: 12 },
  consentText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.ink },
  noticeOk: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.successTint, padding: 12, borderRadius: 12 },
  noticeOkText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.success },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
});
