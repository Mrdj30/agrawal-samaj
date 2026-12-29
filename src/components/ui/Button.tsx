import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "surface";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white hover:bg-dark-maroon active:bg-dark-maroon disabled:bg-disabled disabled:text-muted shadow-xs",
  secondary:
    "bg-tint text-primary hover:bg-tint-hover active:bg-tint-active disabled:bg-disabled disabled:text-muted",
  outline:
    "bg-surface text-ink border border-border hover:bg-canvas hover:border-border-hover disabled:bg-disabled disabled:text-muted disabled:border-transparent",
  ghost:
    "bg-transparent text-primary hover:bg-tint disabled:text-muted disabled:bg-transparent",
  danger:
    "bg-danger-tint text-danger border border-danger-border hover:bg-danger-hover disabled:bg-disabled disabled:text-muted",
  surface:
    "bg-surface text-primary hover:bg-tint shadow-xs disabled:bg-disabled disabled:text-muted",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-[44px] sm:min-h-0 sm:h-10 px-4 text-[14px] rounded-[8px] gap-2",
  md: "h-12 px-5 text-[14px] rounded-[10px] gap-2", // 48px primary button height
  lg: "h-12 px-6 text-[16px] rounded-[10px] gap-2.5",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      fullWidth = false,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={cn(
          "inline-flex items-center justify-center font-semibold transition-[transform,background-color,border-color,color,opacity] duration-100 select-none cursor-pointer active:scale-[0.98] disabled:active:scale-100 disabled:cursor-not-allowed whitespace-nowrap touch-manipulation",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          variantClasses[variant],
          sizeClasses[size],
          fullWidth && "w-full",
          className
        )}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon
        )}
        {children}
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = "Button";
