import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Card, Eyebrow, HeaderBar } from "@/components";
import { BUSINESS_LISTINGS, MATRIMONIAL_PROFILES } from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";

const SERVICES = [
  {
    title: "Business directory",
    desc: `${BUSINESS_LISTINGS.length} verified member businesses`,
    href: "/business" as const,
  },
  {
    title: "Matrimonial",
    desc: `${MATRIMONIAL_PROFILES.length} verified community profiles`,
    href: "/matrimonial" as const,
  },
  {
    title: "Event gallery",
    desc: "Browse community event albums",
    href: "/gallery" as const,
  },
  {
    title: "Notifications",
    desc: "Blood SOS updates and notices",
    href: "/notifications" as const,
  },
  {
    title: "Contact the Samaj",
    desc: "Office details and enquiries",
    href: "/contact" as const,
  },
];

export default function ServicesTab() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar subtitle="Community services" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBlock}>
          <Eyebrow>App / Services</Eyebrow>
          <Text style={styles.title}>Community services</Text>
          <Text style={styles.subtitle}>
            Find the Samaj services you use most.
          </Text>
        </View>

        <Card style={{ padding: 0, overflow: "hidden" }}>
          {SERVICES.map((svc, idx) => (
            <Pressable
              key={svc.title}
              onPress={() => router.push(svc.href)}
              style={[
                styles.row,
                idx < SERVICES.length - 1 && styles.rowBorder,
              ]}
            >
              <View style={styles.copy}>
                <Text style={styles.rowTitle}>{svc.title}</Text>
                <Text style={styles.rowDesc}>{svc.desc}</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.muted}
              />
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  content: {
    backgroundColor: colors.canvas,
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  headerBlock: { gap: 4 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  copy: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  rowDesc: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});
