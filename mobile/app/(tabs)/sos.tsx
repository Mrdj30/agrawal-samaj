import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Badge,
  Button,
  Card,
  Eyebrow,
  HeaderBar,
  Input,
  NoticeBanner,
  SearchInput,
} from "@/components";
import { ResponsiveCardGrid } from "@/components/ResponsiveCardGrid";
import { LeafletLocationPicker } from "@/components/LeafletLocationPicker";
import { LeafletMapView } from "@/components/LeafletMapView";
import { UnitStepper } from "@/components/MicroInteractions";
import { apiRequest } from "@/lib/api";

interface HospitalOption {
  id: string;
  name: string;
  city: string;
  address: string;
  latitude?: number;
  longitude?: number;
}
import { useAndroidBack } from "@/hooks/useAndroidBack";
import {
  BLOOD_DONORS,
  BLOOD_GROUP_OPTIONS,
  BLOOD_SOS_REQUESTS,
  FAMILIES,
} from "@/data/dummy";
import { colors, fonts, radius } from "@/theme/tokens";

export default function SosTab() {
  const [view, setView] = useState<"hub" | "create" | "matches">("hub");
  const [sosQuery, setSosQuery] = useState("");
  const [sosShowAll, setSosShowAll] = useState(false);
  const [sosPage, setSosPage] = useState(1);
  const [showAllAvail, setShowAllAvail] = useState(false);
  const [showAllOther, setShowAllOther] = useState(false);
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [units, setUnits] = useState("2");
  const [city, setCity] = useState("Akola");
  const [hospital, setHospital] = useState("Civil Hospital");

  // "I can donate" synced with shared server API (/api/blood/respond)
  const [myResponses, setMyResponses] = useState<string[]>([]);
  const [responseCounts, setResponseCounts] = useState<Record<string, number>>({});
  const [donateReq, setDonateReq] = useState<(typeof BLOOD_SOS_REQUESTS)[number] | null>(null);
  const [donateConsent, setDonateConsent] = useState(false);
  const [donateLoading, setDonateLoading] = useState(false);
  const [donateFeedback, setDonateFeedback] = useState("");
  const [donateError, setDonateError] = useState("");
  const [familyMatchesByGroup, setFamilyMatchesByGroup] = useState<
    Record<
      string,
      {
        canDonate: Array<{
          memberId: string;
          name: string;
          bloodGroup: string;
          matchType: "Same group" | "Compatible";
          reason?: string;
        }>;
        notAvailable: Array<{
          memberId: string;
          name: string;
          bloodGroup: string;
          matchType: "Same group" | "Compatible";
          reason?: string;
        }>;
      }
    >
  >({});
  const [selectedDonorId, setSelectedDonorId] = useState("");

  useEffect(() => {
    apiRequest<{
      ok?: boolean;
      matchesByGroup?: typeof familyMatchesByGroup;
    }>("/api/blood/family-matches").then((res) => {
      if (res.ok && res.data?.matchesByGroup) {
        setFamilyMatchesByGroup(res.data.matchesByGroup);
      }
    });
  }, []);

  // Saved hospitals from shared server (/api/hospitals) — no invented coordinates
  const [savedHospitals, setSavedHospitals] = useState<HospitalOption[]>([]);
  const [hospitalChoice, setHospitalChoice] = useState("OTHER");
  const [hospitalAddress, setHospitalAddress] = useState("");
  const [hospitalCoords, setHospitalCoords] = useState<{
    latitude?: number;
    longitude?: number;
  }>({});

  useEffect(() => {
    apiRequest<{ ok?: boolean; hospitals?: HospitalOption[] }>("/api/hospitals").then(
      (res) => {
        if (res.ok && Array.isArray(res.data?.hospitals)) {
          setSavedHospitals(res.data!.hospitals!);
          const first = res.data!.hospitals!.find(
            (h) => h.city.toLowerCase() === city.toLowerCase()
          );
          if (first) {
            setHospitalChoice(first.id);
            setHospital(first.name);
            setHospitalAddress(first.address);
            setHospitalCoords({ latitude: first.latitude, longitude: first.longitude });
          }
        }
      }
    );
  }, []);

  const cityHospitals = useMemo(
    () => savedHospitals.filter((h) => h.city.toLowerCase() === city.toLowerCase()),
    [savedHospitals, city]
  );

  const selectedHospitalObj =
    hospitalChoice !== "OTHER"
      ? cityHospitals.find((h) => h.id === hospitalChoice)
      : undefined;
  const resolvedHospitalName =
    hospitalChoice === "OTHER"
      ? hospital.trim()
      : selectedHospitalObj?.name ?? hospital.trim();
  const resolvedHospitalAddress =
    hospitalChoice === "OTHER"
      ? hospitalAddress.trim() || `${resolvedHospitalName}, ${city}`
      : selectedHospitalObj?.address ?? `${resolvedHospitalName}, ${city}`;
  const resolvedLat =
    hospitalChoice === "OTHER"
      ? hospitalCoords.latitude
      : selectedHospitalObj?.latitude;
  const resolvedLng =
    hospitalChoice === "OTHER"
      ? hospitalCoords.longitude
      : selectedHospitalObj?.longitude;

  useEffect(() => {
    apiRequest<{
      ok?: boolean;
      myResponses?: string[];
      counts?: Record<string, number>;
    }>("/api/blood/respond").then((res) => {
      if (res.ok && res.data) {
        setMyResponses(Array.isArray(res.data.myResponses) ? res.data.myResponses : []);
        if (res.data.counts) setResponseCounts(res.data.counts);
      }
    });
  }, []);

  const submitDonate = async () => {
    if (!donateReq) return;
    if (!donateConsent) {
      setDonateError("Please check the consent box to confirm.");
      return;
    }
    setDonateLoading(true);
    setDonateError("");
    const res = await apiRequest<{
      ok?: boolean;
      message?: string;
      counts?: Record<string, number>;
    }>("/api/blood/respond", {
      method: "POST",
      body: {
        requestId: donateReq.id,
        consentGiven: true,
        availableNow: true,
        bloodGroup: donateReq.bloodGroup,
        city: donateReq.city,
      },
    });
    setDonateLoading(false);
    if (!res.ok) {
      setDonateError(res.error ?? "Could not record your consent.");
      return;
    }
    setMyResponses((prev) =>
      prev.includes(donateReq.id) ? prev : [...prev, donateReq.id]
    );
    if (res.data?.counts) setResponseCounts(res.data.counts);
    setDonateFeedback(
      res.data?.message ??
        "Thank you. Your consent to donate has been recorded securely."
    );
    setDonateReq(null);
    setDonateConsent(false);
  };
  const [contact1, setContact1] = useState("00000 01024");
  const [contact2, setContact2] = useState("");
  const [error, setError] = useState("");

  useAndroidBack(
    useCallback(() => {
      if (view !== "hub") {
        setView("hub");
        return true;
      }
      return false;
    }, [view])
  );

  const matchingFamilies = useMemo(() => {
    return FAMILIES.filter(
      (fam) =>
        fam.city.toLowerCase() === city.trim().toLowerCase() &&
        (fam.members.length > 0
          ? fam.members.some((m) => m.bloodGroup === bloodGroup)
          : fam.bloodGroups.includes(bloodGroup))
    ).map((fam) => {
      const groupCount =
        fam.members.length > 0
          ? fam.members.filter((m) => m.bloodGroup === bloodGroup).length
          : 1;
      const memberIds = new Set(fam.members.map((m) => m.id));
      const availableDonorCount = BLOOD_DONORS.filter(
        (d) =>
          memberIds.has(d.memberId) &&
          d.city.toLowerCase() === city.trim().toLowerCase() &&
          d.bloodGroup === bloodGroup &&
          d.consentGiven &&
          d.availableToday
      ).length;
      return { family: fam, groupCount, availableDonorCount };
    });
  }, [city, bloodGroup]);

  const totalRegistered = matchingFamilies.reduce(
    (sum, item) => sum + item.groupCount,
    0
  );
  const availableDonorsCount = useMemo(
    () =>
      BLOOD_DONORS.filter(
        (d) =>
          d.city.toLowerCase() === city.trim().toLowerCase() &&
          d.bloodGroup === bloodGroup &&
          d.consentGiven &&
          d.availableToday
      ).length,
    [city, bloodGroup]
  );

  const handleSubmit = () => {
    if (!city.trim() || !hospital.trim()) {
      setError("City and hospital are required.");
      return;
    }
    if (contact1.replace(/\D/g, "").length < 10) {
      setError("Contact number 1 is required.");
      return;
    }
    setError("");
    setView("matches");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderBar subtitle="Community support" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Eyebrow>
                {view === "hub"
                  ? "Community support"
                  : view === "create"
                  ? "New request"
                  : "City summary"}
              </Eyebrow>
              <Text style={styles.title}>
                {view === "hub"
                  ? "Blood SOS"
                  : view === "create"
                  ? "Create request"
                  : `${bloodGroup} in ${city}`}
              </Text>
            </View>
            {view !== "hub" ? (
              <Pressable onPress={() => setView("hub")} style={styles.backHit}>
                <Text style={styles.backText}>← Back</Text>
              </Pressable>
            ) : null}
          </View>

          {view === "hub" ? (
            <>
              <View style={styles.urgentBanner}>
                <Text style={styles.urgentTitle}>Need blood urgently?</Text>
                <Text style={styles.urgentBody}>
                  Create a request to see registered members and separately,
                  consented & available donors in your city.
                </Text>
                <Button
                  label="Create urgent request"
                  variant="surface"
                  onPress={() => setView("create")}
                />
              </View>

              <Text style={styles.sectionTitle}>Recent requests</Text>
              <SearchInput
                value={sosQuery}
                onChangeText={(t) => {
                  setSosQuery(t);
                  setSosPage(1);
                }}
                placeholder="Search hospital, city, code or blood group"
              />
              <ResponsiveCardGrid
                items={BLOOD_SOS_REQUESTS.filter((req) => {
                  const q = sosQuery.trim().toLowerCase();
                  return (
                    !q ||
                    req.hospital.toLowerCase().includes(q) ||
                    req.city.toLowerCase().includes(q) ||
                    req.sosCode.toLowerCase().includes(q) ||
                    req.bloodGroup.toLowerCase().includes(q)
                  );
                })}
                keyExtractor={(req) => req.id}
                showAll={sosShowAll}
                onToggleShowAll={setSosShowAll}
                hasActiveFilter={Boolean(sosQuery.trim())}
                page={sosPage}
                onPageChange={setSosPage}
                pageSize={12}
                previewCount={6}
                entityLabel="requests"
                renderItem={(req) => {
                  const volunteered = myResponses.includes(req.id);
                  const volCount = responseCounts[req.id] ?? 0;
                  const famMatch = familyMatchesByGroup[req.bloodGroup];
                  const canDonateList = famMatch?.canDonate ?? [];
                  const notAvailList = famMatch?.notAvailable ?? [];
                  const compatibleAdultsNotAvail = notAvailList.filter(
                    (d) => d.reason !== "Age outside 18–65"
                  );
                  const selectableDonors = [
                    ...canDonateList,
                    ...compatibleAdultsNotAvail,
                  ];
                  const hasCompatibleAdult = selectableDonors.length > 0;
                  const disabledReason =
                    !hasCompatibleAdult && !volunteered
                      ? notAvailList.length > 0
                        ? "Matching family member is outside eligible age (18–65)."
                        : "No compatible adult (18–65) in your family."
                      : "";
                  return (
                    <Card style={{ gap: 10 }}>
                      <View style={styles.row}>
                        <View style={styles.rowLeft}>
                          <Text style={styles.reqTitle}>
                            {req.bloodGroup} · {req.hospital}, {req.city}
                          </Text>
                          <Text style={styles.meta}>
                            {req.sosCode} · {req.unitsNeeded}{" "}
                            {req.unitsNeeded === 1 ? "unit" : "units"} ·{" "}
                            {req.requestedAt}
                          </Text>
                          {volCount > 0 ? (
                            <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.success, marginTop: 2 }}>
                              {volCount}{" "}
                              {volCount === 1
                                ? "consented volunteer"
                                : "consented volunteers"}
                            </Text>
                          ) : null}
                        </View>
                        <Badge
                          label={req.status === "fulfilled" ? "Fulfilled" : "Matching"}
                          variant={req.status === "fulfilled" ? "success" : "saffron"}
                        />
                      </View>

                      {/* Server-calculated From your family line */}
                      <View
                        style={{
                          borderRadius: radius.control,
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.canvas,
                          padding: 10,
                          gap: 3,
                        }}
                      >
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ink }}>
                          From your family
                        </Text>
                        {canDonateList.length > 0 ? (
                          <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.success }}>
                            {canDonateList.length} can donate:{" "}
                            {canDonateList
                              .map((d) => `${d.name} (${d.bloodGroup}, ${d.matchType})`)
                              .join(", ")}
                          </Text>
                        ) : null}
                        {notAvailList.length > 0 ? (
                          <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.muted }}>
                            {notAvailList
                              .map((d) => `${d.name} (${d.bloodGroup})`)
                              .join(", ")}{" "}
                            · Not marked available
                          </Text>
                        ) : null}
                        {canDonateList.length === 0 && notAvailList.length === 0 ? (
                          <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.muted }}>
                            No matching member in your family
                          </Text>
                        ) : null}
                      </View>

                      {req.status !== "fulfilled" ? (
                        <>
                          <Button
                            label={volunteered ? "✓ Consent recorded" : "I can donate"}
                            disabled={!hasCompatibleAdult && !volunteered}
                            variant={volunteered ? "outline" : "primary"}
                            onPress={() => {
                              setDonateReq(req);
                              setSelectedDonorId(selectableDonors[0]?.memberId ?? "");
                              setDonateConsent(volunteered);
                              setDonateError("");
                              setDonateFeedback("");
                            }}
                          />
                          {disabledReason ? (
                            <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textAlign: "center" }}>
                              {disabledReason}
                            </Text>
                          ) : null}
                        </>
                      ) : null}
                    </Card>
                  );
                }}
              />
              {donateFeedback ? (
                <View
                  style={{
                    borderRadius: radius.card,
                    borderWidth: 1,
                    borderColor: "rgba(35,100,71,0.3)",
                    backgroundColor: "rgba(35,100,71,0.08)",
                    padding: 12,
                  }}
                >
                  <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: colors.success }}>
                    {donateFeedback}
                  </Text>
                </View>
              ) : null}

              <Modal
                visible={Boolean(donateReq)}
                transparent
                animationType="fade"
                onRequestClose={() => setDonateReq(null)}
              >
                <View
                  style={{
                    flex: 1,
                    backgroundColor: "rgba(0,0,0,0.45)",
                    justifyContent: "center",
                    padding: 16,
                  }}
                >
                  <Card style={{ gap: 12 }}>
                    <Eyebrow>Blood donation confirmation</Eyebrow>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: colors.ink }}>
                      Confirm you can donate ({donateReq?.bloodGroup})
                    </Text>
                    <Text style={styles.meta}>
                      {donateReq?.hospital}, {donateReq?.city} ·{" "}
                      {donateReq?.unitsNeeded}{" "}
                      {donateReq?.unitsNeeded === 1 ? "unit" : "units"} needed.
                    </Text>
                    {donateReq
                      ? (() => {
                          const fm = familyMatchesByGroup[donateReq.bloodGroup];
                          const list = [
                            ...(fm?.canDonate ?? []),
                            ...(fm?.notAvailable ?? []).filter(
                              (d) => d.reason !== "Age outside 18–65"
                            ),
                          ];
                          if (list.length === 0) return null;
                          return (
                            <View style={{ gap: 6 }}>
                              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ink }}>
                                Choose compatible family member
                              </Text>
                              {list.map((d) => (
                                <Pressable
                                  key={d.memberId}
                                  onPress={() => setSelectedDonorId(d.memberId)}
                                  style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: 10,
                                    borderRadius: radius.control,
                                    borderWidth: 1,
                                    borderColor:
                                      selectedDonorId === d.memberId
                                        ? colors.primary
                                        : colors.border,
                                    backgroundColor:
                                      selectedDonorId === d.memberId
                                        ? colors.tint
                                        : colors.surface,
                                  }}
                                >
                                  <View style={{ flex: 1 }}>
                                    <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: colors.ink }}>
                                      {d.name} ({d.bloodGroup})
                                    </Text>
                                    {d.reason ? (
                                      <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>
                                        {d.reason} — confirm availability below
                                      </Text>
                                    ) : null}
                                  </View>
                                  <Badge label={d.matchType} variant="success" />
                                </Pressable>
                              ))}
                            </View>
                          );
                        })()
                      : null}
                    <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.muted }}>
                      Final eligibility and compatibility must be confirmed by the hospital or blood bank.
                    </Text>
                    <Pressable
                      onPress={() => setDonateConsent((c) => !c)}
                      style={{
                        flexDirection: "row",
                        alignItems: "flex-start",
                        gap: 10,
                        padding: 12,
                        borderRadius: radius.control,
                        borderWidth: 1,
                        borderColor: colors.border,
                        backgroundColor: colors.canvas,
                      }}
                    >
                      <Ionicons
                        name={donateConsent ? "checkbox" : "square-outline"}
                        size={22}
                        color={colors.primary}
                      />
                      <Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.ink }}>
                        I voluntarily consent to donate blood if eligible. My
                        private mobile number stays hidden from other members.
                      </Text>
                    </Pressable>
                    {donateError ? (
                      <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.danger }}>
                        {donateError}
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: "row", gap: 10 }}>
                      <Button
                        label="Cancel"
                        variant="outline"
                        onPress={() => setDonateReq(null)}
                        style={{ flex: 1 }}
                      />
                      <Button
                        label="Confirm"
                        loading={donateLoading}
                        onPress={submitDonate}
                        style={{ flex: 1 }}
                      />
                    </View>
                  </Card>
                </View>
              </Modal>
            </>
          ) : view === "create" ? (
            <Card style={{ gap: 14 }}>
              <Text style={styles.label}>Blood group *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {BLOOD_GROUP_OPTIONS.map((bg) => (
                  <Pressable
                    key={bg}
                    onPress={() => setBloodGroup(bg)}
                    style={[styles.chip, bloodGroup === bg && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        bloodGroup === bg && styles.chipTextActive,
                      ]}
                    >
                      {bg}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <UnitStepper
                label="Units needed *"
                value={Number(units) || 1}
                min={1}
                max={10}
                onChange={(n) => setUnits(String(n))}
              />
              <Input label="City *" value={city} onChangeText={setCity} />
              <Text style={styles.label}>Hospital *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {cityHospitals.map((h) => (
                  <Pressable
                    key={h.id}
                    onPress={() => {
                      setHospitalChoice(h.id);
                      setHospital(h.name);
                      setHospitalAddress(h.address);
                      setHospitalCoords({
                        latitude: h.latitude,
                        longitude: h.longitude,
                      });
                    }}
                    style={[
                      styles.chip,
                      hospitalChoice === h.id && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        hospitalChoice === h.id && styles.chipTextActive,
                      ]}
                    >
                      {h.name}
                    </Text>
                  </Pressable>
                ))}
                <Pressable
                  onPress={() => {
                    setHospitalChoice("OTHER");
                    setHospital("");
                    setHospitalAddress("");
                    setHospitalCoords({});
                  }}
                  style={[
                    styles.chip,
                    hospitalChoice === "OTHER" && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      hospitalChoice === "OTHER" && styles.chipTextActive,
                    ]}
                  >
                    Other
                  </Text>
                </Pressable>
              </ScrollView>
              {hospitalChoice === "OTHER" ? (
                <>
                  <Input
                    label="Hospital name *"
                    value={hospital}
                    onChangeText={setHospital}
                    placeholder="Enter hospital name"
                  />
                  <Input
                    label="Hospital address"
                    value={hospitalAddress}
                    onChangeText={setHospitalAddress}
                    placeholder="Street or landmark"
                  />
                  <LeafletLocationPicker
                    mode="hospital"
                    city={city}
                    latitude={hospitalCoords.latitude}
                    longitude={hospitalCoords.longitude}
                    defaultQuery={`${hospital} ${city}`.trim()}
                    onChange={(picked) => {
                      setHospitalCoords({
                        latitude: picked.latitude,
                        longitude: picked.longitude,
                      });
                      if (picked.name) setHospital(picked.name);
                      if (picked.address) setHospitalAddress(picked.address);
                      if (picked.city) setCity(picked.city);
                    }}
                  />
                </>
              ) : null}
              <Input
                label="Contact number 1 *"
                value={contact1}
                onChangeText={setContact1}
                keyboardType="phone-pad"
              />
              <Input
                label="Contact number 2 (optional)"
                value={contact2}
                onChangeText={setContact2}
                placeholder="Optional"
                keyboardType="phone-pad"
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button label="Submit request" onPress={handleSubmit} fullWidth />
            </Card>
          ) : (
            <>
              <Card style={{ gap: 8 }}>
                <Eyebrow>Hospital location</Eyebrow>
                <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>
                  {resolvedHospitalName || hospital}
                </Text>
                <Text style={styles.meta}>{resolvedHospitalAddress}</Text>
                <LeafletMapView
                  title={resolvedHospitalName || hospital}
                  address={resolvedHospitalAddress}
                  latitude={resolvedLat}
                  longitude={resolvedLng}
                  height={180}
                />
              </Card>

              <View style={styles.statsRow}>
                <Card style={styles.statCard}>
                  <Text style={styles.statVal}>{totalRegistered}</Text>
                  <Text style={styles.meta}>
                    Registered members ({bloodGroup})
                  </Text>
                </Card>
                <Card
                  style={[
                    styles.statCard,
                    {
                      backgroundColor: colors.successTint,
                      borderColor: colors.successBorder,
                    },
                  ]}
                >
                  <Text style={styles.statVal}>{availableDonorsCount}</Text>
                  <Text style={styles.meta}>
                    Consented & available donors
                  </Text>
                </Card>
              </View>

              <NoticeBanner
                title="Hospital confirmation required"
                description="Eligibility must be confirmed by the hospital. Registered members are not available donors without consent and availability."
              />

              {(() => {
                const availFams = [...matchingFamilies]
                  .filter((x) => x.availableDonorCount > 0)
                  .sort(
                    (a, b) =>
                      b.availableDonorCount - a.availableDonorCount ||
                      b.groupCount - a.groupCount
                  );
                const otherFams = [...matchingFamilies]
                  .filter((x) => x.availableDonorCount === 0)
                  .sort((a, b) => b.groupCount - a.groupCount);

                const renderGroup = (
                  title: string,
                  list: typeof matchingFamilies,
                  expanded: boolean,
                  setExpanded: (v: boolean) => void
                ) => {
                  const visible = expanded ? list : list.slice(0, 6);
                  return (
                    <View style={{ gap: 10 }}>
                      <Text style={styles.sectionTitle}>
                        {title} ({list.length})
                      </Text>
                      {list.length === 0 ? (
                        <Card>
                          <Text style={styles.meta}>
                            No families in this category for {bloodGroup} in {city}.
                          </Text>
                        </Card>
                      ) : (
                        <>
                          {visible.map(
                            ({ family, groupCount, availableDonorCount }) => (
                              <Card key={family.id} style={{ gap: 6 }}>
                                <Text style={styles.reqTitle}>
                                  {family.familyName}
                                </Text>
                                <Text style={styles.meta}>
                                  {bloodGroup} count: {groupCount} · Available donors:{" "}
                                  {availableDonorCount}
                                </Text>
                                <Text style={styles.meta}>
                                  Head: {family.headName} · {family.designatedContact}
                                </Text>
                                <Button
                                  label="Call family head"
                                  variant={availableDonorCount > 0 ? "primary" : "outline"}
                                  onPress={() =>
                                    Linking.openURL(
                                      `tel:${family.designatedContact.replace(/\s+/g, "")}`
                                    )
                                  }
                                  style={{ marginTop: 4 }}
                                />
                              </Card>
                            )
                          )}
                          {!expanded && list.length > 6 ? (
                            <Button
                              label={`View all (${list.length})`}
                              variant="outline"
                              onPress={() => setExpanded(true)}
                            />
                          ) : null}
                        </>
                      )}
                    </View>
                  );
                };

                return (
                  <View style={{ gap: 18 }}>
                    {renderGroup("Available donors", availFams, showAllAvail, setShowAllAvail)}
                    {renderGroup("Other matching families", otherFams, showAllOther, setShowAllOther)}
                  </View>
                );
              })()}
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
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  headerRow: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  backHit: { paddingVertical: 8, paddingHorizontal: 8 },
  backText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  urgentBanner: {
    backgroundColor: colors.darkMaroon,
    borderRadius: radius.card,
    padding: 22,
    gap: 10,
  },
  urgentTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.white },
  urgentBody: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(255,255,255,0.88)",
  },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  list: { gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 16,
  },
  rowLeft: { flex: 1, gap: 2 },
  reqTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.tint, borderColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  chipTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, gap: 4, padding: 14 },
  statVal: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
});
