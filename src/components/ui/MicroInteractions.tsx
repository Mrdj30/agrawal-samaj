"use client";

import * as React from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Loader2,
  Minus,
  Plus,
  Send,
  X,
} from "lucide-react";

/** 1. Skeleton loading block (respects reduced motion via globals.css) */
export function SkeletonBlock({
  className = "h-4 w-full rounded-md",
}: {
  className?: string;
}) {
  return <div aria-hidden="true" className={`skeleton-shimmer ${className}`} />;
}

/** 2. Toast message + hook (200ms slide/fade in, auto-dismiss) */
export interface ToastState {
  message: string;
  tone?: "success" | "info" | "error";
}

export function useToast(timeoutMs = 2800) {
  const [toast, setToast] = React.useState<ToastState | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = React.useCallback(
    (message: string, tone: ToastState["tone"] = "success") => {
      setToast({ message, tone });
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setToast(null), timeoutMs);
    },
    [timeoutMs]
  );

  const clearToast = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { toast, showToast, clearToast };
}

export function Toast({
  toast,
  onClose,
}: {
  toast: ToastState | null;
  onClose: () => void;
}) {
  if (!toast) return null;
  const toneClass =
    toast.tone === "error"
      ? "border-danger/30 bg-danger-tint text-danger"
      : toast.tone === "info"
      ? "border-primary/25 bg-tint text-primary"
      : "border-success/30 bg-success-tint text-success";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`micro-toast-in fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:min-w-[280px] z-50 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[14px] font-medium shadow-sm ${toneClass}`}
    >
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss message"
        className="shrink-0 rounded-md p-1 hover:bg-black/5 cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** 3. Upload progress bar (smooth 200ms width transition) */
export function UploadProgressBar({
  progress,
  label = "Uploading file…",
}: {
  progress: number;
  label?: string;
}) {
  const pct = Math.min(100, Math.max(0, Math.round(progress)));
  return (
    <div className="space-y-1.5" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-ink">{label}</span>
        <span className="font-mono text-muted">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-tint">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** 4. Confirm dialog with subtle 180ms scale/fade pop */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="micro-dialog-pop w-full max-w-[420px] rounded-2xl border border-border bg-surface p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-[20px] font-bold text-ink">{title}</h2>
          <p className="text-[14px] text-muted">{description}</p>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="min-h-[44px] rounded-[10px] border border-border bg-surface px-4 text-[14px] font-semibold text-ink hover:bg-canvas transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold text-white transition-colors active:scale-[0.98] disabled:opacity-70 cursor-pointer ${
              destructive
                ? "bg-danger hover:opacity-90"
                : "bg-primary hover:bg-dark-maroon"
            }`}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** 5. Sliding tabs with smooth 200ms indicator */
export function SlidingTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  const activeIdx = Math.max(
    0,
    tabs.findIndex((t) => t.value === value)
  );
  const widthPct = 100 / Math.max(1, tabs.length);

  return (
    <div
      role="tablist"
      className="relative inline-flex w-full sm:w-auto rounded-full border border-border bg-canvas p-1"
    >
      <div
        aria-hidden="true"
        className="absolute top-1 bottom-1 rounded-full bg-surface border border-border transition-transform duration-200 ease-out"
        style={{
          width: `calc(${widthPct}% - 4px)`,
          transform: `translateX(calc(${activeIdx * 100}% + ${activeIdx * 4}px))`,
        }}
      />
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={`relative z-10 flex-1 min-h-[40px] whitespace-nowrap rounded-full px-4 text-[14px] font-semibold transition-colors duration-150 cursor-pointer ${
              active ? "text-primary" : "text-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

/** 6. Accordion item (smooth 200ms expand/collapse + rotating chevron) */
export function AccordionItem({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <div className="rounded-2xl border border-border bg-surface overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full min-h-[52px] items-center justify-between gap-3 px-5 py-3 text-start text-[15px] font-semibold text-ink hover:bg-canvas transition-colors cursor-pointer"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ease-out ${
            open ? "rotate-180 text-primary" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border px-5 py-4 text-[14px] text-muted">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 7. Blood-unit stepper (- / count / + with 44px touch targets) */
export function UnitStepper({
  label = "Units needed",
  value,
  min = 1,
  max = 10,
  onChange,
}: {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
}) {
  const safeVal = Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

  return (
    <div className="space-y-1.5">
      <span className="block text-[14px] font-semibold text-ink">{label}</span>
      <div className="inline-flex h-12 items-center rounded-[10px] border border-border bg-surface p-1 gap-2">
        <button
          type="button"
          aria-label="Decrease units"
          disabled={safeVal <= min}
          onClick={() => onChange(Math.max(min, safeVal - 1))}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-canvas text-ink transition-transform duration-150 hover:bg-tint active:scale-95 disabled:opacity-40 cursor-pointer"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <span
          aria-live="polite"
          className="min-w-[36px] text-center text-[16px] font-bold text-ink tabular-nums"
        >
          {safeVal}
        </span>
        <button
          type="button"
          aria-label="Increase units"
          disabled={safeVal >= max}
          onClick={() => onChange(Math.min(max, safeVal + 1))}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-canvas text-ink transition-transform duration-150 hover:bg-tint active:scale-95 disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** 8. Floating input label (180ms smooth float on focus or value) */
export function FloatingInput({
  id,
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: React.HTMLInputTypeAttribute;
  required?: boolean;
}) {
  const [focused, setFocused] = React.useState(false);
  const floated = focused || value.length > 0;

  return (
    <div className="relative">
      <input
        id={id}
        type={type}
        value={value}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
        placeholder=" "
        className="peer h-12 w-full rounded-[10px] border border-border bg-surface px-3.5 pt-4 pb-1 text-[15px] text-ink transition-colors duration-150 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-3.5 transition-all duration-180 ease-out origin-left ${
          floated
            ? "top-1.5 text-[11px] font-semibold text-primary"
            : "top-3.5 text-[14px] font-normal text-muted"
        }`}
      >
        {label}
        {required ? " *" : ""}
      </label>
    </div>
  );
}

/** 9. Copy button (swaps to Check + "Copied" for 1.8s) */
export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors duration-150 active:scale-[0.97] cursor-pointer ${
        copied
          ? "border-success/30 bg-success-tint text-success"
          : "border-border bg-surface text-ink hover:bg-tint"
      }`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

/** 10. Donor availability toggle (200ms smooth thumb slide) */
export function AvailabilityToggle({
  checked,
  onChange,
  label = "Available now to donate",
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-[44px] items-center gap-3 text-[14px] font-medium text-ink disabled:opacity-50 cursor-pointer"
    >
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors duration-200 ease-out ${
          checked ? "bg-success" : "bg-border"
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-200 ease-out ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}

/** 11. Animated notification badge count (gentle pop when count updates) */
export function AnimatedBadgeCount({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      key={count}
      className="micro-badge-pop inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white leading-none"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** 12. Send button with idle / sending / sent states */
export function SendButton({
  state,
  idleLabel = "Send",
  sendingLabel = "Sending…",
  sentLabel = "Sent",
  onClick,
  type = "button",
  className = "",
}: {
  state: "idle" | "sending" | "sent";
  idleLabel?: string;
  sendingLabel?: string;
  sentLabel?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={state === "sending"}
      onClick={onClick}
      className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold text-white transition-all duration-180 active:scale-[0.98] disabled:opacity-75 cursor-pointer ${
        state === "sent"
          ? "bg-success"
          : "bg-primary hover:bg-dark-maroon"
      } ${className}`}
    >
      {state === "sending" ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : state === "sent" ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Send className="h-4 w-4" aria-hidden="true" />
      )}
      <span>
        {state === "sending"
          ? sendingLabel
          : state === "sent"
          ? sentLabel
          : idleLabel}
      </span>
    </button>
  );
}

/** 13. Animated success tick (260ms SVG stroke draw, respects reduced motion) */
export function SuccessTick({ size = 40 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-tint text-primary"
      style={{ width: size, height: size }}
      aria-label="Success"
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path className="micro-tick-draw" d="M5 13l4 4L19 7" />
      </svg>
    </span>
  );
}

/** 14. Drag-and-drop file upload with progress bar */
export function DropzoneUpload({
  accept,
  label = "Drag and drop a file here, or click to browse",
  hint,
  progress,
  onFile,
}: {
  accept?: string;
  label?: string;
  hint?: string;
  progress?: number | null;
  onFile: (file: File) => void;
}) {
  const [dragging, setDragging] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex min-h-[120px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors duration-180 cursor-pointer ${
          dragging
            ? "border-primary bg-tint"
            : "border-border bg-canvas hover:border-primary/50 hover:bg-tint/40"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <p className="text-[14px] font-semibold text-ink">{label}</p>
        {hint ? <p className="mt-1 text-[13px] text-muted">{hint}</p> : null}
      </div>
      {typeof progress === "number" ? (
        <UploadProgressBar progress={progress} label={progress >= 100 ? "Upload complete" : "Uploading…"} />
      ) : null}
    </div>
  );
}

/** 15. Hold-to-confirm button for high-impact actions like Bulk WhatsApp send */
export function HoldToConfirmButton({
  label,
  holdMs = 900,
  disabled = false,
  onConfirm,
}: {
  label: string;
  holdMs?: number;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [holding, setHolding] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const startHold = () => {
    if (disabled) return;
    setHolding(true);
    timerRef.current = setTimeout(() => {
      setHolding(false);
      onConfirm();
    }, holdMs);
  };

  const cancelHold = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setHolding(false);
  };

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={startHold}
      onMouseUp={cancelHold}
      onMouseLeave={cancelHold}
      onTouchStart={startHold}
      onTouchEnd={cancelHold}
      onTouchCancel={cancelHold}
      className="relative inline-flex min-h-[48px] select-none items-center justify-center overflow-hidden rounded-[10px] bg-primary px-5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-dark-maroon"
        style={{
          width: holding ? "100%" : "0%",
          transition: holding ? `width ${holdMs}ms linear` : "width 150ms ease-out",
        }}
      />
      <span className="relative z-10">
        {holding ? "Keep holding to confirm…" : `${label} (hold to send)`}
      </span>
    </button>
  );
}

/** 16. Smooth 280ms count-up for admin KPI totals (respects reduced motion) */
export function CountUpNumber({
  value,
  durationMs = 280,
}: {
  value: number;
  durationMs?: number;
}) {
  const [display, setDisplay] = React.useState(value);

  React.useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !Number.isFinite(value)) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const from = Math.max(0, Math.round(value * 0.55));
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return <span className="tabular-nums">{display}</span>;
}
