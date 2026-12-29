"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Download, Upload } from "lucide-react";
import { Eyebrow, Card, Button, Badge } from "@/components";
import { AdminShell } from "@/components/layout/AdminShell";

const VALIDATION_ISSUES = [
  { row: "Row 9", issue: "Missing gotra", severity: "Review" },
  { row: "Row 18", issue: "Duplicate mobile number", severity: "Review" },
];

export default function ExcelImportPage() {
  const [fileName, setFileName] = React.useState("members_december.xlsx");
  const [imported, setImported] = React.useState(false);

  const handleDownloadTemplate = () => {
    const csv =
      "full_name,email,family_name,gotra,relationship,mobile,blood_group,dob\nRajesh Agrawal,admin@example.com,Agrawal family,Garg,Head,0000001001,O+,1966-05-12\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "akola_samaj_members_template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell>
      <div className="space-y-6 max-w-[760px]">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Members / Excel import</Eyebrow>
            <h1 className="mt-1 text-[32px] font-bold tracking-[-0.01em] text-ink">
              Import members from Excel
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              Upload a structured spreadsheet and review validation before
              adding records.
            </p>
          </div>
          <Link
            href="/admin/members"
            className="text-[14px] font-semibold text-primary hover:underline"
          >
            ← Back
          </Link>
        </div>

        <Card className="p-6 sm:p-7 space-y-5">
          {/* Upload dropzone */}
          <label className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-tint-border bg-tint/70 px-6 py-10 text-center cursor-pointer hover:bg-tint transition-colors">
            <Upload className="h-6 w-6 text-primary mb-3" aria-hidden="true" />
            <span className="text-[15px] font-semibold text-ink">
              {fileName}
            </span>
            <span className="mt-1 text-[14px] text-muted">
              .xlsx · 24 rows · 2 require review
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setFileName(file.name);
                  setImported(false);
                }
              }}
            />
          </label>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-primary hover:underline cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Excel template
          </button>

          {/* Validation summary */}
          <div className="rounded-xl border border-[#CEE4D9] bg-success-tint px-5 py-4 space-y-1">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-success">
              <Check className="h-4 w-4" aria-hidden="true" />
              Validation complete
            </div>
            <p className="text-[14px] text-ink/85">
              22 valid rows · Row 9: missing gotra · Row 18: duplicate mobile
              number.
            </p>
          </div>

          <div className="divide-y divide-border border border-border rounded-xl overflow-hidden">
            {VALIDATION_ISSUES.map((item) => (
              <div
                key={item.row}
                className="flex items-center justify-between gap-4 px-4 py-3 bg-surface text-[14px]"
              >
                <div>
                  <span className="font-semibold text-ink">{item.row}:</span>{" "}
                  <span className="text-muted">{item.issue}</span>
                </div>
                <Badge variant="saffron">{item.severity}</Badge>
              </div>
            ))}
          </div>

          {imported ? (
            <div className="rounded-xl border border-[#CEE4D9] bg-success-tint px-4 py-3 text-[14px] font-semibold text-success">
              22 valid member rows imported successfully (2 rows skipped for
              review).
            </div>
          ) : (
            <div>
              <Button onClick={() => setImported(true)}>
                Import 22 valid rows
              </Button>
            </div>
          )}
        </Card>
      </div>
    </AdminShell>
  );
}
