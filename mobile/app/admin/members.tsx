import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Eyebrow,
  HeaderBar,
  Input,
  SearchInput,
} from "@/components";
import { apiRequest } from "@/lib/api";
import { ADMIN_MEMBERS_TABLE, FAMILIES } from "@/data/dummy";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

interface ServerMemberRow {
  id: string;
  memberCode: string;
  familyId: string;
  familyName: string;
  fullName: string;
  gotra: string;
  bloodGroup: string;
  status: string;
  email?: string;
}

interface ServerFamilyRow {
  id: string;
  familyCode: string;
  familyName: string;
  headName: string;
  gotra: string;
  memberCount: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminMembersScreen() {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const [tab, setTab] = useState<"members" | "pending" | "families">("members");
  const [query, setQuery] = useState("");
  const [pageSize, setPageSize] = useState<10 | 20 | 50>(10);
  const [page, setPage] = useState(1);

  const [members, setMembers] = useState<ServerMemberRow[]>([]);
  const [families, setFamilies] = useState<ServerFamilyRow[]>([]);
  const [totalMembers, setTotalMembers] = useState(0);
  const [totalFamilies, setTotalFamilies] = useState(0);
  const [loading, setLoading] = useState(true);

  const [mode, setMode] = useState<"list" | "form">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [gotra, setGotra] = useState("Garg");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [familyName, setFamilyName] = useState("");
  const [error, setError] = useState("");

  const loadPage = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (tab === "pending") params.set("status", "pending");

    const res = await apiRequest<{
      ok?: boolean;
      members?: ServerMemberRow[];
      families?: ServerFamilyRow[];
      totalMembers?: number;
      totalFamilies?: number;
    }>(`/api/data/members?${params.toString()}`);

    setLoading(false);
    if (res.ok && res.data && (Array.isArray(res.data.members) || Array.isArray(res.data.families))) {
      setMembers(Array.isArray(res.data.members) ? res.data.members : []);
      setFamilies(Array.isArray(res.data.families) ? res.data.families : []);
      setTotalMembers(res.data.totalMembers ?? 0);
      setTotalFamilies(res.data.totalFamilies ?? 0);
      return;
    }

    // Fallback to local dummy FAMILIES (100) & ADMIN_MEMBERS_TABLE (354) when server is unavailable or 401
    const q = query.trim().toLowerCase();
    const localMembers = ADMIN_MEMBERS_TABLE.filter((m) => {
      const matchQ =
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.familyName.toLowerCase().includes(q);
      const matchStatus = tab !== "pending" || m.status === "pending";
      return matchQ && matchStatus;
    });
    const localFamilies = FAMILIES.filter(
      (f) =>
        !q ||
        f.familyName.toLowerCase().includes(q) ||
        f.headName.toLowerCase().includes(q) ||
        f.gotra.toLowerCase().includes(q)
    );
    const start = (page - 1) * pageSize;
    setMembers(localMembers.slice(start, start + pageSize));
    setFamilies(
      localFamilies.slice(start, start + pageSize).map((f) => ({
        id: f.id,
        familyCode: f.familyCode,
        familyName: f.familyName,
        headName: f.headName,
        gotra: f.gotra,
        memberCount: f.memberCount,
      }))
    );
    setTotalMembers(localMembers.length);
    setTotalFamilies(localFamilies.length);
  }, [page, pageSize, query, tab]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadPage();
    }, query.trim() ? 180 : 0);
    return () => clearTimeout(t);
  }, [loadPage, query]);

  const changePage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const openAdd = () => {
    setEditingId(null);
    setFullName("");
    setEmail("");
    setGotra("Garg");
    setBloodGroup("O+");
    setFamilyName("");
    setError("");
    setMode("form");
  };

  const openEdit = (m: ServerMemberRow) => {
    setEditingId(m.id);
    setFullName(m.fullName);
    setEmail(m.email ?? "");
    setGotra(m.gotra);
    setBloodGroup(m.bloodGroup);
    setFamilyName(m.familyName);
    setError("");
    setMode("form");
  };

  const handleSave = () => {
    if (!fullName.trim() || !familyName.trim()) {
      setError("Full name and family name are required.");
      return;
    }
    if (editingId) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === editingId
            ? {
                ...m,
                fullName: fullName.trim(),
                email: email.trim() || undefined,
                gotra,
                bloodGroup,
                familyName: familyName.trim(),
              }
            : m
        )
      );
    } else {
      const next: ServerMemberRow = {
        id: `mem-${Date.now()}`,
        memberCode: `M-${Math.floor(2000 + Math.random() * 7000)}`,
        familyId: `fam-${Date.now()}`,
        familyName: familyName.trim(),
        fullName: fullName.trim(),
        email: email.trim().toLowerCase() || undefined,
        gotra,
        bloodGroup,
        status: "approved",
      };
      setMembers((prev) => [next, ...prev]);
    }
    setMode("list");
  };

  const isFamilies = tab === "families";
  const totalCount = isFamilies ? totalFamilies : totalMembers;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar subtitle="Admin portal" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.headerRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Eyebrow>Member management</Eyebrow>
              <Text style={styles.title}>Members & families</Text>
              <Text style={styles.meta}>
                Excel import is available on the website.
              </Text>
            </View>
            {mode === "list" ? (
              <Button label="Add" onPress={openAdd} />
            ) : (
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => setMode("list")}
              />
            )}
          </View>

          {mode === "form" ? (
            <Card style={{ gap: spacing.s12 }}>
              <Text style={styles.sectionTitle}>
                {editingId ? "Edit member" : "Add member"}
              </Text>
              <Input label="Full name *" value={fullName} onChangeText={setFullName} />
              <Input
                label="Family name *"
                value={familyName}
                onChangeText={setFamilyName}
              />
              <Input
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="member@example.com"
              />
              <Input label="Gotra" value={gotra} onChangeText={setGotra} />
              <Input
                label="Blood group"
                value={bloodGroup}
                onChangeText={setBloodGroup}
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button label="Save member" onPress={handleSave} fullWidth />
            </Card>
          ) : (
            <>
              <SearchInput
                value={query}
                onChangeText={(val) => {
                  setQuery(val);
                  setPage(1);
                }}
                placeholder="Search member, family or ID"
              />

              {/* Page size selector: 10 / 20 / 50 */}
              <View style={styles.sizeRow}>
                <Text style={styles.meta}>Show:</Text>
                {([10, 20, 50] as const).map((sz) => (
                  <Pressable
                    key={sz}
                    onPress={() => {
                      setPageSize(sz);
                      setPage(1);
                    }}
                    style={[
                      styles.sizeChip,
                      pageSize === sz && styles.sizeChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sizeText,
                        pageSize === sz && styles.sizeTextActive,
                      ]}
                    >
                      {sz}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.tabs}>
                {(
                  [
                    { id: "members", label: "All members" },
                    { id: "pending", label: "Pending" },
                    { id: "families", label: "Families" },
                  ] as const
                ).map((t) => (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      setTab(t.id);
                      setPage(1);
                    }}
                    style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        tab === t.id && styles.tabTextActive,
                      ]}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {loading ? (
                <ActivityIndicator
                  color={colors.primary}
                  style={{ paddingVertical: 24 }}
                />
              ) : isFamilies ? (
                families.length === 0 ? (
                  <EmptyState
                    title="No families found"
                    description="Try clearing your search."
                    actionLabel="Clear"
                    onAction={() => {
                      setQuery("");
                      setPage(1);
                    }}
                  />
                ) : (
                  <View style={{ gap: spacing.s12 }}>
                    {families.map((f) => (
                      <Card key={f.id} style={styles.cardRow}>
                        <View style={styles.avatarTint}>
                          <Text style={styles.avatarTintText}>
                            {getInitials(f.familyName)}
                          </Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.rowTitle}>{f.familyName}</Text>
                          <Text style={styles.meta}>
                            {f.familyCode} · Head: {f.headName} · {f.gotra}
                          </Text>
                          <Text style={styles.meta}>
                            {f.memberCount}{" "}
                            {f.memberCount === 1 ? "member" : "members"}
                          </Text>
                        </View>
                      </Card>
                    ))}
                  </View>
                )
              ) : members.length === 0 ? (
                <EmptyState
                  title="No members found"
                  description="Try clearing your search."
                  actionLabel="Clear"
                  onAction={() => {
                    setQuery("");
                    setPage(1);
                  }}
                />
              ) : (
                <View style={{ gap: spacing.s12 }}>
                  {members.map((m) => (
                    <Card key={m.id} style={{ gap: spacing.s12 }}>
                      <View style={styles.cardRow}>
                        <View style={styles.avatarPrimary}>
                          <Text style={styles.avatarPrimaryText}>
                            {getInitials(m.fullName)}
                          </Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.rowTitle}>{m.fullName}</Text>
                          <Text style={styles.meta}>
                            {m.memberCode} · {m.familyName} · {m.gotra}
                          </Text>
                          <Text style={styles.meta} numberOfLines={1}>
                            {m.email ? m.email : "No email"}
                          </Text>
                        </View>
                        <Badge
                          label={
                            m.status === "approved"
                              ? "Approved"
                              : m.status === "rejected"
                              ? "Rejected"
                              : "Pending"
                          }
                          variant={
                            m.status === "approved"
                              ? "success"
                              : m.status === "rejected"
                              ? "danger"
                              : "saffron"
                          }
                        />
                      </View>
                      <Button
                        label="Edit"
                        variant="outline"
                        onPress={() => openEdit(m)}
                      />
                    </Card>
                  ))}
                </View>
              )}

              {/* Compact phone pagination */}
              {!loading && totalCount > 0 ? (
                <View style={styles.pagerWrap}>
                  <Text style={styles.meta}>
                    Showing {(safePage - 1) * pageSize + 1}–
                    {Math.min(safePage * pageSize, totalCount)} of {totalCount}{" "}
                    {isFamilies ? "families" : "members"}
                  </Text>
                  <View style={styles.pager}>
                    <Pressable
                      disabled={safePage <= 1}
                      onPress={() => changePage(safePage - 1)}
                      style={[styles.pagerBtn, safePage <= 1 && { opacity: 0.4 }]}
                    >
                      <Text style={styles.pagerBtnText}>Previous</Text>
                    </Pressable>
                    <Text style={styles.pagerStatus}>
                      Page {safePage} of {totalPages}
                    </Text>
                    <Pressable
                      disabled={safePage >= totalPages}
                      onPress={() => changePage(safePage + 1)}
                      style={[
                        styles.pagerBtn,
                        safePage >= totalPages && { opacity: 0.4 },
                      ]}
                    >
                      <Text style={styles.pagerBtnText}>Next</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  content: {
    backgroundColor: colors.canvas,
    padding: spacing.md,
    gap: spacing.s12,
    paddingBottom: 32,
  },
  headerRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.s12 },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  sizeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sizeChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: "center",
  },
  sizeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sizeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  sizeTextActive: { color: colors.white },
  tabs: {
    flexDirection: "row",
    gap: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBtn: {
    minHeight: 44,
    justifyContent: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    marginBottom: -1,
  },
  tabBtnActive: { borderBottomColor: colors.primary },
  tabText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  tabTextActive: { color: colors.primary },
  cardRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  avatarPrimary: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarPrimaryText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  avatarTint: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarTintText: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  pagerWrap: { gap: 8, paddingTop: 8 },
  pager: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pagerBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: "center",
  },
  pagerBtnText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  pagerStatus: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
});
