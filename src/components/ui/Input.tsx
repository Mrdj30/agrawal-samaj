import * as React from "react";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Label + Helper Wrapper ---------- */
interface FieldWrapperProps {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function FieldWrapper({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: FieldWrapperProps) {
  return (
    <div className={cn("flex flex-col gap-1.5 w-full", className)}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="text-[14px] font-semibold text-ink leading-[1.4]"
        >
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-[14px] font-medium text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[14px] text-muted leading-[1.5]">{hint}</p>
      ) : null}
    </div>
  );
}

/* ---------- Text Input ---------- */
export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, id, ...props }, ref) => {
    const inputId = id || React.useId();
    return (
      <FieldWrapper label={label} htmlFor={inputId} hint={hint} error={error}>
        <input
          ref={ref}
          id={inputId}
          suppressHydrationWarning
          className={cn(
            "h-12 w-full rounded-[10px] border border-border bg-surface px-4 text-[16px] sm:text-[14px] text-ink placeholder:text-muted/70 transition-colors",
            "hover:border-border-hover focus:border-focus focus:outline-none focus:ring-2 focus:ring-primary/20",
            "disabled:bg-disabled/60 disabled:text-muted disabled:cursor-not-allowed",
            error && "border-danger focus:border-danger focus:ring-danger/20",
            className
          )}
          {...props}
        />
      </FieldWrapper>
    );
  }
);
Input.displayName = "Input";

/* ---------- Mobile Number Input (+91 | prefix) ---------- */
export interface MobileInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  hint?: string;
  error?: string;
  countryCode?: string;
}

export const MobileInput = React.forwardRef<HTMLInputElement, MobileInputProps>(
  (
    {
      className,
      label = "Mobile number",
      hint,
      error,
      countryCode = "+91",
      id,
      placeholder = "Enter mobile number",
      ...props
    },
    ref
  ) => {
    const inputId = id || React.useId();
    return (
      <FieldWrapper label={label} htmlFor={inputId} hint={hint} error={error}>
        <div
          className={cn(
            "flex h-12 w-full items-center rounded-[10px] border border-border bg-surface transition-colors overflow-hidden",
            "hover:border-border-hover focus-within:border-focus focus-within:ring-2 focus-within:ring-primary/20",
            error && "border-danger focus-within:border-danger focus-within:ring-danger/20",
            className
          )}
        >
          <span className="flex h-full items-center px-3.5 text-[14px] font-medium text-ink select-none border-r border-border bg-canvas/60">
            {countryCode}
          </span>
          <input
            ref={ref}
            id={inputId}
            type="tel"
            inputMode="numeric"
            placeholder={placeholder}
            className="h-full w-full min-w-0 bg-transparent px-4 text-[16px] sm:text-[14px] text-ink placeholder:text-muted/70 focus:outline-none disabled:cursor-not-allowed"
            {...props}
          />
        </div>
      </FieldWrapper>
    );
  }
);
MobileInput.displayName = "MobileInput";

/* ---------- Search Input ---------- */
export interface SearchInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, placeholder = "Search...", ...props }, ref) => {
    return (
      <div className={cn("relative w-full", className)}>
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          ref={ref}
          type="search"
          placeholder={placeholder}
          className={cn(
            "h-12 w-full rounded-[10px] border border-border bg-surface pl-11 pr-4 text-[16px] sm:text-[14px] text-ink placeholder:text-muted/70 transition-colors",
            "hover:border-[#D4C7C4] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          )}
          {...props}
        />
      </div>
    );
  }
);
SearchInput.displayName = "SearchInput";

/* ---------- Select ---------- */
export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    { className, label, hint, error, options, placeholder, id, ...props },
    ref
  ) => {
    const selectId = id || React.useId();
    return (
      <FieldWrapper label={label} htmlFor={selectId} hint={hint} error={error}>
        <div className="relative w-full">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              "h-12 w-full appearance-none rounded-[10px] border border-border bg-surface pl-4 pr-10 text-[16px] sm:text-[14px] text-ink transition-colors cursor-pointer",
              "hover:border-border-hover focus:border-focus focus:outline-none focus:ring-2 focus:ring-primary/20",
              error && "border-danger",
              className
            )}
            {...props}
          >
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
        </div>
      </FieldWrapper>
    );
  }
);
Select.displayName = "Select";

/* ---------- Textarea ---------- */
export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, hint, error, id, rows = 4, ...props }, ref) => {
    const textareaId = id || React.useId();
    return (
      <FieldWrapper label={label} htmlFor={textareaId} hint={hint} error={error}>
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          className={cn(
            "w-full rounded-[10px] border border-border bg-surface p-4 text-[16px] sm:text-[14px] text-ink placeholder:text-muted/70 transition-colors resize-y",
            "hover:border-border-hover focus:border-focus focus:outline-none focus:ring-2 focus:ring-primary/20",
            error && "border-danger",
            className
          )}
          {...props}
        />
      </FieldWrapper>
    );
  }
);
Textarea.displayName = "Textarea";

/* ---------- 6-Digit OTP Input ---------- */
interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  label?: string;
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  label = "Verification code",
}: OtpInputProps) {
  const inputsRef = React.useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? "");

  const handleChange = (index: number, nextChar: string) => {
    const sanitized = nextChar.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = sanitized;
    onChange(next.join(""));
    if (sanitized && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {label ? (
        <span className="text-[14px] font-semibold text-ink">{label}</span>
      ) : null}
      <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5 w-full">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputsRef.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            aria-label={`Digit ${index + 1} of ${length}`}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            placeholder="•"
            className="h-12 w-full min-w-0 rounded-[10px] border border-border bg-surface text-center text-[18px] font-semibold text-ink placeholder:text-muted/50 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- Toggle Switch ---------- */
interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  id?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  id,
}: ToggleSwitchProps) {
  const switchId = id || React.useId();
  return (
    <div className="flex items-center justify-between gap-4">
      {(label || description) && (
        <label htmlFor={switchId} className="cursor-pointer">
          {label ? (
            <span className="block text-[14px] font-semibold text-ink">
              {label}
            </span>
          ) : null}
          {description ? (
            <span className="block text-[14px] text-muted">{description}</span>
          ) : null}
        </label>
      )}
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          checked ? "bg-success" : "bg-control-border"
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform",
            checked ? "translate-x-5" : "translate-x-0"
          )}
        />
      </button>
    </div>
  );
}
