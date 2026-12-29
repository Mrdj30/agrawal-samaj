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
import { CallButton, DirectionsButton } from "@/components/ActionButtons";
import { LeafletMapView } from "@/components/LeafletMapView";
import { apiRequest } from "@/lib/api";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

interface FamilyHeadContact {
  familyId: string;
  familyName: string;
  headName: string;
  headContact: string;
  groupCount: number;
  availableDonorCount: number;
}

interface AdminBloodSosItem {
  id: string;
  sosCode: string;
  bloodGroup: string;
  unitsNeeded: number;
  hospital: string;
  hospitalAddress?: string;
  city: string;
  latitude?: number;
  longitude?: number;
  requesterName?: string;
  contact1?: string;
  contact2?: string;
  rejectionReason?: string;
  requestedAt: string;
  status: "pending" | "matching" | "fulfilled" | "rejected";
  matchingMembersCount: number;
  consentedAvailableDonorsCount: number;
  familyHeadContacts: FamilyHeadContact[];
}

type TabKey = "pending" | "active" | "fulfilled" | "rejected";

export default function AdminBloodSosScreen() {
  const router = useRouter();
  const [requests, setRequests] = useState<AdminBloodSosItem[]>([]);
  const [counts, setCounts] = useState({ pending: 0, active: 0, fulfilled: 0, rejected: 0 });
  const [tab, setTab] = useState<TabKey>("pending");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await apiRequest<{
      ok?: boolean;
      requests?: AdminBloodSosItem[];
      counts?: typeof counts;
    }>("/api/admin/blood-sos");
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Could not load Blood SOS requests.");
      return;
    }
    if (res.data) {
      setRequests(Array.isArray(res.data.requests) ? res.data.requests : []);
      if (res.data.counts) setCounts(res.data.counts);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (id: string, action: "approve" | "reject" | "fulfill", reason?: string) => {
    if (action === "reject" && !(reason ?? "").trim()) {
      setError("Rejection reason is required.");
      return;
    }
    setBusyId(id);
    setError("");
    setFeedback("");
    const res = await apiRequest<{
      ok?: boolean;
      requests?: AdminBloodSosItem[];
      counts?: typeof counts;
      message?: string;
    }>("/api/admin/blood-sos", {
      method: "POST",
      body: { id, action, reason },
    });
    setBusyId(null);
    if (!res.ok) {
      setError(res.error ?? "Action failed.");
      return;
    }
    if (Array.isArray(res.data?.requests)) setRequests(res.data!.requests!);
    if (res.data?.counts) setCounts(res.data!.counts!);
    setRejectingId(null);
    setRejectReason("");
    setFeedback(res.data?.message ?? "Updated.");
  };

  const filtered = requests.filter((r) => {
    if (tab === "pending") return r.status === "pending";
    if (tab === "active") return r.status === "matching";
    if (tab === "fulfilled") return r.status === "fulfilled";
    return r.status === "rejected";
  });

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "active", label: "Active", count: counts.active },
    { key: "fulfilled", label: "Fulfilled", count: counts.fulfilled },
    { key: "rejected", label: "Rejected", count: counts.rejected },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar subtitle="Admin · Blood SOS" />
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
          <Eyebrow>Emergency coordination</Eyebrow>
          <Text style={styles.title}>Blood SOS</Text>
          <Text style={styles.meta}>
            Review requests, matching donors, and family head contacts.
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
            title={`No ${tab} requests`}
            description="Requests matching this status appear here."
          />
        ) : (
          filtered.map((req) => {
            const isOpen = expandedId === req.id;
            const isRejecting = rejectingId === req.id;
            const mapsDest =
              typeof req.latitude === "number" && typeof req.longitude === "number"
                ? `${req.latitude},${req.longitude}`
                : `${req.hospital}, ${req.hospitalAddress || req.city}`;

            return (
              <Card key={req.id} style={{ gap: spacing.s12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.reqTitle}>
                      {req.bloodGroup} · {req.unitsNeeded}{" "}
                      {req.unitsNeeded === 1 ? "unit" : "units"} · {req.hospital}
                    </Text>
                    <Text style={styles.meta}>
                      {req.sosCode} · {req.city} · {req.requesterName || "Member"} · {req.requestedAt}
                    </Text>
                  </View>
                  <Badge
                    label={
                      req.status === "matching"
                        ? "Active"
                        : req.status.charAt(0).toUpperCase() + req.status.slice(1)
                    }
                    variant={
                      req.status === "fulfilled"
                        ? "success"
                        : req.status === "rejected"
                        ? "danger"
                        : req.status === "pending"
                        ? "saffron"
                        : "primary"
                    }
                  />
                </View>

                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {req.contact1 ? <CallButton phone={req.contact1} label={req.contact1} /> : null}
                  {req.contact2 ? <CallButton phone={req.contact2} label={req.contact2} /> : null}
                  <DirectionsButton destination={mapsDest} label="Get directions" />
                </View>

                {req.status === "rejected" && req.rejectionReason ? (
                  <Text style={styles.errorText}>Reason: {req.rejectionReason}</Text>
                ) : null}

                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Button
                    label={isOpen ? "Hide details" : "View"}
                    variant="outline"
                    onPress={() => setExpandedId(isOpen ? null : req.id)}
                  />
                  {req.status === "pending" ? (
                    <>
                      <Button
                        label="Approve"
                        loading={busyId === req.id}
                        onPress={() => act(req.id, "approve")}
                      />
                      <Button
                        label="Reject"
                        variant="outline"
                        onPress={() => {
                          setRejectingId(req.id);
                          setRejectReason("");
                        }}
                      />
                    </>
                  ) : null}
                  {req.status === "matching" ? (
                    <Button
                      label="Mark fulfilled"
                      loading={busyId === req.id}
                      onPress={() => act(req.id, "fulfill")}
                    />
                  ) : null}
                </View>

                {isRejecting ? (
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
                        loading={busyId === req.id}
                        style={{ flex: 1, backgroundColor: colors.danger }}
                        onPress={() => act(req.id, "reject", rejectReason)}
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

                {isOpen ? (
                  <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <View style={styles.statBox}>
                        <Text style={styles.meta}>Matching members</Text>
                        <Text style={styles.statVal}>{req.matchingMembersCount}</Text>
                      </View>
                      <View style={[styles.statBox, { backgroundColor: colors.successTint, borderColor: colors.successBorder }]}>
                        <Text style={[styles.meta, { color: colors.success }]}>Available donors</Text>
                        <Text style={[styles.statVal, { color: colors.success }]}>{req.consentedAvailableDonorsCount}</Text>
                      </View>
                    </View>

                    <LeafletMapView
                      title={req.hospital}
                      address={req.hospitalAddress || `${req.hospital}, ${req.city}`}
                      latitude={req.latitude}
                      longitude={req.longitude}
                      height={160}
                    />

                    <Text style={styles.reqTitle}>
                      Family head contacts ({req.familyHeadContacts.length})
                    </Text>
                    {req.familyHeadContacts.slice(0, 6).map((fh) => (
                      <View key={fh.familyId} style={styles.headRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.headName}>
                            {fh.familyName} · {fh.headName}
                          </Text>
                          <Text style={styles.meta}>
                            {req.bloodGroup}: {fh.groupCount} · Available: {fh.availableDonorCount}
                          </Text>
                        </View>
                        {fh.headContact ? <CallButton phone={fh.headContact} label="Call" /> : null}
                      </View>
                    ))}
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
  reqTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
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
  statBox: {
    flex: 1,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
  },
  statVal: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink, marginTop: 2 },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  headName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
});
