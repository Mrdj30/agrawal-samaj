import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Eyebrow, HeaderBar } from "@/components";
import { DirectionsButton } from "@/components/ActionButtons";
import { apiRequest } from "@/lib/api";
import {
  COMMITTEE_MEMBERS,
  COMMITTEE_PORTRAITS,
  EVENT_DESCRIPTIONS,
  IMPORTANT_ANNOUNCEMENTS,
  LATEST_SHOK_SANDESH,
  SITE_META,
  TODAY_CELEBRATIONS_HIGHLIGHT,
  UPCOMING_EVENTS,
} from "@/data/dummy";
import { colors, fonts, radius } from "@/theme/tokens";
import type { CommunityEvent } from "@/types/community";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const SHORT_WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SHORT_MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDate(ev: CommunityEvent) {
  const d = new Date(ev.year, ev.monthIndex, ev.dayNumber);
  return `${SHORT_WD[d.getDay()]}, ${ev.dayNumber} ${SHORT_MO[ev.monthIndex]} ${ev.year}`;
}

export default function HomeTab() {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(UPCOMING_EVENTS[0].id);
  const [calYear, setCalYear] = useState(2027);
  const [calMonth, setCalMonth] = useState(0); // January 2027
  const [rsvps, setRsvps] = useState<Record<string, "going" | "not_going">>({});
  const [rsvpLoading, setRsvpLoading] = useState<"going" | "not_going" | null>(null);
  const [rsvpFeedback, setRsvpFeedback] = useState("");
  const [rsvpError, setRsvpError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadRsvps = () =>
    apiRequest<{ ok?: boolean; myRsvps?: Record<string, "going" | "not_going"> }>(
      "/api/events/rsvp"
    ).then((res) => {
      if (res.ok && res.data?.myRsvps) setRsvps(res.data.myRsvps);
    });

  useEffect(() => {
    void loadRsvps();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRsvps();
    setRefreshing(false);
  };

  const submitRsvp = async (eventId: string, status: "going" | "not_going") => {
    setRsvpLoading(status);
    setRsvpFeedback("");
    setRsvpError("");
    const res = await apiRequest<{ ok?: boolean; message?: string }>("/api/events/rsvp", {
      method: "POST",
      body: { eventId, status },
    });
    setRsvpLoading(null);
    if (!res.ok) {
      setRsvpError(res.error ?? "Could not save RSVP.");
      return;
    }
    setRsvps((prev) => ({ ...prev, [eventId]: status }));
    setRsvpFeedback(
      res.data?.message ??
        (status === "going" ? "RSVP saved: Going." : "RSVP saved: Not going.")
    );
  };

  const featured =
    UPCOMING_EVENTS.find((e) => e.id === selectedId) ?? UPCOMING_EVENTS[0];
  const others = UPCOMING_EVENTS.filter((e) => e.id !== featured.id);

  const firstWeekday = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const eventDays = new Map<number, CommunityEvent>();
  UPCOMING_EVENTS.forEach((ev) => {
    if (ev.year === calYear && ev.monthIndex === calMonth) {
      eventDays.set(ev.dayNumber, ev);
    }
  });

  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectEvent = (ev: CommunityEvent) => {
    setSelectedId(ev.id);
    setCalYear(ev.year);
    setCalMonth(ev.monthIndex);
    setRsvpFeedback("");
    setRsvpError("");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroPill}>
            <Text style={styles.heroPillText}>AKOLA · MAHARASHTRA</Text>
          </View>
          <Text style={styles.heroTitle}>
            Rooted in Akola.{"\n"}Connected as one.
          </Text>
          <Text style={styles.heroSub}>
            {SITE_META.name} brings verified families together through
            celebrations, service and everyday support.
          </Text>
          <Button
            label="Explore family directory"
            variant="surface"
            onPress={() => router.push("/(tabs)/directory")}
            style={{ marginTop: 6, alignSelf: "flex-start" }}
          />
        </View>

        {/* Important announcements (top) */}
        {IMPORTANT_ANNOUNCEMENTS.length > 0 ? (
          <View style={styles.section}>
            {IMPORTANT_ANNOUNCEMENTS.map((ann) => (
              <Card key={ann.id} style={styles.announcementCard}>
                <Eyebrow>Important announcement</Eyebrow>
                <Text style={styles.cardHeading}>{ann.title}</Text>
                <Text style={styles.bodyText}>{ann.description}</Text>
                <Text style={styles.mutedText}>
                  {ann.date} · {ann.time} · {ann.venue}
                </Text>
              </Card>
            ))}
          </View>
        ) : null}

        {/* Short Samaj introduction */}
        <Card style={{ gap: 6 }}>
          <Eyebrow>About our Samaj</Eyebrow>
          <Text style={styles.bodyText}>
            From festive gatherings at Samaj Bhavan to quiet support in times of
            need, this private portal keeps Akola Agrawal Samaj families close
            and connected.
          </Text>
        </Card>

        {/* Upcoming events + Interactive Month Calendar */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming events</Text>

          <View style={styles.featuredCard}>
            <View style={styles.featuredTop}>
              <Text style={styles.featuredDay}>
                {featured.day}{" "}
                <Text style={styles.featuredMonth}>
                  {SHORT_MO[featured.monthIndex].toUpperCase()} {featured.year}
                </Text>
              </Text>
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredBadgeText}>Featured</Text>
              </View>
            </View>
            <Text style={styles.featuredTitle}>{featured.title}</Text>
            <Text style={styles.featuredDesc}>
              {EVENT_DESCRIPTIONS[featured.id] ??
                "Community gathering organised by Akola Agrawal Samaj at Samaj Bhavan."}
            </Text>
            <Text style={styles.featuredMeta}>
              {formatDate(featured)} · {featured.time} · {featured.venue}
            </Text>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
              <Pressable
                disabled={rsvpLoading !== null}
                onPress={() => submitRsvp(featured.id, "going")}
                style={[
                  {
                    minHeight: 44,
                    paddingHorizontal: 14,
                    borderRadius: radius.pill,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    borderWidth: 1,
                    borderColor:
                      rsvps[featured.id] === "going"
                        ? colors.success
                        : "rgba(255,255,255,0.32)",
                    backgroundColor:
                      rsvps[featured.id] === "going"
                        ? colors.success
                        : "rgba(255,255,255,0.14)",
                  },
                ]}
              >
                {rsvpLoading === "going" ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Ionicons name="checkmark" size={16} color={colors.white} />
                )}
                <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.white }}>
                  Going
                </Text>
              </Pressable>

              <Pressable
                disabled={rsvpLoading !== null}
                onPress={() => submitRsvp(featured.id, "not_going")}
                style={[
                  {
                    minHeight: 44,
                    paddingHorizontal: 14,
                    borderRadius: radius.pill,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    borderWidth: 1,
                    borderColor:
                      rsvps[featured.id] === "not_going"
                        ? colors.saffron
                        : "rgba(255,255,255,0.32)",
                    backgroundColor:
                      rsvps[featured.id] === "not_going"
                        ? colors.saffron
                        : "rgba(255,255,255,0.14)",
                  },
                ]}
              >
                {rsvpLoading === "not_going" ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Ionicons name="close" size={16} color={colors.white} />
                )}
                <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.white }}>
                  Not going
                </Text>
              </Pressable>

              <DirectionsButton
                destination={`${featured.venue}, Akola, Maharashtra`}
                label="Get directions"
                dark
              />
            </View>
            {rsvpFeedback ? (
              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.white }}>
                {rsvpFeedback}
              </Text>
            ) : null}
            {rsvpError ? (
              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.saffron }}>
                {rsvpError}
              </Text>
            ) : null}
          </View>

          {/* Compact month calendar */}
          <Card style={{ padding: 14, gap: 10 }}>
            <View style={styles.calHeader}>
              <Text style={styles.calMonth}>
                {MONTHS[calMonth]} {calYear}
              </Text>
              <View style={styles.calArrows}>
                <Pressable
                  onPress={() => {
                    if (calMonth === 0) {
                      setCalMonth(11);
                      setCalYear((y) => y - 1);
                    } else setCalMonth((m) => m - 1);
                  }}
                  style={styles.arrowBtn}
                  accessibilityLabel="Previous month"
                >
                  <Ionicons name="chevron-back" size={16} color={colors.ink} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    if (calMonth === 11) {
                      setCalMonth(0);
                      setCalYear((y) => y + 1);
                    } else setCalMonth((m) => m + 1);
                  }}
                  style={styles.arrowBtn}
                  accessibilityLabel="Next month"
                >
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.ink}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.calGrid}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={styles.calWeekday}>
                  {w}
                </Text>
              ))}
              {cells.map((day, idx) => {
                if (day === null) {
                  return <View key={`e-${idx}`} style={styles.calCell} />;
                }
                const ev = eventDays.get(day);
                const selected = ev?.id === featured.id;
                if (ev) {
                  return (
                    <Pressable
                      key={day}
                      onPress={() => selectEvent(ev)}
                      style={[
                        styles.calCell,
                        styles.calEventCell,
                        selected && styles.calSelectedCell,
                      ]}
                    >
                      <Text style={styles.calEventText}>{day}</Text>
                    </Pressable>
                  );
                }
                return (
                  <View key={day} style={styles.calCell}>
                    <Text style={styles.calDayText}>{day}</Text>
                  </View>
                );
              })}
            </View>
          </Card>

          <View style={styles.stack}>
            {others.map((ev) => (
              <Pressable key={ev.id} onPress={() => selectEvent(ev)}>
                <Card style={styles.eventRow}>
                  <View style={styles.tearOff}>
                    <Text style={styles.tearOffMonth}>{ev.month}</Text>
                    <Text style={styles.tearOffDay}>{ev.day}</Text>
                  </View>
                  <View style={styles.eventCopy}>
                    <Text style={styles.eventTitle}>{ev.title}</Text>
                    <Text style={styles.mutedText}>
                      {formatDate(ev)} · {ev.time} · {ev.venue}
                    </Text>
                    <Text style={styles.eventDescSmall} numberOfLines={2}>
                      {EVENT_DESCRIPTIONS[ev.id] ??
                        "Community gathering organised by Akola Agrawal Samaj."}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Shok Sandesh (static) */}
        <Card style={styles.shokCard}>
          <Eyebrow color={colors.muted}>Latest Shok Sandesh</Eyebrow>
          <Text style={styles.cardHeading}>{LATEST_SHOK_SANDESH.title}</Text>
          <Text style={styles.bodyText}>{LATEST_SHOK_SANDESH.body}</Text>
        </Card>

        {/* Birthdays & anniversaries */}
        <Card style={{ gap: 8 }}>
          <Eyebrow>Today · 28 December</Eyebrow>
          {TODAY_CELEBRATIONS_HIGHLIGHT.map((item) => (
            <Text key={item} style={styles.celebrationItem}>
              {item}
            </Text>
          ))}
        </Card>

        {/* Committee / Trust members with portraits */}
        <View style={styles.section}>
          <View style={{ gap: 2 }}>
            <Eyebrow>Trust & Leadership</Eyebrow>
            <Text style={styles.sectionTitle}>Meet the trust & committee</Text>
          </View>
          <View style={styles.stack}>
            {COMMITTEE_MEMBERS.map((member) => (
              <Card key={member.id} style={styles.committeeRow}>
                <Image
                  source={COMMITTEE_PORTRAITS[member.id]}
                  style={styles.portrait}
                  resizeMode="cover"
                  accessibilityLabel={`${member.name}, ${member.role}`}
                />
                <View style={styles.eventCopy}>
                  <Text style={styles.committeeName}>{member.name}</Text>
                  <Text style={styles.committeeRole}>{member.role}</Text>
                  <Text style={styles.mutedText}>{member.profession}</Text>
                </View>
              </Card>
            ))}
          </View>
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
    gap: 18,
    paddingBottom: 32,
  },
  hero: {
    backgroundColor: colors.darkMaroon,
    borderRadius: radius.card,
    padding: 22,
    gap: 10,
  },
  heroPill: {
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  heroPillText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.white,
    letterSpacing: 0.7,
  },
  heroTitle: {
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    color: colors.white,
  },
  heroSub: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(255,255,255,0.88)",
  },
  section: { gap: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  announcementCard: {
    backgroundColor: colors.tint,
    borderColor: "#EBD5DC",
    gap: 6,
  },
  featuredCard: {
    backgroundColor: colors.darkMaroon,
    borderRadius: radius.card,
    padding: 18,
    gap: 6,
  },
  featuredTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  featuredDay: { fontFamily: fonts.bold, fontSize: 30, color: colors.white },
  featuredMonth: { fontFamily: fonts.semibold, fontSize: 13, color: "rgba(255,255,255,0.8)" },
  featuredBadge: {
    backgroundColor: colors.saffron,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  featuredBadgeText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  featuredTitle: { fontFamily: fonts.semibold, fontSize: 19, color: colors.white },
  featuredDesc: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(255,255,255,0.92)",
  },
  featuredMeta: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
  },
  calHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  calMonth: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  calArrows: { flexDirection: "row", gap: 6 },
  arrowBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calWeekday: {
    width: "14.28%",
    textAlign: "center",
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.muted,
    paddingVertical: 4,
  },
  calCell: {
    width: "14.28%",
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  calEventCell: { backgroundColor: colors.saffron },
  calSelectedCell: { backgroundColor: colors.primary },
  calEventText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  calDayText: { fontFamily: fonts.regular, fontSize: 13, color: colors.ink },
  stack: { gap: 10 },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 12,
  },
  tearOff: {
    width: 54,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    backgroundColor: colors.surface,
  },
  tearOffMonth: {
    width: "100%",
    backgroundColor: colors.primary,
    color: colors.white,
    textAlign: "center",
    fontFamily: fonts.semibold,
    fontSize: 11,
    paddingVertical: 2,
  },
  tearOffDay: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.ink,
    paddingVertical: 4,
  },
  eventCopy: { flex: 1, gap: 2 },
  eventTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  eventDescSmall: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.ink,
    marginTop: 2,
  },
  mutedText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  shokCard: { borderLeftWidth: 3, borderLeftColor: colors.primary, gap: 6 },
  cardHeading: { fontFamily: fonts.semibold, fontSize: 18, color: colors.ink },
  bodyText: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  celebrationItem: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  committeeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 12,
  },
  portrait: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: colors.tint,
  },
  committeeName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  committeeRole: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.primary,
    textTransform: "uppercase",
  },
});
