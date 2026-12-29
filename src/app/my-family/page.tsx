"use client";

import * as React from "react";
import {
  CheckCircle2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import {
  Eyebrow,
  Card,
  Badge,
  Button,
  Input,
  MobileInput,
  Select,
  NoticeBanner,
  LoadingState,
} from "@/components";
import { MemberShell } from "@/components/layout/MemberShell";
import { BLOOD_GROUP_OPTIONS } from "@/data/dummy";

interface ServerFamilySummary {
  id: string;
  familyCode: string;
  familyName: string;
  headName: string;
  gotra: string;
  city: string;
  memberCount: number;
}

interface ServerFamilyMember {
  id: string;
  memberCode: string;
  familyId: string;
  familyName: string;
  fullName: string;
  relationship: "Head" | "Spouse" | "Daughter" | "Son" | "Adult family member";
  gotra: string;
  dob: string;
  bloodGroup: string;
  gender?: "male" | "female" | "other";
  publicContact?: string;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

function calcAge(dobIso: string): string {
  if (!dobIso) return "—";
  const b = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(b.getTime())) return "—";
  const today = new Date();
  if (b > today) return "—";
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age -= 1;
  return `${age} yrs`;
}

const EMPTY_FORM = {
  fullName: "",
  relationship: "Son" as ServerFamilyMember["relationship"],
  dob: "",
  gender: "male" as "male" | "female" | "other",
  bloodGroup: "O+",
  mobile: "",
};

export default function MyFamilyPage() {
  const todayIso = getTodayIso();

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [family, setFamily] = React.useState<ServerFamilySummary | null>(null);
  const [members, setMembers] = React.useState<ServerFamilyMember[]>([]);

  const [view, setView] = React.useState<"list" | "form" | "saved">("list");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = React.useState<string | null>(
    null
  );
  const [lastSavedName, setLastSavedName] = React.useState("");
  const [undoMember, setUndoMember] = React.useState<ServerFamilyMember | null>(null);
  const undoTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const isChild =
    form.relationship === "Son" || form.relationship === "Daughter";

  const fetchMyFamily = React.useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/data/my-family", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        family?: ServerFamilySummary | null;
        members?: ServerFamilyMember[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setLoadError(data.error || "Unable to load your family record.");
        setFamily(null);
        setMembers([]);
        return;
      }
      setFamily(data.family ?? null);
      setMembers(Array.isArray(data.members) ? data.members : []);
    } catch {
      setLoadError("Unable to load your family record right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchMyFamily();
  }, [fetchMyFamily]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setView("form");
  };

  const openEditForm = (m: ServerFamilyMember) => {
    setEditingId(m.id);
    setForm({
      fullName: m.fullName,
      relationship: m.relationship,
      dob: m.dob || "",
      gender: m.gender || "male",
      bloodGroup: m.bloodGroup || "O+",
      mobile: m.publicContact || "",
    });
    setFormError("");
    setView("form");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setFormError("Full name is required.");
      return;
    }
    if (form.dob && form.dob > todayIso) {
      setFormError("Date of birth cannot be in the future.");
      return;
    }
    if (!isChild && !form.mobile.trim()) {
      setFormError("Mobile number is required (optional for children).");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const res = await fetch("/api/data/my-family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId ?? undefined,
          familyId: family?.id,
          fullName: form.fullName.trim(),
          relationship: form.relationship,
          dob: form.dob,
          gender: form.gender,
          bloodGroup: form.bloodGroup,
          mobile: form.mobile.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        family?: ServerFamilySummary;
        members?: ServerFamilyMember[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setFormError(data.error || "Unable to save family member.");
        return;
      }
      if (data.family) setFamily(data.family);
      if (Array.isArray(data.members)) setMembers(data.members);
      setLastSavedName(form.fullName.trim());
      setView("saved");
    } catch {
      setFormError("Unable to reach server. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id: string) => {
    setFormError("");
    const removedSnapshot = members.find((m) => m.id === id) ?? null;
    try {
      const res = await fetch(
        `/api/data/my-family?memberId=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        family?: ServerFamilySummary;
        members?: ServerFamilyMember[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setLoadError(data.error || "Unable to remove family member.");
        setConfirmRemoveId(null);
        return;
      }
      if (data.family) setFamily(data.family);
      if (Array.isArray(data.members)) setMembers(data.members);
      setConfirmRemoveId(null);
      if (removedSnapshot) {
        setUndoMember(removedSnapshot);
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
        undoTimerRef.current = setTimeout(() => setUndoMember(null), 6000);
      }
    } catch {
      setLoadError("Unable to reach server.");
      setConfirmRemoveId(null);
    }
  };

  const handleUndoRemove = async () => {
    if (!undoMember) return;
    const target = undoMember;
    setUndoMember(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    try {
      const res = await fetch("/api/data/my-family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: target.fullName,
          relationship: target.relationship,
          dob: target.dob,
          bloodGroup: target.bloodGroup,
          publicContact: target.publicContact,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        family?: ServerFamilySummary;
        members?: ServerFamilyMember[];
      };
      if (res.ok && data.ok) {
        if (data.family) setFamily(data.family);
        if (Array.isArray(data.members)) setMembers(data.members);
      }
    } catch {
      setLoadError("Could not restore member.");
    }
  };

  return (
    <MemberShell>
      <div className="space-y-6 max-w-[820px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Eyebrow>Profile / My Family</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] leading-[1.2] text-ink">
              {family?.familyName || "My Family"}
            </h1>
            <p className="mt-1 text-[14px] text-muted flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-ink">
                  {members.length}
                </strong>{" "}
                family {members.length === 1 ? "member" : "members"}
                {family ? ` · ${family.familyCode} · ${family.gotra} gotra` : ""}
              </span>
            </p>
          </div>

          {view === "list" && !loading && !loadError ? (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openAddForm}
            >
              Add member
            </Button>
          ) : null}
        </div>

        <NoticeBanner
          title="Your family record"
          description="Only members of your own family are shown here. Changes are saved to the server and other families cannot be edited."
          icon={<Lock className="h-3.5 w-3.5" />}
        />

        {loadError ? (
          <Card className="p-6 text-[14px] font-medium text-danger" role="alert">
            {loadError}
          </Card>
        ) : null}

        {loading ? (
          <LoadingState label="Loading your family..." rows={3} />
        ) : view === "saved" ? (
          <Card className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-success-tint text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-[22px] font-bold text-ink">
              {lastSavedName} saved
            </h2>
            <p className="text-[14px] text-muted">
              Family member count is now{" "}
              <strong className="font-semibold text-ink">
                {members.length}
              </strong>
              . Would you like to add another family member?
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button onClick={openAddForm}>Add another</Button>
              <Button variant="secondary" onClick={() => setView("list")}>
                Back to My Family
              </Button>
            </div>
          </Card>
        ) : view === "form" ? (
          <Card className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-ink">
                {editingId ? "Edit family member" : "Add family member"}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setView("list")}>
                Cancel
              </Button>
            </div>

            {formError ? (
              <p className="text-[14px] font-medium text-danger" role="alert">
                {formError}
              </p>
            ) : null}

            <form className="space-y-4" onSubmit={handleSave}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full name *"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, fullName: e.target.value }))
                  }
                  required
                />
                <Select
                  label="Relationship *"
                  value={form.relationship}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      relationship: e.target
                        .value as ServerFamilyMember["relationship"],
                    }))
                  }
                  options={[
                    { label: "Head", value: "Head" },
                    { label: "Spouse", value: "Spouse" },
                    { label: "Son", value: "Son" },
                    { label: "Daughter", value: "Daughter" },
                    { label: "Adult family member", value: "Adult family member" },
                  ]}
                />
                <Input
                  label="Date of birth"
                  type="date"
                  max={todayIso}
                  value={form.dob}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, dob: e.target.value }))
                  }
                />
                <Input
                  label="Age (auto-calculated)"
                  value={calcAge(form.dob)}
                  readOnly
                  disabled
                />
                <Select
                  label="Gender"
                  value={form.gender}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      gender: e.target.value as "male" | "female" | "other",
                    }))
                  }
                  options={[
                    { label: "Female", value: "female" },
                    { label: "Male", value: "male" },
                    { label: "Other", value: "other" },
                  ]}
                />
                <Select
                  label="Blood group"
                  value={form.bloodGroup}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, bloodGroup: e.target.value }))
                  }
                  options={BLOOD_GROUP_OPTIONS.map((bg) => ({
                    label: bg,
                    value: bg,
                  }))}
                />
                <div className="sm:col-span-2">
                  <MobileInput
                    label={
                      isChild
                        ? "Mobile number (optional for children)"
                        : "Mobile number *"
                    }
                    value={form.mobile}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, mobile: e.target.value }))
                    }
                    required={!isChild}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button type="submit" isLoading={saving}>
                  {editingId ? "Save changes" : "Save family member"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setView("list")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        ) : (
          <Card className="divide-y divide-border overflow-hidden">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-6 py-4"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[16px] font-semibold text-ink">
                      {m.fullName}
                    </p>
                    <Badge
                      variant={m.relationship === "Head" ? "primary" : "neutral"}
                    >
                      {m.relationship}
                    </Badge>
                    {m.bloodGroup ? (
                      <Badge variant="primary">{m.bloodGroup}</Badge>
                    ) : null}
                  </div>
                  <p className="text-[14px] text-muted">
                    {m.memberCode}
                    {m.dob ? ` · ${calcAge(m.dob)}` : ""}
                    {m.publicContact ? ` · ${m.publicContact}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => openEditForm(m)}
                  >
                    Edit
                  </Button>
                  {m.relationship !== "Head" ? (
                    confirmRemoveId === m.id ? (
                      <>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => void handleRemove(m.id)}
                        >
                          Confirm
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmRemoveId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => setConfirmRemoveId(m.id)}
                      >
                        Remove
                      </Button>
                    )
                  ) : null}
                </div>
              </div>
            ))}
          </Card>
        )}

        {undoMember ? (
          <div
            role="status"
            aria-live="polite"
            className="micro-toast-in fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:min-w-[300px] z-50 flex items-center justify-between gap-4 rounded-xl border border-primary/25 bg-dark-maroon px-4 py-3 text-[14px] text-white shadow-sm"
          >
            <span className="truncate">Removed {undoMember.fullName}</span>
            <button
              type="button"
              onClick={() => void handleUndoRemove()}
              className="shrink-0 font-semibold text-saffron hover:underline cursor-pointer"
            >
              Undo
            </button>
          </div>
        ) : null}
      </div>
    </MemberShell>
  );
}
