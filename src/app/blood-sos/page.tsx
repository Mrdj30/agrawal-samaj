"use client";

import * as React from "react";
import { Phone } from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Input,
  MobileInput,
  SearchInput,
  Select,
  NoticeBanner,
  TablePagination,
} from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import { LazyOsmLocationPicker, LazyOsmMapView } from "@/components/maps";
import { UnitStepper } from "@/components/ui/MicroInteractions";
import type { HospitalRecord } from "@/lib/server/db";
import type { FamilyBloodMatchResult } from "@/lib/blood/compatibility";
import {
  BLOOD_DONORS,
  BLOOD_GROUP_OPTIONS,
  BLOOD_SOS_REQUESTS,
  FAMILIES,
} from "@/data/dummy";

const CITY_OPTIONS = Array.from(new Set(FAMILIES.map((f) => f.city)));

export default function BloodSosPage() {
  const PAGE_SIZE = 12;
  const PREVIEW_COUNT = 6;
  const [view, setView] = React.useState<"hub" | "create" | "matches" | "status">(
    "hub"
  );
  const [sosQuery, setSosQuery] = React.useState("");
  const [sosBloodFilter, setSosBloodFilter] = React.useState("");
  const [sosShowAll, setSosShowAll] = React.useState(false);
  const [sosPage, setSosPage] = React.useState(1);
  const [showAllAvail, setShowAllAvail] = React.useState(false);
  const [showAllOther, setShowAllOther] = React.useState(false);
  const [bloodGroup, setBloodGroup] = React.useState("O+");
  const [units, setUnits] = React.useState("2");
  const [city, setCity] = React.useState("Akola");
  const [hospital, setHospital] = React.useState("Civil Hospital");
  const [hospitalSelection, setHospitalSelection] = React.useState("Civil Hospital");
  const [hospitalAddress, setHospitalAddress] = React.useState("");
  const [hospitalCoords, setHospitalCoords] = React.useState<{
    latitude?: number;
    longitude?: number;
  }>({});
  const [savedHospitals, setSavedHospitals] = React.useState<HospitalRecord[]>([]);
  const [contact1, setContact1] = React.useState("00000 01024");

  React.useEffect(() => {
    fetch("/api/hospitals", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; hospitals?: HospitalRecord[] } | null) => {
        if (data?.ok && Array.isArray(data.hospitals)) {
          setSavedHospitals(data.hospitals);
        }
      })
      .catch(() => {});
  }, []);

  const cityHospitals = React.useMemo(
    () =>
      savedHospitals.filter(
        (h) => h.city.toLowerCase() === city.toLowerCase()
      ),
    [savedHospitals, city]
  );

  const activeHospitalObj = React.useMemo(
    () =>
      hospitalSelection !== "OTHER"
        ? cityHospitals.find((h) => h.id === hospitalSelection || h.name === hospitalSelection)
        : undefined,
    [cityHospitals, hospitalSelection]
  );

  const resolvedHospitalName =
    hospitalSelection === "OTHER"
      ? hospital.trim()
      : activeHospitalObj?.name ?? hospital.trim();
  const resolvedHospitalAddress =
    hospitalSelection === "OTHER"
      ? hospitalAddress.trim() || `${resolvedHospitalName}, ${city}`
      : activeHospitalObj?.address ?? `${resolvedHospitalName}, ${city}`;
  const resolvedLat =
    hospitalSelection === "OTHER"
      ? hospitalCoords.latitude
      : activeHospitalObj?.latitude;
  const resolvedLng =
    hospitalSelection === "OTHER"
      ? hospitalCoords.longitude
      : activeHospitalObj?.longitude;
  const [contact2, setContact2] = React.useState("");
  const [formError, setFormError] = React.useState("");
  const [fulfilled, setFulfilled] = React.useState(false);

  // "I can donate" state backed by shared database (/api/blood/respond)
  const [myResponses, setMyResponses] = React.useState<string[]>([]);
  const [responseCounts, setResponseCounts] = React.useState<Record<string, number>>({});
  const [donateModalReq, setDonateModalReq] = React.useState<
    (typeof BLOOD_SOS_REQUESTS)[number] | null
  >(null);
  const [donateConsent, setDonateConsent] = React.useState(false);
  const [donateSubmitting, setDonateSubmitting] = React.useState(false);
  const [donateFeedback, setDonateFeedback] = React.useState("");
  const [donateError, setDonateError] = React.useState("");
  const [familyMatchesByGroup, setFamilyMatchesByGroup] = React.useState<
    Record<string, FamilyBloodMatchResult>
  >({});
  const [selectedDonorId, setSelectedDonorId] = React.useState<string>("");

  React.useEffect(() => {
    fetch("/api/blood/family-matches", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            matchesByGroup?: Record<string, FamilyBloodMatchResult>;
          } | null
        ) => {
          if (data?.ok && data.matchesByGroup) {
            setFamilyMatchesByGroup(data.matchesByGroup);
          }
        }
      )
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    fetch("/api/blood/respond", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            myResponses?: string[];
            counts?: Record<string, number>;
          } | null
        ) => {
          if (data?.ok) {
            setMyResponses(Array.isArray(data.myResponses) ? data.myResponses : []);
            if (data.counts) setResponseCounts(data.counts);
          }
        }
      )
      .catch(() => {});
  }, []);

  const submitDonateResponse = async () => {
    if (!donateModalReq) return;
    if (!donateConsent) {
      setDonateError("Please check the consent box to confirm.");
      return;
    }
    setDonateSubmitting(true);
    setDonateError("");
    try {
      const res = await fetch("/api/blood/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: donateModalReq.id,
          consentGiven: true,
          availableNow: true,
          bloodGroup: donateModalReq.bloodGroup,
          city: donateModalReq.city,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        counts?: Record<string, number>;
      };
      if (!res.ok || !data.ok) {
        setDonateError(data.error ?? "Could not save your response.");
      } else {
        setMyResponses((prev) =>
          prev.includes(donateModalReq.id) ? prev : [...prev, donateModalReq.id]
        );
        if (data.counts) setResponseCounts(data.counts);
        setDonateFeedback(
          data.message ??
            "Thank you. Your consent to donate has been saved securely."
        );
        setDonateModalReq(null);
        setDonateConsent(false);
      }
    } catch {
      setDonateError("Network error. Please try again.");
    } finally {
      setDonateSubmitting(false);
    }
  };

  // Compute strict, honest matching for the selected city & blood group
  const matchingFamilies = React.useMemo(() => {
    return FAMILIES.filter(
      (fam) =>
        fam.city.toLowerCase() === city.toLowerCase() &&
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
          d.city.toLowerCase() === city.toLowerCase() &&
          d.bloodGroup === bloodGroup &&
          d.consentGiven &&
          d.availableToday
      ).length;
      return {
        family: fam,
        groupCount,
        availableDonorCount,
      };
    });
  }, [city, bloodGroup]);

  const totalRegisteredWithGroup = matchingFamilies.reduce(
    (sum, item) => sum + item.groupCount,
    0
  );

  const consentedAvailableDonors = React.useMemo(() => {
    return BLOOD_DONORS.filter(
      (d) =>
        d.city.toLowerCase() === city.toLowerCase() &&
        d.bloodGroup === bloodGroup &&
        d.consentGiven &&
        d.availableToday
    );
  }, [city, bloodGroup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim() || !hospital.trim()) {
      setFormError("Please enter both city and hospital.");
      return;
    }
    if (contact1.replace(/\D/g, "").length < 10) {
      setFormError("Contact number 1 is required (10 digits).");
      return;
    }
    setFormError("");
    setView("matches");
  };

  return (
    <MemberShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Eyebrow>
              {view === "hub"
                ? "Community support"
                : view === "create"
                ? "Blood SOS / New request"
                : view === "matches"
                ? "Blood SOS / City summary"
                : "Blood SOS / Track request"}
            </Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
              {view === "hub"
                ? "Blood SOS"
                : view === "create"
                ? "Create blood request"
                : view === "matches"
                ? `${bloodGroup} matches in ${city}`
                : "Request status"}
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              {view === "hub"
                ? "Find community donor support for urgent hospital requests."
                : view === "create"
                ? "Share only the details needed to coordinate a donation."
                : view === "matches"
                ? `${units} ${Number(units) === 1 ? "unit" : "units"} requested · ${hospital}, ${city}`
                : `SOS-0042 · ${bloodGroup} · ${units} units · ${hospital}, ${city}`}
            </p>
          </div>

          {view !== "hub" ? (
            <Button variant="ghost" size="sm" onClick={() => setView("hub")}>
              ← Back to Blood SOS
            </Button>
          ) : null}
        </div>

        {view === "hub" ? (
          <>
            <div className="rounded-2xl bg-dark-maroon px-6 py-5 sm:min-h-[100px] text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <h2 className="text-[20px] font-bold tracking-[-0.01em] leading-[1.2]">
                  Need blood urgently?
                </h2>
                <p className="text-[14px] leading-[1.5] text-white/85">
                  Create a request for admin review. For a medical emergency,
                  contact your hospital or local emergency services directly.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button variant="surface" onClick={() => setView("create")}>
                  Create urgent request
                </Button>
                <Button
                  variant="ghost"
                  className="text-white hover:bg-white/10"
                  onClick={() => setView("matches")}
                >
                  View city summary
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="text-[18px] font-bold text-ink">
                  Recent requests
                </h2>
                {sosShowAll && !sosQuery.trim() && !sosBloodFilter ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSosShowAll(false);
                      setSosPage(1);
                    }}
                    className="text-[14px] font-semibold text-primary hover:underline cursor-pointer self-start sm:self-auto"
                  >
                    Show 6 only
                  </button>
                ) : null}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <SearchInput
                    value={sosQuery}
                    onChange={(e) => {
                      setSosQuery(e.target.value);
                      setSosPage(1);
                    }}
                    placeholder="Search hospital, city, code or blood group"
                  />
                </div>
                <select
                  aria-label="Filter requests by blood group"
                  value={sosBloodFilter}
                  onChange={(e) => {
                    setSosBloodFilter(e.target.value);
                    setSosPage(1);
                  }}
                  className="min-h-[44px] sm:min-h-0 sm:h-11 rounded-full border border-border bg-surface px-4 text-[16px] sm:text-[14px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Blood group: All</option>
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              {(() => {
                const q = sosQuery.trim().toLowerCase();
                const filteredSos = BLOOD_SOS_REQUESTS.filter((req) => {
                  const matchesQ =
                    !q ||
                    req.hospital.toLowerCase().includes(q) ||
                    req.city.toLowerCase().includes(q) ||
                    req.sosCode.toLowerCase().includes(q) ||
                    req.bloodGroup.toLowerCase().includes(q);
                  const matchesBg =
                    !sosBloodFilter || req.bloodGroup === sosBloodFilter;
                  return matchesQ && matchesBg;
                });
                const hasFilter = Boolean(q || sosBloodFilter);
                const expanded = sosShowAll || hasFilter;
                const totalPages = Math.max(
                  1,
                  Math.ceil(filteredSos.length / PAGE_SIZE)
                );
                const safePage = Math.min(sosPage, totalPages);
                const pagedSos = expanded
                  ? filteredSos.slice(
                      (safePage - 1) * PAGE_SIZE,
                      safePage * PAGE_SIZE
                    )
                  : filteredSos.slice(0, PREVIEW_COUNT);

                return filteredSos.length === 0 ? (
                  <p className="border-t border-border py-6 text-[14px] text-muted">
                    No blood requests match your search or filter.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {pagedSos.map((req) => {
                        const alreadyVolunteered = myResponses.includes(req.id);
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
                        const hasAnyFamilyMatch = selectableDonors.length > 0;
                        const disabledReason =
                          !hasAnyFamilyMatch && !alreadyVolunteered
                            ? notAvailList.length > 0
                              ? "Matching family member is outside eligible age (18–65)."
                              : "No compatible adult (18–65) in your family."
                            : "";
                        return (
                          <div
                            key={req.id}
                            className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 text-left transition-colors hover:border-primary/40"
                          >
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <span className="inline-flex rounded-full bg-tint px-3 py-0.5 text-[14px] font-bold text-primary">
                                  {req.bloodGroup}
                                </span>
                                <Badge
                                  variant={
                                    req.status === "fulfilled"
                                      ? "success"
                                      : "saffron"
                                  }
                                >
                                  {req.status === "fulfilled"
                                    ? "Fulfilled"
                                    : "Matching"}
                                </Badge>
                              </div>
                              <p className="pt-1 text-[16px] font-semibold text-ink line-clamp-1">
                                {req.hospital}
                              </p>
                              <p className="text-[14px] text-muted">
                                {req.city} · {req.unitsNeeded}{" "}
                                {req.unitsNeeded === 1 ? "unit" : "units"}
                              </p>

                              {/* Server-calculated "From your family" match line */}
                              <div className="rounded-xl border border-border bg-canvas px-3 py-2 text-[13px] space-y-1">
                                <p className="font-semibold text-ink">
                                  From your family
                                </p>
                                {canDonateList.length > 0 ? (
                                  <p className="text-success font-medium">
                                    {canDonateList.length} can donate:{" "}
                                    {canDonateList
                                      .map((d) => `${d.name} (${d.bloodGroup})`)
                                      .join(", ")}
                                  </p>
                                ) : null}
                                {canDonateList.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {canDonateList.map((d) => (
                                      <span
                                        key={d.memberId}
                                        className="rounded-full bg-success-tint px-2 py-0.5 text-[11px] font-semibold text-success"
                                      >
                                        {d.name}: {d.matchType}
                                      </span>
                                    ))}
                                  </div>
                                ) : null}
                                {notAvailList.length > 0 ? (
                                  <p className="text-muted">
                                    {notAvailList
                                      .map((d) => `${d.name} (${d.bloodGroup})`)
                                      .join(", ")}{" "}
                                    · Not marked available
                                  </p>
                                ) : null}
                                {canDonateList.length === 0 &&
                                notAvailList.length === 0 ? (
                                  <p className="text-muted">
                                    No matching member in your family
                                  </p>
                                ) : null}
                              </div>

                              {volCount > 0 ? (
                                <p className="text-[13px] font-medium text-success">
                                  {volCount}{" "}
                                  {volCount === 1
                                    ? "consented volunteer"
                                    : "consented volunteers"}
                                </p>
                              ) : null}
                            </div>

                            <div className="space-y-2.5 border-t border-border pt-3">
                              {req.status !== "fulfilled" ? (
                                <>
                                  <Button
                                    size="sm"
                                    disabled={!hasAnyFamilyMatch && !alreadyVolunteered}
                                    variant={alreadyVolunteered ? "outline" : "primary"}
                                    className="w-full"
                                    onClick={() => {
                                      setDonateModalReq(req);
                                      setSelectedDonorId(selectableDonors[0]?.memberId ?? "");
                                      setDonateConsent(alreadyVolunteered);
                                      setDonateError("");
                                      setDonateFeedback("");
                                    }}
                                  >
                                    {alreadyVolunteered
                                      ? "✓ Consent recorded"
                                      : "I can donate"}
                                  </Button>
                                  {disabledReason ? (
                                    <p className="text-[12px] text-muted text-center">
                                      {disabledReason}
                                    </p>
                                  ) : null}
                                </>
                              ) : null}
                              <div className="flex items-center justify-between text-[14px] text-muted">
                                <span className="font-mono text-[13px]">
                                  {req.sosCode}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setView("status")}
                                  className="font-semibold text-primary hover:underline cursor-pointer"
                                >
                                  Status →
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {donateFeedback ? (
                      <div className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-[14px] font-medium text-success">
                        {donateFeedback}
                      </div>
                    ) : null}

                    {!expanded && filteredSos.length > PREVIEW_COUNT ? (
                      <div className="flex justify-center pt-1">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setSosShowAll(true);
                            setSosPage(1);
                          }}
                        >
                          View all ({filteredSos.length})
                        </Button>
                      </div>
                    ) : expanded && totalPages > 1 ? (
                      <TablePagination
                        summary={`Showing ${(safePage - 1) * PAGE_SIZE + 1}–${(safePage - 1) * PAGE_SIZE + pagedSos.length} of ${filteredSos.length} requests`}
                        currentPage={safePage}
                        totalPages={totalPages}
                        onPageChange={setSosPage}
                      />
                    ) : null}
                  </>
                );
              })()}
            </div>
          </>
        ) : view === "create" ? (
          <Card className="p-6 max-w-[680px]">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Blood group *"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  options={BLOOD_GROUP_OPTIONS.map((bg) => ({
                    label: bg,
                    value: bg,
                  }))}
                />
                <UnitStepper
                  label="Units needed *"
                  value={Number(units) || 1}
                  min={1}
                  max={10}
                  onChange={(n) => setUnits(String(n))}
                />
                <Select
                  label="City *"
                  value={city}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCity(nextCity);
                    const firstInCity = savedHospitals.find(
                      (h) => h.city.toLowerCase() === nextCity.toLowerCase()
                    );
                    if (firstInCity) {
                      setHospitalSelection(firstInCity.id);
                      setHospital(firstInCity.name);
                      setHospitalAddress(firstInCity.address);
                      setHospitalCoords({
                        latitude: firstInCity.latitude,
                        longitude: firstInCity.longitude,
                      });
                    } else {
                      setHospitalSelection("OTHER");
                      setHospital("");
                      setHospitalAddress("");
                      setHospitalCoords({});
                    }
                  }}
                  options={CITY_OPTIONS.map((c) => ({ label: c, value: c }))}
                />
                <Select
                  label="Hospital *"
                  value={hospitalSelection}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHospitalSelection(val);
                    if (val === "OTHER") {
                      setHospital("");
                      setHospitalAddress("");
                      setHospitalCoords({});
                    } else {
                      const found = cityHospitals.find((h) => h.id === val);
                      if (found) {
                        setHospital(found.name);
                        setHospitalAddress(found.address);
                        setHospitalCoords({
                          latitude: found.latitude,
                          longitude: found.longitude,
                        });
                      }
                    }
                  }}
                  options={[
                    ...cityHospitals.map((h) => ({
                      label: h.name,
                      value: h.id,
                    })),
                    { label: "Other (enter name & pin)", value: "OTHER" },
                  ]}
                />
                {hospitalSelection === "OTHER" ? (
                  <>
                    <Input
                      label="Hospital name *"
                      placeholder="Enter hospital name"
                      value={hospital}
                      onChange={(e) => setHospital(e.target.value)}
                      required
                    />
                    <Input
                      label="Hospital address"
                      placeholder="Street or landmark"
                      value={hospitalAddress}
                      onChange={(e) => setHospitalAddress(e.target.value)}
                    />
                  </>
                ) : null}
                <MobileInput
                  label="Contact number 1 *"
                  placeholder="Primary coordinator number"
                  value={contact1}
                  onChange={(e) => setContact1(e.target.value)}
                  required
                />
                <MobileInput
                  label="Contact number 2 (optional)"
                  placeholder="Alternate contact number"
                  value={contact2}
                  onChange={(e) => setContact2(e.target.value)}
                />
              </div>

              {hospitalSelection === "OTHER" ? (
                <div className="space-y-1.5">
                  <label className="text-[14px] font-semibold text-ink">
                    Pin hospital location (optional)
                  </label>
                  <LazyOsmLocationPicker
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
                      if (picked.city && CITY_OPTIONS.includes(picked.city)) {
                        setCity(picked.city);
                      }
                    }}
                  />
                </div>
              ) : null}

              {formError ? (
                <p className="text-[14px] font-medium text-danger" role="alert">
                  {formError}
                </p>
              ) : null}

              <div className="pt-2">
                <Button type="submit">Submit request</Button>
              </div>
            </form>
          </Card>
        ) : view === "matches" ? (
          <div className="space-y-6 w-full">
            <Card className="p-5 space-y-3">
              <div>
                <Eyebrow>Hospital location</Eyebrow>
                <p className="mt-1 text-[18px] font-bold text-ink">
                  {resolvedHospitalName || hospital}
                </p>
                <p className="text-[14px] text-muted">
                  {resolvedHospitalAddress}
                </p>
              </div>
              <LazyOsmMapView
                title={resolvedHospitalName || hospital}
                address={resolvedHospitalAddress}
                latitude={resolvedLat}
                longitude={resolvedLng}
                height={200}
              />
            </Card>

            {/* Honest separate counts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="p-6 space-y-1">
                <p className="text-[14px] font-medium text-muted">
                  Registered members with {bloodGroup} in {city}
                </p>
                <p className="text-[32px] font-bold text-ink leading-[1.2]">
                  {totalRegisteredWithGroup}
                </p>
                <p className="text-[14px] text-muted">
                  Directory count only — not automatically available donors.
                </p>
              </Card>

              <Card className="p-6 space-y-1 border-[#CEE4D9] bg-success-tint">
                <p className="text-[14px] font-medium text-success">
                  Consented & currently available donors
                </p>
                <p className="text-[32px] font-bold text-ink leading-[1.2]">
                  {consentedAvailableDonors.length}
                </p>
                <p className="text-[14px] text-ink/80">
                  Explicitly opted in and marked available today.
                </p>
              </Card>
            </div>

            <NoticeBanner
              title="Hospital confirmation required"
              description="Eligibility must be confirmed by the hospital. Registered members are never treated as available donors without explicit consent and availability."
            />

            {(() => {
              const availableFamilies = [...matchingFamilies]
                .filter((x) => x.availableDonorCount > 0)
                .sort(
                  (a, b) =>
                    b.availableDonorCount - a.availableDonorCount ||
                    b.groupCount - a.groupCount
                );
              const otherFamilies = [...matchingFamilies]
                .filter((x) => x.availableDonorCount === 0)
                .sort((a, b) => b.groupCount - a.groupCount);

              const renderSection = (
                title: string,
                subtitle: string,
                items: typeof matchingFamilies,
                expanded: boolean,
                setExpanded: (v: boolean) => void,
                accent: "success" | "muted"
              ) => {
                const visible = expanded ? items : items.slice(0, 6);
                return (
                  <section className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <h2 className="text-[20px] font-bold text-ink">
                          {title} ({items.length})
                        </h2>
                        <p className="text-[14px] text-muted">{subtitle}</p>
                      </div>
                      {expanded && items.length > 6 ? (
                        <button
                          type="button"
                          onClick={() => setExpanded(false)}
                          className="text-[14px] font-semibold text-primary hover:underline cursor-pointer"
                        >
                          Show 6 only
                        </button>
                      ) : null}
                    </div>

                    {items.length === 0 ? (
                      <Card className="p-6 text-[14px] text-muted">
                        No families in this category for {bloodGroup} in {city}.
                      </Card>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                          {visible.map(
                            ({ family, groupCount, availableDonorCount }) => (
                              <Card
                                key={family.id}
                                className={`p-5 flex flex-col justify-between gap-4 ${
                                  accent === "success"
                                    ? "border-[#CEE4D9] bg-success-tint/35"
                                    : ""
                                }`}
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <h3 className="text-[17px] font-semibold text-ink">
                                      {family.familyName}
                                    </h3>
                                    <Badge
                                      variant={
                                        availableDonorCount > 0
                                          ? "success"
                                          : "neutral"
                                      }
                                    >
                                      {availableDonorCount} available
                                    </Badge>
                                  </div>
                                  <p className="text-[14px] text-muted">
                                    {bloodGroup} members:{" "}
                                    <strong className="font-semibold text-ink">
                                      {groupCount}
                                    </strong>{" "}
                                    · Available donors:{" "}
                                    <strong className="font-semibold text-ink">
                                      {availableDonorCount}
                                    </strong>
                                  </p>
                                  <p className="text-[14px] text-muted">
                                    Head:{" "}
                                    <strong className="font-medium text-ink">
                                      {family.headName}
                                    </strong>{" "}
                                    · {family.designatedContact}
                                  </p>
                                </div>
                                <div>
                                  <a
                                    href={`tel:${family.designatedContact.replace(/\s+/g, "")}`}
                                  >
                                    <Button
                                      size="sm"
                                      variant={
                                        availableDonorCount > 0
                                          ? "primary"
                                          : "outline"
                                      }
                                      leftIcon={<Phone className="h-4 w-4" />}
                                    >
                                      Call family head
                                    </Button>
                                  </a>
                                </div>
                              </Card>
                            )
                          )}
                        </div>
                        {!expanded && items.length > 6 ? (
                          <div className="flex justify-center">
                            <Button
                              variant="outline"
                              onClick={() => setExpanded(true)}
                            >
                              View all ({items.length})
                            </Button>
                          </div>
                        ) : null}
                      </>
                    )}
                  </section>
                );
              };

              return (
                <div className="space-y-8 w-full">
                  {renderSection(
                    "Available donors",
                    `Families with at least 1 consented, available ${bloodGroup} donor (sorted by most available).`,
                    availableFamilies,
                    showAllAvail,
                    setShowAllAvail,
                    "success"
                  )}
                  {renderSection(
                    "Other matching families",
                    `Families with ${bloodGroup} members, currently no available donor marked today.`,
                    otherFamilies,
                    showAllOther,
                    setShowAllOther,
                    "muted"
                  )}
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => setView("status")}>
                Track request status
              </Button>
              <Button variant="outline" onClick={() => setView("create")}>
                Modify request
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5 max-w-[760px]">
            <NoticeBanner
              title={
                fulfilled ? "Request fulfilled" : "Donor coordination in progress"
              }
              description={
                fulfilled
                  ? "Thank you to the donors and coordinators who supported this request."
                  : "Eligibility must be confirmed by the hospital."
              }
            />

            <Card className="overflow-hidden">
              <div className="border-b border-border px-6 py-4">
                <h2 className="text-[16px] font-bold text-ink">
                  Request timeline
                </h2>
              </div>
              <div className="divide-y divide-border">
                <div className="flex items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <p className="text-[14px] font-semibold text-ink">
                      Request submitted
                    </p>
                    <p className="text-[14px] text-muted">
                      {hospital}, {city}
                    </p>
                  </div>
                  <Badge variant="success">Sent</Badge>
                </div>
                <div className="flex items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <p className="text-[14px] font-semibold text-ink">
                      Hospital confirmation
                    </p>
                    <p className="text-[14px] text-muted">
                      {fulfilled ? "Confirmed" : "Awaiting hospital confirmation"}
                    </p>
                  </div>
                  <Badge variant={fulfilled ? "success" : "saffron"}>
                    {fulfilled ? "Verified" : "Pending"}
                  </Badge>
                </div>
              </div>
            </Card>

            {!fulfilled ? (
              <Button onClick={() => setFulfilled(true)}>
                Mark as fulfilled
              </Button>
            ) : null}
          </div>
        )}

        {/* Confirmation & Consent modal for "I can donate" */}
        {donateModalReq ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="donate-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          >
            <Card className="w-full max-w-[460px] p-6 space-y-4">
              <div>
                <Eyebrow>Blood donation confirmation</Eyebrow>
                <h2
                  id="donate-modal-title"
                  className="mt-1 text-[22px] font-bold text-ink"
                >
                  Confirm you can donate ({donateModalReq.bloodGroup})
                </h2>
                <p className="mt-1 text-[14px] text-muted">
                  {donateModalReq.hospital}, {donateModalReq.city} ·{" "}
                  {donateModalReq.unitsNeeded}{" "}
                  {donateModalReq.unitsNeeded === 1 ? "unit" : "units"} needed.
                </p>
              </div>

              {/* Choose matching family member (includes compatible adults not yet marked available) */}
              {(() => {
                const fm = familyMatchesByGroup[donateModalReq.bloodGroup];
                const list = [
                  ...(fm?.canDonate ?? []),
                  ...(fm?.notAvailable ?? []).filter(
                    (d) => d.reason !== "Age outside 18–65"
                  ),
                ];
                if (list.length === 0) return null;
                return (
                  <div className="space-y-2">
                    <p className="text-[13px] font-semibold text-ink">
                      Choose compatible family member
                    </p>
                    <div className="space-y-1.5">
                      {list.map((d) => (
                        <label
                          key={d.memberId}
                          className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-[14px] cursor-pointer ${
                            selectedDonorId === d.memberId
                              ? "border-primary bg-tint/50"
                              : "border-border bg-surface"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="radio"
                              name="donorMember"
                              checked={selectedDonorId === d.memberId}
                              onChange={() => setSelectedDonorId(d.memberId)}
                              className="h-4 w-4 accent-primary shrink-0"
                            />
                            <span className="min-w-0">
                              <span className="font-medium text-ink block truncate">
                                {d.name} ({d.bloodGroup})
                              </span>
                              <span className="text-[12px] text-muted">
                                {d.matchType}
                                {!d.canDonate ? " · Not marked available" : " · Available"}
                              </span>
                            </span>
                          </span>
                          <Badge variant="success">{d.matchType}</Badge>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <label className="flex items-start gap-3 rounded-xl border border-border bg-canvas p-3.5 text-[14px] text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={donateConsent}
                  onChange={(e) => setDonateConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-primary"
                />
                <span>
                  I voluntarily consent to donate blood if eligible. My private
                  mobile number will never be shown publicly to other members.
                </span>
              </label>

              <p className="text-[13px] text-muted">
                Final eligibility and compatibility must be confirmed by the hospital
                or blood bank.
              </p>

              {donateError ? (
                <p className="text-[14px] font-medium text-primary" role="alert">
                  {donateError}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <Button
                  variant="outline"
                  disabled={donateSubmitting}
                  onClick={() => {
                    setDonateModalReq(null);
                    setDonateConsent(false);
                    setDonateError("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  isLoading={donateSubmitting}
                  onClick={submitDonateResponse}
                >
                  Confirm & consent
                </Button>
              </div>
            </Card>
          </div>
        ) : null}
      </div>
    </MemberShell>
  );
}
