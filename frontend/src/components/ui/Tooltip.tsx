"use client";

import React, { useState, useRef, useId, useEffect } from "react";

export type TooltipPlacement = "top" | "bottom" | "left" | "right";

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
  placement?: TooltipPlacement;
  delayMs?: number;
  className?: string;
}

const placementStyles: Record<TooltipPlacement, { tooltip: string; arrow: string }> = {
  top: {
    tooltip: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    arrow: "top-full left-1/2 -translate-x-1/2 border-t-[#241D30] border-x-transparent border-b-transparent border-[5px]",
  },
  bottom: {
    tooltip: "top-full left-1/2 -translate-x-1/2 mt-2",
    arrow: "bottom-full left-1/2 -translate-x-1/2 border-b-[#241D30] border-x-transparent border-t-transparent border-[5px]",
  },
  left: {
    tooltip: "right-full top-1/2 -translate-y-1/2 mr-2",
    arrow: "left-full top-1/2 -translate-y-1/2 border-l-[#241D30] border-y-transparent border-r-transparent border-[5px]",
  },
  right: {
    tooltip: "left-full top-1/2 -translate-y-1/2 ml-2",
    arrow: "right-full top-1/2 -translate-y-1/2 border-r-[#241D30] border-y-transparent border-l-transparent border-[5px]",
  },
};

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  placement = "top",
  delayMs = 150,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const tooltipId = useId();

  const handleShow = () => {
    timeoutRef.current = setTimeout(() => {
      setIsOpen(true);
    }, delayMs);
  };

  const handleHide = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsOpen(false);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Handle ESC key to dismiss tooltip
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      handleHide();
    }
    if (children.props.onKeyDown) {
      children.props.onKeyDown(e as unknown as React.KeyboardEvent<HTMLElement>);
    }
  };

  const trigger = React.cloneElement(children, {
    "aria-describedby": isOpen ? tooltipId : undefined,
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      handleShow();
      children.props.onMouseEnter?.(e);
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      handleHide();
      children.props.onMouseLeave?.(e);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      handleShow();
      children.props.onFocus?.(e);
    },
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      handleHide();
      children.props.onBlur?.(e);
    },
    onKeyDown: handleKeyDown,
  });

  const styles = placementStyles[placement];

  return (
    <span className="relative inline-flex items-center">
      {trigger}
      {isOpen && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`absolute z-50 whitespace-nowrap rounded-lg bg-[#241D30] px-3 py-1.5 text-xs font-sans text-[#F1E7D2] shadow-xl shadow-black/70 border border-[#C6A36A]/35 backdrop-blur-sm pointer-events-none transition-opacity duration-150 animate-in fade-in-0 zoom-in-95 ${styles.tooltip} ${className}`}
        >
          {content}
          <span className={`absolute h-0 w-0 ${styles.arrow}`} aria-hidden="true" />
        </span>
      )}
    </span>
  );
};

