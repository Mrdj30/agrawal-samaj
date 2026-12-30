import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  Badge,
  Card,
  EmptyState,
  Eyebrow,
  HeaderBar,
  NoticeBanner,
  SearchInput,
} from "@/components";
import { apiRequest } from "@/lib/api";
import { BLOOD_GROUP_OPTIONS, FAMILIES, GOTRA_OPTIONS } from "@/data/dummy";
import { colors, fonts, radius } from "@/theme/tokens";

interface DirectoryFamilyMemberItem {
  id: string;
  memberCode: string;
  fullName: string;
  relationship: string;
  bloodGroup: string;
  status: string;
}

interface DirectoryFamilyItem {
  id: string;
  familyCode: string;
  familyName: string;
  headName: string;
  gotra: string;
  city: string;
  memberCount: number;
  bloodGroups: string[];
  bloodGroupCounts?: Record<string, number>;
  designatedContact?: string;
  familyMembers?: DirectoryFamilyMemberItem[];
}

export default function DirectoryTab() {
  const router = useRouter();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const [query, setQuery] = useState("");
  const [gotra, setGotra] = useState("");
  const [blood, setBlood] = useState("");
  const [pageSize, setPageSize] = useState<10 | 20 | 50>(10);
  const [page, setPage] = useState(1);
  const [families, setFamilies] = useState<DirectoryFamilyItem[]>([]);
  const [totalFamilies, setTotalFamilies] = useState(0);
  const [dbTotalFamilies, setDbTotalFamilies] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedFamilyId, setExpandedFamilyId] = useState<string | null>(null);
  const cacheRef = useRef<
    Map<
      string,
      {
        ts: number;
        families: DirectoryFamilyItem[];
        totalFamilies: number;
        dbTotalFamilies: number;
      }
    >
  >(new Map());

  const loadFamilies = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (gotra) params.set("gotra", gotra);
    if (blood) params.set("blood", blood);
    const cacheKey = params.toString();

    const cached = cacheRef.current.get(cacheKey);
    if (cached && Date.now() - cached.ts < 60_000) {
      setFamilies(cached.families);
      setTotalFamilies(cached.totalFamilies);
      setDbTotalFamilies(cached.dbTotalFamilies);
      setLoading(false);
      return;
    }

    setLoading(true);
    const res = await apiRequest<{
      ok?: boolean;
      families?: DirectoryFamilyItem[];
      totalFamilies?: number;
      dbTotalFamilies?: number;
    }>(`/api/data/members?${cacheKey}`);

    setLoading(false);
    // Trust the server whenever it responds OK (even if 0 families match the search).
    if (res.ok && res.data && Array.isArray(res.data.families)) {
      const total = res.data.totalFamilies ?? res.data.families.length;
      const dbTotal = res.data.dbTotalFamilies ?? res.data.families.length;
      cacheRef.current.set(cacheKey, {
        ts: Date.now(),
        families: res.data.families,
        totalFamilies: total,
        dbTotalFamilies: dbTotal,
      });
      setFamilies(res.data.families);
      setTotalFamilies(total);
      setDbTotalFamilies(dbTotal);
      return;
    }

    // Fallback to local dummy FAMILIES (100 families) when server is unavailable or unauthenticated
    const q = query.trim().toLowerCase();
    const filteredLocal = FAMILIES.filter((f) => {
      const matchQ =
        !q ||
        f.familyName.toLowerCase().includes(q) ||
        f.headName.toLowerCase().includes(q) ||
        f.gotra.toLowerCase().includes(q);
      const matchG = !gotra || f.gotra === gotra;
      const matchB = !blood || f.bloodGroups.includes(blood);
      return matchQ && matchG && matchB;
    });
    const start = (page - 1) * pageSize;
    const mappedPage: DirectoryFamilyItem[] = filteredLocal
      .slice(start, start + pageSize)
      .map((f) => {
        const bloodGroupCounts: Record<string, number> = {};
        if (Array.isArray(f.members)) {
          for (const m of f.members) {
            if (m.bloodGroup) {
              bloodGroupCounts[m.bloodGroup] = (bloodGroupCounts[m.bloodGroup] ?? 0) + 1;
            }
          }
        }
        return {
          id: f.id,
          familyCode: f.familyCode,
          familyName: f.familyName,
          headName: f.headName,
          gotra: f.gotra,
          city: f.city,
          memberCount: f.memberCount,
          bloodGroups: f.bloodGroups,
          bloodGroupCounts,
          designatedContact: f.designatedContact,
          familyMembers: Array.isArray(f.members)
            ? f.members.map((m) => ({
                id: m.id,
                memberCode: m.memberCode,
                fullName: m.fullName,
                relationship: m.relationship,
                bloodGroup: m.bloodGroup,
                status: m.status,
              }))
            : [],
        };
      });
    setFamilies(mappedPage);
    setTotalFamilies(filteredLocal.length);
    setDbTotalFamilies(FAMILIES.length);
  }, [page, pageSize, query, gotra, blood]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadFamilies();
    }, query.trim() ? 180 : 0);
    return () => clearTimeout(t);
  }, [loadFamilies, query]);

  const countBloodGroup = (fam: DirectoryFamilyItem, bg: string): number => {
    if (!bg) return 0;
    const exact = fam.bloodGroupCounts?.[bg];
    if (typeof exact === "number") return exact;
    return fam.bloodGroups.includes(bg) ? 1 : 0;
  };

  const changePage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const totalPages = Math.max(1, Math.ceil(totalFamilies / pageSize));
  const safePage = Math.min(page, totalPages);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar subtitle="Member Portal" />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.headerBlock}>
          <Eyebrow>Directory</Eyebrow>
          <Text style={styles.title}>Family directory</Text>
          <Text style={styles.subtitle}>
            Find approved Samaj families by name, gotra or blood group.
          </Text>
        </View>

        <SearchInput
          value={query}
          onChangeText={(val) => {
            setQuery(val);
            setPage(1);
          }}
          placeholder="Search family or head name"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Pressable
            onPress={() => setGotra("")}
            style={[styles.chip, !gotra && styles.chipActive]}
          >
            <Text style={[styles.chipText, !gotra && styles.chipTextActive]}>
              All gotras
            </Text>
          </Pressable>
          {GOTRA_OPTIONS.slice(0, 6).map((g) => {
            const active = gotra === g;
            return (
              <Pressable
                key={g}
                onPress={() => setGotra(active ? "" : g)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {g}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={() => router.push("/(tabs)/sos")}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: "#EBD5DC",
            backgroundColor: colors.tint,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
            <Ionicons name="water" size={18} color={colors.primary} />
            <Text
              style={{
                fontFamily: fonts.semibold,
                fontSize: 13,
                color: colors.ink,
                flex: 1,
              }}
            >
              Looking for matching blood? Search in Blood SOS
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.primary }}>
              Blood SOS
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </View>
        </Pressable>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={styles.countText}>Show:</Text>
          {([10, 20, 50] as const).map((sz) => (
            <Pressable
              key={sz}
              onPress={() => {
                setPageSize(sz);
                setPage(1);
              }}
              style={[styles.chip, pageSize === sz && styles.chipActive]}
            >
              <Text style={[styles.chipText, pageSize === sz && styles.chipTextActive]}>
                {sz}
              </Text>
            </Pressable>
          ))}
        </View>

        <NoticeBanner
          title="Member privacy"
          description="Only designated family-head and business numbers are visible, with tap to call."
        />

        <Text style={styles.countText}>
          {dbTotalFamilies} families · Showing {families.length} of {totalFamilies} matching
        </Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ paddingVertical: 24 }} />
        ) : families.length === 0 ? (
          <EmptyState
            title="No families found"
            description="Try clearing the filters or searching for a different family name."
            actionLabel="Clear filters"
            onAction={() => {
              setQuery("");
              setGotra("");
              setBlood("");
              setPage(1);
            }}
          />
        ) : (
          <View style={{ gap: 10 }}>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "space-between",
                rowGap: 10,
              }}
            >
              {families.map((fam) => {
                const isOpen = expandedFamilyId === fam.id;
                const members = fam.familyMembers ?? [];
                return (
                  <Card
                    key={fam.id}
                    style={{
                      width: isOpen ? "100%" : "48.3%",
                      padding: 12,
                      gap: 6,
                    }}
                  >
                    <Pressable
                      onPress={() => router.push(`/family/${fam.id}`)}
                      style={{ gap: 3 }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: 4,
                        }}
                      >
                        <Text
                          style={{
                            flex: 1,
                            fontFamily: fonts.semibold,
                            fontSize: 14,
                            color: colors.ink,
                          }}
                          numberOfLines={1}
                        >
                          {fam.familyName}
                        </Text>
                        <Badge
                          label={
                            blood
                              ? `${blood}:${countBloodGroup(fam, blood)}`
                              : String(fam.memberCount)
                          }
                          variant="primary"
                        />
                      </View>
                      <Text
                        style={{
                          fontFamily: fonts.regular,
                          fontSize: 12,
                          color: colors.muted,
                        }}
                        numberOfLines={1}
                      >
                        {fam.headName}
                      </Text>
                      <Text
                        style={{
                          fontFamily: fonts.regular,
                          fontSize: 11,
                          color: colors.muted,
                        }}
                        numberOfLines={1}
                      >
                        {fam.gotra} · {fam.city}
                      </Text>
                    </Pressable>

                    {isOpen ? (
                      <View
                        style={{
                          marginTop: 4,
                          padding: 10,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.canvas,
                          gap: 6,
                        }}
                      >
                        {members.length === 0 ? (
                          <Text style={styles.meta}>No member details available.</Text>
                        ) : (
                          members.map((m) => (
                            <View
                              key={m.id}
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 8,
                              }}
                            >
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={{
                                    fontFamily: fonts.semibold,
                                    fontSize: 13,
                                    color: colors.ink,
                                  }}
                                  numberOfLines={1}
                                >
                                  {m.fullName}
                                </Text>
                                <Text
                                  style={{
                                    fontFamily: fonts.regular,
                                    fontSize: 11,
                                    color: colors.muted,
                                  }}
                                >
                                  {m.relationship}
                                </Text>
                              </View>
                              <Text
                                style={{
                                  fontFamily: fonts.semibold,
                                  fontSize: 12,
                                  color: colors.primary,
                                }}
                              >
                                {m.bloodGroup || "—"}
                              </Text>
                            </View>
                          ))
                        )}
                      </View>
                    ) : null}

                    <Pressable
                      onPress={() =>
                        setExpandedFamilyId(isOpen ? null : fam.id)
                      }
                      style={{
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                        paddingTop: 6,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        minHeight: 32,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: fonts.semibold,
                          fontSize: 12,
                          color: colors.primary,
                        }}
                      >
                        {isOpen ? "Hide" : `Members (${members.length || fam.memberCount})`}
                      </Text>
                      <Ionicons
                        name={isOpen ? "chevron-up" : "chevron-down"}
                        size={14}
                        color={colors.primary}
                      />
                    </Pressable>
                  </Card>
                );
              })}
            </View>

            <View style={{ gap: 8, paddingTop: 4 }}>
              <Text style={styles.countText}>
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, totalFamilies)} of {totalFamilies} families
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <Pressable
                  disabled={safePage <= 1}
                  onPress={() => changePage(safePage - 1)}
                  style={[styles.chip, safePage <= 1 && { opacity: 0.4 }]}
                >
                  <Text style={styles.chipText}>Previous</Text>
                </Pressable>
                <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.ink }}>
                  Page {safePage} of {totalPages}
                </Text>
                <Pressable
                  disabled={safePage >= totalPages}
                  onPress={() => changePage(safePage + 1)}
                  style={[styles.chip, safePage >= totalPages && { opacity: 0.4 }]}
                >
                  <Text style={styles.chipText}>Next</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  content: {
    backgroundColor: colors.canvas,
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  headerBlock: { gap: 4 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  chipsRow: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.tint, borderColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  chipTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  countText: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  list: { gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 16,
  },
  rowLeft: { flex: 1, gap: 3 },
  famName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  callRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  callText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
});
