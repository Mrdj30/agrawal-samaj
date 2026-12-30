import React from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Eyebrow, NoticeBanner } from "@/components";
import { FAMILIES } from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";

export default function FamilyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const family = FAMILIES.find((f) => f.id === id) ?? FAMILIES[0];

  const members =
    family.members.length > 0
      ? family.members
      : [
          {
            id: `${family.id}-head`,
            memberCode: "M-1101",
            familyId: family.id,
            familyName: family.familyName,
            fullName: family.headName,
            relationship: "Head" as const,
            gotra: family.gotra,
            dob: "12 May 1970",
            anniversary: "14 Feb",
            bloodGroup: family.bloodGroups[0] ?? "O+",
            publicContact: family.designatedContact,
            status: "approved" as const,
          },
        ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>Directory</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: 4 }}>
          <Eyebrow>Family details</Eyebrow>
          <Text style={styles.title}>{family.familyName}</Text>
          <Text style={styles.meta}>
            Family ID {family.familyCode} · {family.gotra} gotra · {family.city}
          </Text>
        </View>

        <NoticeBanner
          title="Designated family-head contact"
          description={`${family.headName} · ${family.designatedContact} (visible to approved members). All other members' numbers stay private.`}
        />

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button
            label="Call family head"
            onPress={() =>
              Linking.openURL(
                `tel:${family.designatedContact.replace(/\s+/g, "")}`
              )
            }
            style={{ flex: 1 }}
          />
          <Button
            label="Message head"
            variant="outline"
            onPress={() => {
              const digits = family.designatedContact.replace(/\D/g, "");
              const waNum = digits.length === 10 ? `91${digits}` : digits;
              Linking.openURL(`https://wa.me/${waNum}`).catch(() =>
                Linking.openURL(`sms:${digits}`)
              );
            }}
            style={{ flex: 1 }}
          />
        </View>

        <Text style={styles.sectionTitle}>Family members</Text>
        <View style={{ gap: 10 }}>
          {members.map((m) => (
            <Card key={m.id} style={styles.memberCard}>
              <Text style={styles.memberName}>{m.fullName}</Text>
              <Text style={styles.meta}>Relationship: {m.relationship}</Text>
              <Text style={styles.meta}>DOB: {m.dob}</Text>
              <Text style={styles.meta}>
                Anniversary: {m.anniversary ?? "—"}
              </Text>
              <Text style={styles.meta}>Blood group: {m.bloodGroup}</Text>
              {m.publicContact ? (
                <Pressable
                  onPress={() =>
                    Linking.openURL(
                      `tel:${m.publicContact!.replace(/\s+/g, "")}`
                    )
                  }
                  style={styles.callRow}
                >
                  <Ionicons name="call-outline" size={14} color={colors.primary} />
                  <Text style={styles.callText}>{m.publicContact}</Text>
                </Pressable>
              ) : (
                <Text style={styles.privateLabel}>Phone: Private</Text>
              )}
            </Card>
          ))}
        </View>
      </ScrollView>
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
    backgroundColor: colors.surface,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  content: {
    backgroundColor: colors.canvas,
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  memberCard: { padding: 16, gap: 3 },
  memberName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  callRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 },
  callText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  privateLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
});
