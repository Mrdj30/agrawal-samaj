import React, { useState } from "react";
import {
  Alert,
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
import { Badge, Button, Card, Eyebrow, Input, NoticeBanner } from "@/components";
import { useAuth } from "@/auth/AuthContext";
import { colors, fonts } from "@/theme/tokens";

interface LocalMember {
  id: string;
  fullName: string;
  fatherName: string;
  motherName: string;
  relationship: "Head" | "Spouse" | "Son" | "Daughter" | "Parent" | "Other";
  dob: string;
  bloodGroup: string;
  mobile: string;
}

const INITIAL: LocalMember[] = [
  {
    id: "fm-1",
    fullName: "Rajesh Agrawal",
    fatherName: "Late Mohanlal Agrawal",
    motherName: "Kamla Agrawal",
    relationship: "Head",
    dob: "1966-05-12",
    bloodGroup: "O+",
    mobile: "+91 00000 01001",
  },
  {
    id: "fm-2",
    fullName: "Sunita Agrawal",
    fatherName: "Suresh Garg",
    motherName: "Shanti Garg",
    relationship: "Spouse",
    dob: "1971-07-09",
    bloodGroup: "A+",
    mobile: "+91 00000 01002",
  },
  {
    id: "fm-3",
    fullName: "Rohan Agrawal",
    fatherName: "Rajesh Agrawal",
    motherName: "Sunita Agrawal",
    relationship: "Son",
    dob: "2012-08-18",
    bloodGroup: "O+",
    mobile: "",
  },
];

const RELS: LocalMember["relationship"][] = [
  "Spouse",
  "Son",
  "Daughter",
  "Parent",
  "Other",
];

function getTodayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(
    n.getDate()
  ).padStart(2, "0")}`;
}

export default function MyFamilyScreen() {
  const router = useRouter();
  const { trustedAccount } = useAuth();
  // Every approved member can add/manage members in their own family
  const canManageFamily = true;

  const [members, setMembers] = useState<LocalMember[]>(INITIAL);
  const [view, setView] = useState<"list" | "form" | "saved">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [relationship, setRelationship] =
    useState<LocalMember["relationship"]>("Son");
  const [dob, setDob] = useState("");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState("");
  const [savedName, setSavedName] = useState("");

  const isChild = relationship === "Son" || relationship === "Daughter";

  const openAdd = () => {
    setEditingId(null);
    setFullName("");
    setFatherName("");
    setMotherName("");
    setRelationship("Son");
    setDob("");
    setBloodGroup("O+");
    setMobile("");
    setError("");
    setView("form");
  };

  const openEdit = (m: LocalMember) => {
    setEditingId(m.id);
    setFullName(m.fullName);
    setFatherName(m.fatherName);
    setMotherName(m.motherName);
    setRelationship(m.relationship);
    setDob(m.dob);
    setBloodGroup(m.bloodGroup);
    setMobile(m.mobile);
    setError("");
    setView("form");
  };

  const handleSave = () => {
    if (!fullName.trim() || !fatherName.trim() || !motherName.trim()) {
      setError("Full name, father's name, and mother's name are mandatory.");
      return;
    }
    if (dob && dob > getTodayIso()) {
      setError("Date of birth cannot be in the future.");
      return;
    }
    if (!isChild && !mobile.trim()) {
      setError("Mobile is required (optional for children).");
      return;
    }

    const record: LocalMember = {
      id: editingId ?? `fm-${Date.now()}`,
      fullName: fullName.trim(),
      fatherName: fatherName.trim(),
      motherName: motherName.trim(),
      relationship,
      dob,
      bloodGroup,
      mobile: mobile.trim(),
    };

    if (editingId) {
      setMembers((prev) =>
        prev.map((m) => (m.id === editingId ? record : m))
      );
    } else {
      setMembers((prev) => [...prev, record]);
    }
    setSavedName(record.fullName);
    setError("");
    setView("saved");
  };

  const confirmRemove = (m: LocalMember) => {
    Alert.alert(
      "Remove member?",
      `Are you sure you want to remove ${m.fullName} from your family?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => setMembers((prev) => prev.filter((x) => x.id !== m.id)),
        },
      ]
    );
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
            {view === "list" ? "Profile" : "My Family"}
          </Text>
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
            <Eyebrow>My Family</Eyebrow>
            <Text style={styles.title}>My Family</Text>
            <Text style={styles.meta}>
              {members.length} family {members.length === 1 ? "member" : "members"} (auto-updated)
            </Text>
          </View>

          <NoticeBanner
            title="Your family record"
            description="Approved members can add and update members in their own family. Personal mobile numbers stay private."
          />

          {view === "saved" ? (
            <Card style={{ alignItems: "center", padding: 24, gap: 10 }}>
              <Ionicons name="checkmark-circle" size={40} color={colors.success} />
              <Text style={styles.savedTitle}>{savedName} saved</Text>
              <Text style={styles.metaCenter}>
                Family count is now {members.length}.
              </Text>
              <Button label="Add another" onPress={openAdd} fullWidth />
              <Button
                label="Back to My Family"
                variant="outline"
                onPress={() => setView("list")}
                fullWidth
              />
            </Card>
          ) : view === "form" ? (
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionTitle}>
                {editingId ? "Edit member" : "Add member"}
              </Text>
              <Input label="Full name *" value={fullName} onChangeText={setFullName} />
              <Input label="Father's name *" value={fatherName} onChangeText={setFatherName} />
              <Input label="Mother's name *" value={motherName} onChangeText={setMotherName} />

              <Text style={styles.label}>Relationship *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {RELS.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => setRelationship(r)}
                    style={[styles.chip, relationship === r && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, relationship === r && styles.chipTextActive]}>
                      {r}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Input
                label="Date of birth (YYYY-MM-DD)"
                value={dob}
                onChangeText={setDob}
                placeholder="2010-05-12"
              />
              <Input label="Blood group" value={bloodGroup} onChangeText={setBloodGroup} />
              <Input
                label={isChild ? "Mobile (optional for children)" : "Mobile *"}
                value={mobile}
                onChangeText={setMobile}
                keyboardType="phone-pad"
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button
                label={editingId ? "Save changes" : "Save member"}
                onPress={handleSave}
                fullWidth
              />
            </Card>
          ) : (
            <>
              {canManageFamily ? (
                <Button label="Add member" onPress={openAdd} fullWidth />
              ) : null}

              <View style={{ gap: 10 }}>
                {members.map((m) => (
                  <Card key={m.id} style={{ gap: 8 }}>
                    <View style={styles.rowTop}>
                      <Text style={styles.memberName}>{m.fullName}</Text>
                      <Badge
                        label={m.relationship}
                        variant={m.relationship === "Head" ? "primary" : "neutral"}
                      />
                    </View>
                    <Text style={styles.meta}>
                      {m.bloodGroup} · {m.mobile || "No mobile"}
                    </Text>
                    <Text style={styles.meta}>
                      Father: {m.fatherName} · Mother: {m.motherName}
                    </Text>
                    {canManageFamily ? (
                      <View style={styles.actions}>
                        <Button
                          label="Edit"
                          variant="outline"
                          onPress={() => openEdit(m)}
                          style={{ flex: 1 }}
                        />
                        {m.relationship !== "Head" ? (
                          <Button
                            label="Remove"
                            variant="secondary"
                            onPress={() => confirmRemove(m)}
                            style={{ flex: 1 }}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </Card>
                ))}
              </View>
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
  content: { backgroundColor: colors.canvas, padding: 16, gap: 14, paddingBottom: 36 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  savedTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  memberName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  metaCenter: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: "center" },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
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
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
});
