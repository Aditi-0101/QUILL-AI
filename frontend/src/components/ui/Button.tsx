import React, { forwardRef } from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-[#C6A36A] via-[#DFC08A] to-[#C6A36A] bg-[length:200%_auto] text-[#171522] font-semibold border border-[#E8D5B5]/40 shadow-md shadow-[#C6A36A]/15 hover:shadow-lg hover:shadow-[#C6A36A]/30 hover:brightness-105 active:scale-[0.98] glow-gold-sm transition-all duration-200",
  secondary:
    "bg-[#30253D] text-[#F1E7D2] border border-[#C6A36A]/25 hover:bg-[#3A2E49] hover:border-[#C6A36A]/50 active:scale-[0.98] shadow-sm shadow-black/40 transition-all duration-200",
  outline:
    "bg-transparent text-[#C6A36A] border border-[#C6A36A]/40 hover:bg-[#C6A36A]/10 hover:border-[#C6A36A] active:scale-[0.98] transition-all duration-200",
  ghost:
    "bg-transparent text-[#F1E7D2]/80 hover:text-[#F1E7D2] hover:bg-[#30253D]/60 active:scale-[0.98] transition-all duration-200",
  danger:
    "bg-[#E05252]/15 text-[#F27272] border border-[#E05252]/40 hover:bg-[#E05252]/25 active:scale-[0.98] transition-all duration-200",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2 text-sm rounded-xl gap-2",
  lg: "px-6 py-3 text-base rounded-xl gap-2.5 font-medium",
  icon: "p-2.5 rounded-xl aspect-square flex items-center justify-center",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={`inline-flex items-center justify-center select-none font-sans cursor-pointer focus-enchanted disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin -ml-0.5 mr-2 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
        )}
        {!isLoading && leftIcon && (
          <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        {children && <span>{children}</span>}
        {!isLoading && rightIcon && (
          <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

