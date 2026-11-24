import React from "react";

export type BadgeVariant =
  | "gold"
  | "plum"
  | "active"
  | "recording"
  | "paused"
  | "outline"
  | "muted";

export type BadgeSize = "sm" | "md";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  pulse?: boolean;
  icon?: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, { container: string; dot: string }> = {
  gold: {
    container: "bg-[#C6A36A]/15 text-[#DFC08A] border border-[#C6A36A]/35",
    dot: "bg-[#C6A36A]",
  },
  plum: {
    container: "bg-[#30253D] text-[#F1E7D2] border border-[#C6A36A]/20",
    dot: "bg-[#F1E7D2]",
  },
  active: {
    container: "bg-[#50B98A]/15 text-[#63CF9F] border border-[#50B98A]/35",
    dot: "bg-[#50B98A]",
  },
  recording: {
    container: "bg-[#E05252]/15 text-[#F27272] border border-[#E05252]/40",
    dot: "bg-[#E05252]",
  },
  paused: {
    container: "bg-[#E5A84B]/15 text-[#F5BE6B] border border-[#E5A84B]/35",
    dot: "bg-[#E5A84B]",
  },
  outline: {
    container: "bg-transparent text-[#C6A36A] border border-[#C6A36A]/45",
    dot: "bg-[#C6A36A]",
  },
  muted: {
    container: "bg-[#241D30]/80 text-[#F1E7D2]/60 border border-white/5",
    dot: "bg-[#F1E7D2]/40",
  },
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: "text-[11px] px-2 py-0.5 gap-1.5 rounded-full font-medium tracking-wide",
  md: "text-xs px-2.5 py-1 gap-2 rounded-full font-medium tracking-wide",
};

export const Badge: React.FC<BadgeProps> = ({
  variant = "gold",
  size = "sm",
  dot = false,
  pulse = false,
  icon,
  children,
  className = "",
  ...props
}) => {
  const styles = variantStyles[variant];

  return (
    <span
      className={`inline-flex items-center select-none ${styles.container} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {dot && (
        <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
          {pulse && (
            <span
              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${styles.dot}`}
            />
          )}
          <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${styles.dot}`} />
        </span>
      )}
      {icon && (
        <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
};

