"use client";

import * as React from "react";
import { Delete } from "lucide-react";

interface PinKeypadProps {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (pin: string) => void;
  disabled?: boolean;
  length?: number;
  errorShake?: boolean | number;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinKeypad({
  value,
  onChange,
  onComplete,
  disabled = false,
  length = 4,
  errorShake,
}: PinKeypadProps) {
  const shakeKey = typeof errorShake === "number" ? errorShake : errorShake ? 1 : 0;
  const pushDigit = React.useCallback(
    (digit: string) => {
      if (disabled || value.length >= length) return;
      const next = `${value}${digit}`;
      onChange(next);
      if (next.length === length) {
        onComplete?.(next);
      }
    },
    [disabled, value, length, onChange, onComplete]
  );

  const backspace = React.useCallback(() => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  }, [disabled, value, onChange]);

  // Allow physical keyboard & numpad input (digits, Backspace/Delete, Enter)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      let digit: string | null = null;
      if (/^[0-9]$/.test(e.key)) {
        digit = e.key;
      } else if (/^Numpad[0-9]$/.test(e.code)) {
        digit = e.code.slice(-1);
      }

      if (digit !== null) {
        e.preventDefault();
        pushDigit(digit);
      } else if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        backspace();
      } else if (e.key === "Enter" && value.length === length) {
        e.preventDefault();
        onComplete?.(value);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, pushDigit, backspace, value, length, onComplete]);

  return (
    <div className="flex flex-col pin-stack">
      {/* 4-dot PIN indicator (shakes 260ms on wrong PIN) */}
      <div
        key={shakeKey}
        className={`flex items-center justify-center gap-4 ${shakeKey ? "micro-pin-shake" : ""}`}
        aria-label={`PIN entered: ${value.length} of ${length} digits`}
      >
        {Array.from({ length }).map((_, idx) => {
          const filled = idx < value.length;
          return (
            <span
              key={idx}
              className={`h-3.5 w-3.5 rounded-full border-2 transition-colors ${
                filled
                  ? "border-primary bg-primary"
                  : "border-control-border bg-surface"
              }`}
            />
          );
        })}
      </div>

      {/* Numeric keypad (56px high, 10px gaps; shrinks to >=44px on short screens) */}
      <div className="grid grid-cols-3 gap-[10px] max-w-[276px] mx-auto w-full">
        {KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled}
            onClick={() => pushDigit(digit)}
            className="pin-key flex w-full items-center justify-center rounded-2xl border border-border bg-surface text-[20px] font-semibold text-ink transition-colors hover:bg-tint hover:border-primary/30 active:bg-tint disabled:opacity-50 cursor-pointer"
          >
            {digit}
          </button>
        ))}

        {/* Clear button */}
        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={() => onChange("")}
          className="pin-key flex w-full items-center justify-center rounded-2xl text-[14px] font-semibold text-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40 cursor-pointer"
        >
          Clear
        </button>

        {/* Zero */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => pushDigit("0")}
          className="pin-key flex w-full items-center justify-center rounded-2xl border border-border bg-surface text-[20px] font-semibold text-ink transition-colors hover:bg-tint hover:border-primary/30 active:bg-tint disabled:opacity-50 cursor-pointer"
        >
          0
        </button>

        {/* Backspace */}
        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={backspace}
          aria-label="Delete last digit"
          className="pin-key flex w-full items-center justify-center rounded-2xl text-ink transition-colors hover:bg-tint disabled:opacity-40 cursor-pointer"
        >
          <Delete className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
