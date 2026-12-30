import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Badge, Card, Eyebrow, HeaderBar } from "@/components";
import {
  BUSINESS_LISTINGS,
  GALLERY_ALBUMS,
  MATRIMONIAL_PROFILES,
} from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";

const SERVICES = [
  {
    title: "Business directory",
    desc: "Verified member listings",
    count: String(BUSINESS_LISTINGS.length),
    icon: "storefront-outline" as const,
    href: "/business" as const,
  },
  {
    title: "Matrimonial",
    desc: "Community profiles",
    count: String(MATRIMONIAL_PROFILES.length),
    icon: "heart-outline" as const,
    href: "/matrimonial" as const,
  },
  {
    title: "Event gallery",
    desc: "Photo albums",
    count: String(GALLERY_ALBUMS.length),
    icon: "images-outline" as const,
    href: "/gallery" as const,
  },
  {
    title: "Notifications",
    desc: "Notices & SOS updates",
    count: "New",
    icon: "notifications-outline" as const,
    href: "/notifications" as const,
  },
  {
    title: "Contact Samaj",
    desc: "Office hours & enquiries",
    count: "Help",
    icon: "call-outline" as const,
    href: "/contact" as const,
  },
  {
    title: "My Family",
    desc: "Family members",
    count: "Edit",
    icon: "people-outline" as const,
    href: "/my-family" as const,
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
          <Text style={styles.title}>Services</Text>
          <Text style={styles.subtitle}>
            Quick access to Samaj services.
          </Text>
        </View>

        <View style={styles.grid}>
          {SERVICES.map((svc) => (
            <Pressable
              key={svc.title}
              onPress={() => router.push(svc.href)}
              style={styles.tileWrap}
            >
              <Card style={styles.tile}>
                <View style={styles.tileTop}>
                  <View style={styles.iconBox}>
                    <Ionicons
                      name={svc.icon}
                      size={20}
                      color={colors.primary}
                    />
                  </View>
                  <Badge label={svc.count} variant="primary" />
                </View>
                <View style={{ gap: 2 }}>
                  <Text style={styles.tileTitle} numberOfLines={1}>
                    {svc.title}
                  </Text>
                  <Text style={styles.tileDesc} numberOfLines={2}>
                    {svc.desc}
                  </Text>
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  content: {
    backgroundColor: colors.canvas,
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  headerBlock: { gap: 2 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  tileWrap: {
    width: "48.2%",
  },
  tile: {
    padding: 14,
    gap: 12,
    minHeight: 120,
    justifyContent: "space-between",
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  tileTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.ink,
  },
  tileDesc: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
  },
});
