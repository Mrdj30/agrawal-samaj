import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "success"
  | "saffron"
  | "primary"
  | "danger"
  | "neutral"
  | "dark";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  uppercase?: boolean;
  dot?: boolean;
}

const badgeVariantClasses: Record<BadgeVariant, string> = {
  success: "bg-success-tint text-success border border-success-border",
  saffron: "bg-saffron-tint text-warning-text border border-warning-border",
  primary: "bg-tint text-primary border border-tint-border",
  danger: "bg-danger-tint text-danger border border-danger-border",
  neutral: "bg-neutral-tint text-muted border border-border",
  dark: "bg-white/15 text-white border border-white/25",
};

const dotClasses: Record<BadgeVariant, string> = {
  success: "bg-success",
  saffron: "bg-saffron",
  primary: "bg-primary",
  danger: "bg-danger",
  neutral: "bg-muted",
  dark: "bg-white",
};

export function Badge({
  className,
  variant = "primary",
  uppercase = false,
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-semibold leading-none whitespace-nowrap tracking-normal",
        uppercase && "uppercase text-[14px] px-3 py-1.5",
        badgeVariantClasses[variant],
        className
      )}
      {...props}
    >
      {dot ? (
        <span
          className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClasses[variant])}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}
