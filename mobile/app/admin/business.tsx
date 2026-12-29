import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, Eyebrow, HeaderBar, Input } from "@/components";
import { CallButton, WhatsAppButton } from "@/components/ActionButtons";
import { LeafletMapView } from "@/components/LeafletMapView";
import { apiRequest } from "@/lib/api";
import { colors, fonts, radius, spacing } from "@/theme/tokens";
import type { BusinessListing } from "@/types/community";

type AdminBiz = BusinessListing & {
  whatsappNumber?: string;
  rejectionReason?: string;
};

type TabKey = "pending" | "approved" | "rejected";

export default function AdminBusinessScreen() {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<AdminBiz[]>([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [tab, setTab] = useState<TabKey>("pending");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await apiRequest<{
      ok?: boolean;
      businesses?: AdminBiz[];
      counts?: typeof counts;
    }>("/api/admin/businesses");
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Could not load businesses.");
      return;
    }
    if (res.data) {
      setBusinesses(Array.isArray(res.data.businesses) ? res.data.businesses : []);
      if (res.data.counts) setCounts(res.data.counts);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (
    id: string,
    action: "approve" | "reject" | "edit" | "delete",
    extra?: { reason?: string; patch?: Record<string, string> }
  ) => {
    if (action === "reject" && !(extra?.reason ?? "").trim()) {
      setError("Rejection reason is required.");
      return;
    }
    setBusyId(id);
    setError("");
    setFeedback("");
    const res = await apiRequest<{
      ok?: boolean;
      businesses?: AdminBiz[];
      counts?: typeof counts;
      message?: string;
    }>("/api/admin/businesses", {
      method: "POST",
      body: { id, action, ...extra },
    });
    setBusyId(null);
    if (!res.ok) {
      setError(res.error ?? "Action failed.");
      return;
    }
    if (Array.isArray(res.data?.businesses)) setBusinesses(res.data!.businesses!);
    if (res.data?.counts) setCounts(res.data!.counts!);
    setRejectingId(null);
    setRejectReason("");
    setRemovingId(null);
    setEditingId(null);
    setFeedback(res.data?.message ?? "Updated.");
  };

  const filtered = businesses.filter((b) => b.status === tab);
  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "approved", label: "Approved", count: counts.approved },
    { key: "rejected", label: "Rejected", count: counts.rejected },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar subtitle="Admin · Business" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Pressable onPress={() => router.back()} style={styles.backRow}>
          <Ionicons name="arrow-back" size={18} color={colors.primary} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>

        <View style={{ gap: 4 }}>
          <Eyebrow>Directory moderation</Eyebrow>
          <Text style={styles.title}>Business</Text>
          <Text style={styles.meta}>
            Review, approve, edit, or remove member listings.
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => {
                  setTab(t.key);
                  setExpandedId(null);
                  setRejectingId(null);
                  setEditingId(null);
                  setRemovingId(null);
                }}
                style={[styles.tabChip, active && styles.tabChipActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label} ({t.count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {feedback ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{feedback}</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ paddingVertical: 24 }} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={`No ${tab} listings`}
            description="Listings with this status appear here."
          />
        ) : (
          filtered.map((biz) => {
            const isOpen = expandedId === biz.id;
            return (
              <Card key={biz.id} style={{ gap: spacing.s12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.cardTitle}>{biz.name}</Text>
                    <Text style={styles.meta}>
                      {biz.ownerName || "Member"} · {biz.category} · {biz.city}
                    </Text>
                    <Text style={styles.meta}>{biz.address}</Text>
                    <Text style={styles.meta}>
                      {biz.businessPhone}
                      {biz.whatsappNumber ? ` · WA: ${biz.whatsappNumber}` : ""}
                    </Text>
                  </View>
                  <Badge
                    label={biz.status.charAt(0).toUpperCase() + biz.status.slice(1)}
                    variant={
                      biz.status === "approved"
                        ? "success"
                        : biz.status === "rejected"
                        ? "danger"
                        : "saffron"
                    }
                  />
                </View>

                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Button
                    label={isOpen ? "Hide" : "View"}
                    variant="outline"
                    onPress={() => setExpandedId(isOpen ? null : biz.id)}
                  />
                  {biz.status === "pending" ? (
                    <>
                      <Button
                        label="Approve"
                        loading={busyId === biz.id}
                        onPress={() => void act(biz.id, "approve")}
                      />
                      <Button
                        label="Reject"
                        variant="outline"
                        onPress={() => {
                          setRejectingId(biz.id);
                          setRejectReason("");
                        }}
                      />
                    </>
                  ) : null}
                  <Button
                    label="Edit"
                    variant="outline"
                    onPress={() => {
                      setEditingId(biz.id);
                      setEditName(biz.name);
                      setEditCategory(biz.category);
                      setEditAddress(biz.address);
                      setEditPhone(biz.businessPhone);
                    }}
                  />
                  <Button
                    label="Remove"
                    variant="outline"
                    onPress={() => setRemovingId(biz.id)}
                  />
                </View>

                {rejectingId === biz.id ? (
                  <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
                    <Input
                      label="Rejection reason *"
                      value={rejectReason}
                      onChangeText={setRejectReason}
                      placeholder="Explain why rejected"
                    />
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <Button
                        label="Confirm reject"
                        loading={busyId === biz.id}
                        style={{ flex: 1, backgroundColor: colors.danger }}
                        onPress={() => void act(biz.id, "reject", { reason: rejectReason })}
                      />
                      <Button
                        label="Cancel"
                        variant="outline"
                        style={{ flex: 1 }}
                        onPress={() => setRejectingId(null)}
                      />
                    </View>
                  </View>
                ) : null}

                {removingId === biz.id ? (
                  <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
                    <Text style={styles.meta}>Remove {biz.name} permanently?</Text>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <Button
                        label="Confirm remove"
                        loading={busyId === biz.id}
                        style={{ flex: 1, backgroundColor: colors.danger }}
                        onPress={() => void act(biz.id, "delete")}
                      />
                      <Button
                        label="Cancel"
                        variant="outline"
                        style={{ flex: 1 }}
                        onPress={() => setRemovingId(null)}
                      />
                    </View>
                  </View>
                ) : null}

                {editingId === biz.id ? (
                  <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
                    <Input label="Business name" value={editName} onChangeText={setEditName} />
                    <Input label="Category" value={editCategory} onChangeText={setEditCategory} />
                    <Input label="Address" value={editAddress} onChangeText={setEditAddress} />
                    <Input label="Phone" value={editPhone} onChangeText={setEditPhone} />
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <Button
                        label="Save"
                        loading={busyId === biz.id}
                        style={{ flex: 1 }}
                        onPress={() =>
                          void act(biz.id, "edit", {
                            patch: {
                              name: editName,
                              category: editCategory,
                              address: editAddress,
                              businessPhone: editPhone,
                            },
                          })
                        }
                      />
                      <Button
                        label="Cancel"
                        variant="outline"
                        style={{ flex: 1 }}
                        onPress={() => setEditingId(null)}
                      />
                    </View>
                  </View>
                ) : null}

                {isOpen ? (
                  <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <CallButton phone={biz.businessPhone} label="Call" />
                      <WhatsAppButton phone={biz.whatsappNumber || biz.businessPhone} label="WhatsApp" />
                    </View>
                    <LeafletMapView
                      title={biz.name}
                      address={`${biz.address}, ${biz.city}`}
                      latitude={biz.latitude}
                      longitude={biz.longitude}
                      height={160}
                    />
                  </View>
                ) : null}
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.md, gap: spacing.s12, paddingBottom: 40 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 },
  backText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  tabChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: "center",
  },
  tabChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  tabTextActive: { color: colors.white },
  successBox: {
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.successBorder,
    backgroundColor: colors.successTint,
    padding: 12,
  },
  successText: { fontFamily: fonts.medium, fontSize: 14, color: colors.success },
  errorBox: {
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerTint,
    padding: 12,
  },
  errorText: { fontFamily: fonts.medium, fontSize: 13, color: colors.danger },
});
