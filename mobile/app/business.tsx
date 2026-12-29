import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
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
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Eyebrow,
  Input,
  NoticeBanner,
  SearchInput,
} from "@/components";
import {
  CallButton,
  DirectionsButton,
  WhatsAppButton,
} from "@/components/ActionButtons";
import { LeafletLocationPicker } from "@/components/LeafletLocationPicker";
import { LeafletMapView } from "@/components/LeafletMapView";
import { ResponsiveCardGrid } from "@/components/ResponsiveCardGrid";
import { useAndroidBack } from "@/hooks/useAndroidBack";
import { apiRequest } from "@/lib/api";
import { BUSINESS_LISTINGS } from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";
import type { BusinessListing } from "@/types/community";

export default function BusinessDirectoryScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<BusinessListing | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [viewingMine, setViewingMine] = useState(false);
  const [myBusinesses, setMyBusinesses] = useState<BusinessListing[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [editingBizId, setEditingBizId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savingBiz, setSavingBiz] = useState(false);
  const [deletingBizId, setDeletingBizId] = useState<string | null>(null);
  const [mineError, setMineError] = useState("");
  const [submittedName, setSubmittedName] = useState("");

  const loadMyBusinesses = useCallback(async () => {
    setLoadingMine(true);
    setMineError("");
    const res = await apiRequest<{ ok?: boolean; businesses?: BusinessListing[] }>(
      "/api/data/my-businesses"
    );
    setLoadingMine(false);
    if (!res.ok) {
      setMineError(res.error ?? "Could not load your listings.");
      return;
    }
    setMyBusinesses(Array.isArray(res.data?.businesses) ? res.data!.businesses! : []);
  }, []);

  useEffect(() => {
    if (viewingMine) void loadMyBusinesses();
  }, [viewingMine, loadMyBusinesses]);

  // Add my business fields
  const [bizName, setBizName] = useState("");
  const [bizCategory, setBizCategory] = useState("Retail & textiles");
  const [bizCustomCategory, setBizCustomCategory] = useState("");
  const [bizAddress, setBizAddress] = useState("");
  const [bizLandmark, setBizLandmark] = useState("");
  const [bizPhone, setBizPhone] = useState("");
  const [bizWhatsappSame, setBizWhatsappSame] = useState(true);
  const [bizWhatsapp, setBizWhatsapp] = useState("");
  const [bizCoords, setBizCoords] = useState<{
    latitude?: number;
    longitude?: number;
  }>({});
  const [formErr, setFormErr] = useState("");

  const categories = useMemo(
    () => Array.from(new Set([...BUSINESS_LISTINGS.map((b) => b.category), "Other"])),
    []
  );

  useAndroidBack(
    useCallback(() => {
      if (adding) {
        setAdding(false);
        return true;
      }
      if (selected) {
        setSelected(null);
        return true;
      }
      return false;
    }, [adding, selected])
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BUSINESS_LISTINGS.filter(
      (b) =>
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSubmit = async () => {
    const resolvedCategory =
      bizCategory === "Other" ? bizCustomCategory.trim() : bizCategory.trim();
    if (!bizName.trim() || !resolvedCategory || !bizAddress.trim() || !bizPhone.trim()) {
      setFormErr(
        bizCategory === "Other" && !bizCustomCategory.trim()
          ? "Please enter your category."
          : "Business name, occupation/category, address, and business number are required."
      );
      return;
    }
    setFormErr("");
    setSavingBiz(true);
    const res = await apiRequest<{ ok?: boolean; business?: BusinessListing }>(
      "/api/data/my-businesses",
      {
        method: "POST",
        body: {
          id: editingBizId ?? undefined,
          name: bizName.trim(),
          category: resolvedCategory,
          address: bizAddress.trim(),
          landmark: bizLandmark.trim(),
          businessPhone: bizPhone.trim(),
          whatsappNumber: (bizWhatsappSame ? bizPhone : bizWhatsapp).trim(),
          latitude: bizCoords.latitude ?? null,
          longitude: bizCoords.longitude ?? null,
        },
      }
    );
    setSavingBiz(false);
    if (!res.ok) {
      setFormErr(res.error ?? "Could not save business. Please try again.");
      return;
    }
    setSubmittedName(bizName.trim());
    setEditingBizId(null);
    setBizName("");
    setBizCategory("Retail & textiles");
    setBizCustomCategory("");
    setBizAddress("");
    setBizLandmark("");
    setBizPhone("");
    setBizWhatsappSame(true);
    setBizWhatsapp("");
    setBizCoords({});
    setAdding(false);
    setViewingMine(true);
    void loadMyBusinesses();
  };

  const handleRemoveMine = async (id: string) => {
    setDeletingBizId(id);
    setMineError("");
    const res = await apiRequest<{ ok?: boolean }>(
      `/api/data/my-businesses?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    setDeletingBizId(null);
    if (!res.ok) {
      setMineError(res.error ?? "Could not remove listing.");
      return;
    }
    setConfirmDeleteId(null);
    setMyBusinesses((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => {
            if (adding) {
              setAdding(false);
              setEditingBizId(null);
            } else if (viewingMine) {
              setViewingMine(false);
            } else if (selected) {
              setSelected(null);
            } else {
              router.back();
            }
          }}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>
            {adding || viewingMine || selected ? "Business directory" : "Services"}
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
          {adding ? (
            <Card style={{ gap: 12 }}>
              <Eyebrow>New listing</Eyebrow>
              <Text style={styles.title}>Add my business</Text>
              <NoticeBanner
                title="Admin approval required"
                description="Listed after admin approval."
              />
              <Input
                label="Business name *"
                value={bizName}
                onChangeText={setBizName}
                placeholder="e.g. Goyal Textiles"
              />
              <Text style={styles.meta}>Occupation / category *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {categories.map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setBizCategory(cat)}
                    style={[
                      {
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: bizCategory === cat ? colors.primary : colors.border,
                        backgroundColor: bizCategory === cat ? colors.tint : colors.surface,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: bizCategory === cat ? fonts.semibold : fonts.medium,
                        fontSize: 13,
                        color: bizCategory === cat ? colors.primary : colors.ink,
                      }}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              {bizCategory === "Other" ? (
                <Input
                  label="Enter your category *"
                  value={bizCustomCategory}
                  onChangeText={setBizCustomCategory}
                  placeholder="e.g. Catering, Transport, Solar"
                />
              ) : null}
              <Input
                label="Address *"
                value={bizAddress}
                onChangeText={setBizAddress}
                placeholder="Enter business address"
              />
              <Input
                label="Landmark"
                value={bizLandmark}
                onChangeText={setBizLandmark}
                placeholder="e.g. Near Samaj Bhavan"
              />
              <View style={{ gap: 6 }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }}>
                  Business map location (optional)
                </Text>
                <LeafletLocationPicker
                  mode="business"
                  latitude={bizCoords.latitude}
                  longitude={bizCoords.longitude}
                  defaultQuery={bizAddress}
                  onChange={(picked) => {
                    setBizCoords({
                      latitude: picked.latitude,
                      longitude: picked.longitude,
                    });
                    if (picked.address) setBizAddress(picked.address);
                  }}
                />
              </View>
              <Input
                label="Business number *"
                value={bizPhone}
                onChangeText={(val) => {
                  setBizPhone(val);
                  if (bizWhatsappSame) setBizWhatsapp(val);
                }}
                placeholder="Public to approved members"
                keyboardType="phone-pad"
              />
              <Input
                label="Business WhatsApp number"
                value={bizWhatsappSame ? bizPhone : bizWhatsapp}
                onChangeText={setBizWhatsapp}
                editable={!bizWhatsappSame}
                placeholder="WhatsApp contact number"
                keyboardType="phone-pad"
                style={
                  bizWhatsappSame
                    ? { backgroundColor: colors.canvas, color: colors.muted }
                    : undefined
                }
              />
              <Pressable
                onPress={() => {
                  const next = !bizWhatsappSame;
                  setBizWhatsappSame(next);
                  if (next) setBizWhatsapp(bizPhone);
                }}
                style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 }}
              >
                <Ionicons
                  name={bizWhatsappSame ? "checkbox" : "square-outline"}
                  size={22}
                  color={colors.primary}
                />
                <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: colors.ink }}>
                  Same as business number
                </Text>
              </Pressable>
              {formErr ? <Text style={styles.error}>{formErr}</Text> : null}
              <Button
                label={savingBiz ? "Submitting…" : "Submit for approval"}
                loading={savingBiz}
                onPress={() => void handleSubmit()}
                fullWidth
              />
            </Card>
          ) : viewingMine ? (
            <>
              <View style={{ gap: 4 }}>
                <Eyebrow>My listings</Eyebrow>
                <Text style={styles.title}>My businesses</Text>
                <Text style={styles.meta}>
                  Editing name or category sends the listing back for admin approval.
                </Text>
              </View>

              <Button
                label="Add my business"
                onPress={() => {
                  setEditingBizId(null);
                  setViewingMine(false);
                  setAdding(true);
                }}
                fullWidth
              />

              {mineError ? (
                <View style={styles.savedBox}>
                  <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.danger }}>
                    {mineError}
                  </Text>
                </View>
              ) : null}

              {loadingMine ? (
                <ActivityIndicator color={colors.primary} style={{ paddingVertical: 20 }} />
              ) : myBusinesses.length === 0 ? (
                <EmptyState
                  title="No businesses yet"
                  description="Add your business to get listed."
                  actionLabel="Add my business"
                  onAction={() => {
                    setViewingMine(false);
                    setAdding(true);
                  }}
                />
              ) : (
                myBusinesses.map((biz) => (
                  <Card key={biz.id} style={{ gap: 10 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ink }}>{biz.name}</Text>
                        <Text style={styles.meta}>
                          {biz.category} · {biz.businessPhone}
                        </Text>
                      </View>
                      <Badge
                        label={
                          biz.status === "approved"
                            ? "Approved"
                            : biz.status === "rejected"
                            ? "Rejected"
                            : "Pending"
                        }
                        variant={
                          biz.status === "approved"
                            ? "success"
                            : biz.status === "rejected"
                            ? "danger"
                            : "saffron"
                        }
                      />
                    </View>

                    {confirmDeleteId === biz.id ? (
                      <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
                        <Text style={styles.meta}>Remove {biz.name}?</Text>
                        <View style={{ flexDirection: "row", gap: 8 }}>
                          <Button
                            label="Confirm remove"
                            loading={deletingBizId === biz.id}
                            style={{ flex: 1, backgroundColor: colors.danger }}
                            onPress={() => void handleRemoveMine(biz.id)}
                          />
                          <Button
                            label="Cancel"
                            variant="outline"
                            style={{ flex: 1 }}
                            onPress={() => setConfirmDeleteId(null)}
                          />
                        </View>
                      </View>
                    ) : (
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        <Button
                          label="Edit"
                          variant="outline"
                          style={{ flex: 1 }}
                          onPress={() => {
                            setEditingBizId(biz.id);
                            setBizName(biz.name);
                            setBizCategory(
                              categories.includes(biz.category) ? biz.category : "Other"
                            );
                            setBizCustomCategory(
                              categories.includes(biz.category) ? "" : biz.category
                            );
                            setBizAddress(biz.address);
                            setBizPhone(biz.businessPhone);
                            setBizCoords({
                              latitude: biz.latitude,
                              longitude: biz.longitude,
                            });
                            setViewingMine(false);
                            setAdding(true);
                          }}
                        />
                        <Button
                          label="Remove"
                          variant="outline"
                          style={{ flex: 1 }}
                          onPress={() => setConfirmDeleteId(biz.id)}
                        />
                      </View>
                    )}
                  </Card>
                ))
              )}
            </>
          ) : selected ? (
            <>
              <View style={{ gap: 4 }}>
                <Eyebrow>Verified member business</Eyebrow>
                <Text style={styles.title}>{selected.name}</Text>
                <Text style={styles.meta}>
                  {selected.category} · {selected.city}
                </Text>
              </View>
              <Card style={{ gap: 10 }}>
                <Text style={styles.body}>{selected.description}</Text>
                <Text style={styles.meta}>Hours: {selected.hours}</Text>
                <Text style={styles.meta}>Address: {selected.address}</Text>
                <Text style={styles.meta}>
                  Business number: {selected.businessPhone}
                </Text>
                <LeafletMapView
                  title={selected.name}
                  address={`${selected.address}, ${selected.city}`}
                  latitude={selected.latitude}
                  longitude={selected.longitude}
                  height={180}
                  showDirectionsButton={false}
                />
              </Card>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <CallButton phone={selected.businessPhone} />
                <WhatsAppButton
                  phone={selected.businessPhone}
                  message={`Namaskar, I found ${selected.name} on the Akola Agrawal Samaj app.`}
                />
                <DirectionsButton
                  destination={`${selected.name}, ${selected.address}, ${selected.city}`}
                />
              </View>
            </>
          ) : (
            <>
              <View style={{ gap: 4 }}>
                <Eyebrow>Business</Eyebrow>
                <Text style={styles.title}>Business directory</Text>
                <Text style={styles.meta}>
                  Member-owned businesses.
                </Text>
              </View>

              {submittedName ? (
                <View style={styles.savedBox}>
                  <Ionicons
                    name="time-outline"
                    size={18}
                    color={colors.saffronText}
                  />
                  <Text style={styles.savedText}>
                    {submittedName} submitted for admin approval before listing.
                  </Text>
                </View>
              ) : null}

              <View style={{ flexDirection: "row", gap: 10 }}>
                <Button
                  label="View my business"
                  variant="outline"
                  onPress={() => setViewingMine(true)}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Add my business"
                  onPress={() => {
                    setEditingBizId(null);
                    setAdding(true);
                  }}
                  style={{ flex: 1 }}
                />
              </View>

              <SearchInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search by name or service"
              />
              {filtered.length === 0 ? (
                <EmptyState
                  title="No businesses found"
                  description="Try a different keyword."
                  actionLabel="Clear search"
                  onAction={() => {
                    setQuery("");
                    setPage(1);
                  }}
                />
              ) : (
                <ResponsiveCardGrid
                  items={filtered}
                  keyExtractor={(biz) => biz.id}
                  showAll={showAll}
                  onToggleShowAll={setShowAll}
                  hasActiveFilter={Boolean(query.trim())}
                  page={page}
                  onPageChange={setPage}
                  pageSize={20}
                  previewCount={6}
                  entityLabel="businesses"
                  renderItem={(biz) => (
                    <Pressable onPress={() => setSelected(biz)}>
                      <Card style={styles.row}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.name}>{biz.name}</Text>
                          <Text style={styles.meta}>
                            {biz.category} · {biz.city} · {biz.hours}
                          </Text>
                          <Text style={styles.call}>{biz.businessPhone}</Text>
                        </View>
                        <Badge label="Verified" variant="success" />
                      </Card>
                    </Pressable>
                  )}
                />
              )}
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
  content: { backgroundColor: colors.canvas, padding: 16, gap: 14, flexGrow: 1 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.ink },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  call: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary, marginTop: 2 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 16 },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  savedBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.saffronTint,
    borderColor: colors.saffronBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  savedText: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
});
