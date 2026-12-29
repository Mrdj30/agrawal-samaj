import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Card, Eyebrow } from "@/components";
import { registerForPushNotificationsAsync } from "@/lib/notifications";
import { colors, fonts } from "@/theme/tokens";

interface NotifItem {
  id: string;
  postType: "announcement" | "event" | "shok_sandesh";
  title: string;
  body: string;
  dateLabel: string;
  read: boolean;
}

const INITIAL_NOTIFS: NotifItem[] = [
  {
    id: "notif-1",
    postType: "announcement",
    title: "Important announcement: Annual general meeting schedule",
    body: "All approved Samaj families are invited on 17 Jan 2027 at Samaj Bhavan.",
    dateLabel: "28 Dec 2026",
    read: false,
  },
  {
    id: "notif-2",
    postType: "event",
    title: "New event: New Year Samaj Milan",
    body: "10 Jan 2027 · 10:00 AM · Samaj Bhavan, Akola",
    dateLabel: "20 Dec 2026",
    read: false,
  },
  {
    id: "notif-3",
    postType: "shok_sandesh",
    title: "Shok Sandesh: In remembrance",
    body: "The Samaj extends its condolences to the Bansal family.",
    dateLabel: "27 Dec 2026",
    read: true,
  },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<NotifItem[]>(INITIAL_NOTIFS);
  const [filter, setFilter] = useState<"all" | NotifItem["postType"]>("all");
  const [pushStatus, setPushStatus] = useState<string>("");

  const filteredItems = items.filter((n) =>
    filter === "all" ? true : n.postType === filter
  );

  useEffect(() => {
    void registerForPushNotificationsAsync().then((token) => {
      if (token) setPushStatus("Push alerts enabled");
    });
  }, []);

  const unreadCount = items.filter((n) => !n.read).length;

  const markRead = (id: string) => {
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        {unreadCount > 0 ? (
          <Pressable onPress={markAllRead} hitSlop={8}>
            <Text style={styles.markAll}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Eyebrow>App / Notifications</Eyebrow>
          <Text style={styles.title}>
            Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
          </Text>
          <Text style={styles.meta}>
            Announcements, events, and Shok Sandesh for approved members.
            {pushStatus ? ` · ${pushStatus}` : ""}
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {(
            [
              { key: "all", label: "All" },
              { key: "announcement", label: "Announcements" },
              { key: "event", label: "Events" },
              { key: "shok_sandesh", label: "Shok Sandesh" },
            ] as const
          ).map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.tint : colors.surface,
                }}
              >
                <Text
                  style={{
                    fontFamily: active ? fonts.semibold : fonts.medium,
                    fontSize: 13,
                    color: active ? colors.primary : colors.ink,
                  }}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Card style={{ padding: 0, overflow: "hidden" }}>
          {filteredItems.map((n, idx) => (
            <Pressable
              key={n.id}
              onPress={() => markRead(n.id)}
              style={[
                styles.row,
                idx < filteredItems.length - 1 && styles.rowBorder,
                !n.read && { backgroundColor: colors.tint },
              ]}
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text
                  style={[
                    styles.rowTitle,
                    !n.read && { fontFamily: fonts.bold },
                  ]}
                >
                  {n.title}
                </Text>
                <Text style={styles.meta}>{n.body}</Text>
                <Text style={[styles.meta, { fontSize: 12 }]}>{n.dateLabel}</Text>
              </View>
              {!n.read ? (
                <Badge
                  label="Unread"
                  variant={n.postType === "shok_sandesh" ? "neutral" : "primary"}
                />
              ) : null}
            </Pressable>
          ))}
        </Card>
      </ScrollView>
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
  markAll: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  content: { backgroundColor: colors.canvas, padding: 16, gap: 16, flexGrow: 1 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 16,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});
