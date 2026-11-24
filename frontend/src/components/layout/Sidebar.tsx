"use client";

import React, { useEffect, useCallback } from "react";
import {
  LayoutDashboardIcon,
  MicIcon,
  SparklesIcon,
  FileTextIcon,
  FolderArchiveIcon,
  SettingsIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon,
} from "@/components/ui/Icons";
import { Tooltip } from "@/components/ui/Tooltip";
import { NavigationItemId } from "@/types/dashboard";

export interface NavItemConfig {
  id: NavigationItemId;
  label: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboardIcon size={20} /> },
  { id: "recording-studio", label: "Recording Studio", icon: <MicIcon size={20} /> },
  { id: "ai-modes", label: "AI Modes", icon: <SparklesIcon size={20} /> },
  { id: "my-documents", label: "My Documents", icon: <FileTextIcon size={20} /> },
  { id: "knowledge-archive", label: "Knowledge Archive", icon: <FolderArchiveIcon size={20} /> },
  { id: "settings", label: "Settings", icon: <SettingsIcon size={20} /> },
];

export interface SidebarProps {
  activeItem: NavigationItemId;
  onSelectItem: (id: NavigationItemId) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeItem,
  onSelectItem,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) => {
  // Global keyboard shortcut to toggle sidebar: '[' key, and Escape to close mobile drawer
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === "input" || activeTag === "textarea" || activeTag === "select") {
        return;
      }
      if (e.key === "Escape" && isMobileOpen) {
        onCloseMobile();
        return;
      }
      if (e.key === "[") {
        e.preventDefault();
        onToggleCollapse();
      }
    },
    [isMobileOpen, onCloseMobile, onToggleCollapse]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Lock background scrolling when mobile drawer is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isMobileOpen]);

  const renderNavList = (collapsed: boolean, isMobile = false) => (
    <nav className="flex flex-col gap-1.5 px-3 py-4" aria-label="Main Navigation">
      {NAV_ITEMS.map((item) => {
        const isActive = activeItem === item.id;

        const buttonElement = (
          <button
            type="button"
            onClick={() => {
              onSelectItem(item.id);
              if (isMobile) {
                onCloseMobile();
              }
            }}
            aria-current={isActive ? "page" : undefined}
            className={`group relative flex w-full items-center rounded-xl py-2.5 transition-all duration-200 cursor-pointer focus-enchanted select-none ${
              collapsed
                ? "justify-center px-2"
                : "gap-3 px-3.5 text-left"
            } ${
              isActive
                ? "bg-[#C6A36A]/15 text-[#DFC08A] font-medium border border-[#C6A36A]/35 shadow-sm shadow-[#C6A36A]/10 glow-gold-sm"
                : "text-[#F1E7D2]/70 hover:bg-[#30253D] hover:text-[#F1E7D2] border border-transparent"
            }`}
          >
            {/* Active Indicator Bar */}
            {isActive && (
              <span
                className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-[#C6A36A] shadow-sm shadow-[#C6A36A]"
                aria-hidden="true"
              />
            )}

            {/* Icon */}
            <span
              className={`inline-flex shrink-0 items-center justify-center transition-colors duration-200 ${
                isActive ? "text-[#C6A36A]" : "text-[#F1E7D2]/70 group-hover:text-[#F1E7D2]"
              }`}
              aria-hidden="true"
            >
              {item.icon}
            </span>

            {/* Label */}
            {!collapsed && (
              <span className="truncate text-sm tracking-wide">
                {item.label}
              </span>
            )}
          </button>
        );

        if (collapsed) {
          return (
            <Tooltip key={item.id} content={item.label} placement="right">
              {buttonElement}
            </Tooltip>
          );
        }

        return <div key={item.id}>{buttonElement}</div>;
      })}
    </nav>
  );

  return (
    <>
      {/* ============================================================ */}
      {/* DESKTOP SIDEBAR (Visible on lg screens and up) */}
      {/* ============================================================ */}
      <aside
        aria-label="Desktop Sidebar"
        className={`hidden lg:flex flex-col fixed top-0 left-0 bottom-0 z-30 bg-[#171522] border-r border-[#C6A36A]/20 transition-[width] duration-300 ease-in-out ${
          isCollapsed ? "w-[68px]" : "w-[240px]"
        }`}
      >
        {/* Brand Lockup */}
        <div
          className={`flex h-18 items-center border-b border-[#C6A36A]/15 px-4 ${
            isCollapsed ? "justify-center" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-3 overflow-hidden select-none">
            {/* Golden Insignia Emblem */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#30253D] border border-[#C6A36A]/35 shadow-inner shadow-black/50 glow-gold-sm">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#C6A36A]"
                aria-hidden="true"
              >
                <path
                  d="M19.5 3.5L8.5 14.5L5 20L7.5 15.5L18.5 4.5C18.8 4.2 19.2 4.2 19.5 4.5C19.8 4.8 19.8 5.2 19.5 5.5L8.5 16.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="19" cy="4" r="1.5" fill="#DFC08A" />
                <path
                  d="M14 6L18 10"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="font-serif text-lg font-bold tracking-[0.2em] text-[#C6A36A]">
                  QUILL
                </span>
                <span className="text-[9px] tracking-[0.25em] uppercase text-[#F1E7D2]/50">
                  Enchanted Desk
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          {renderNavList(isCollapsed)}
        </div>

        {/* Sidebar Footer with Collapse Toggle */}
        <div className="border-t border-[#C6A36A]/15 p-3">
          {isCollapsed ? (
            <Tooltip content="Expand sidebar ([)" placement="right">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                className="flex w-full items-center justify-center rounded-xl p-2.5 text-[#F1E7D2]/60 hover:bg-[#30253D] hover:text-[#C6A36A] border border-transparent hover:border-[#C6A36A]/20 transition-all duration-200 cursor-pointer focus-enchanted"
              >
                <ChevronRightIcon size={18} />
              </button>
            </Tooltip>
          ) : (
            <div className="flex items-center justify-between px-2">
              <span className="text-[11px] text-[#F1E7D2]/40 font-mono">
                Press <kbd className="px-1 py-0.5 rounded bg-[#30253D] border border-[#C6A36A]/20 text-[#C6A36A]">[</kbd> to toggle
              </span>
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="flex items-center justify-center rounded-lg p-1.5 text-[#F1E7D2]/60 hover:bg-[#30253D] hover:text-[#C6A36A] border border-transparent hover:border-[#C6A36A]/20 transition-all duration-200 cursor-pointer focus-enchanted"
              >
                <ChevronLeftIcon size={18} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ============================================================ */}
      {/* MOBILE NAVIGATION DRAWER (Slide-over for screens < lg) */}
      {/* ============================================================ */}
      {isMobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="fixed inset-0 z-50 lg:hidden"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />

          {/* Drawer Content */}
          <div className="fixed inset-y-0 left-0 w-[280px] bg-[#171522] border-r border-[#C6A36A]/25 shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-250">
            {/* Drawer Header */}
            <div className="flex h-18 items-center justify-between border-b border-[#C6A36A]/15 px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#30253D] border border-[#C6A36A]/35 shadow-inner glow-gold-sm">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="text-[#C6A36A]"
                    aria-hidden="true"
                  >
                    <path
                      d="M19.5 3.5L8.5 14.5L5 20L7.5 15.5L18.5 4.5C18.8 4.2 19.2 4.2 19.5 4.5C19.8 4.8 19.8 5.2 19.5 5.5L8.5 16.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="19" cy="4" r="1.5" fill="#DFC08A" />
                  </svg>
                </div>
                <div>
                  <span className="font-serif text-lg font-bold tracking-[0.2em] text-[#C6A36A]">
                    QUILL
                  </span>
                  <p className="text-[9px] tracking-[0.25em] uppercase text-[#F1E7D2]/50">
                    Enchanted Desk
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-[#F1E7D2]/60 hover:bg-[#30253D] hover:text-[#F1E7D2] transition-colors focus-enchanted cursor-pointer"
              >
                <XIcon size={20} />
              </button>
            </div>

            {/* Mobile Nav List */}
            <div className="flex-1 overflow-y-auto">
              {renderNavList(false, true)}
            </div>

            {/* Mobile Drawer Footer */}
            <div className="border-t border-[#C6A36A]/15 p-4 text-center">
              <span className="text-[11px] text-[#F1E7D2]/40 font-serif italic">
                Words captured. Intelligence applied.
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

