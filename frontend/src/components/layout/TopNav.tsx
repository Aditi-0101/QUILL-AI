"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  SearchIcon,
  BellIcon,
  MenuIcon,
} from "@/components/ui/Icons";
import { Badge } from "@/components/ui/Badge";

export interface TopNavProps {
  onToggleMobileMenu: () => void;
  onSearchChange?: (query: string) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  onToggleMobileMenu,
  onSearchChange,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Global Ctrl+K / Cmd+K shortcut to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setIsNotificationsOpen(false);
        setIsProfileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setIsNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    onSearchChange?.(e.target.value);
  };

  return (
    <header className="sticky top-0 z-20 flex h-18 w-full items-center justify-between border-b border-[#C6A36A]/20 bg-[#171522]/90 px-4 md:px-8 backdrop-blur-md">
      {/* Left: Mobile Toggle & Search Field */}
      <div className="flex items-center gap-3 md:gap-4 flex-1 max-w-xl">
        {/* Mobile Hamburger Toggle Button */}
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Open navigation menu"
          className="flex lg:hidden items-center justify-center rounded-xl p-2 text-[#F1E7D2]/80 hover:bg-[#30253D] hover:text-[#C6A36A] border border-[#C6A36A]/20 transition-colors focus-enchanted cursor-pointer"
        >
          <MenuIcon size={20} />
        </button>

        {/* Global Search Input */}
        <div className="relative w-full">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#F1E7D2]/40">
            <SearchIcon size={17} />
          </div>
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={handleSearch}
            placeholder="Search transcripts, archives, modes..."
            aria-label="Search transcripts, archives, modes"
            className="w-full rounded-xl bg-[#30253D]/50 py-2 pl-10 pr-16 text-sm text-[#F1E7D2] placeholder-[#F1E7D2]/40 border border-[#C6A36A]/20 transition-all duration-200 focus:bg-[#30253D]/80 focus:border-[#C6A36A]/60 focus:outline-none focus:ring-1 focus:ring-[#C6A36A]/50"
          />
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-mono font-medium text-[#C6A36A] bg-[#241D30] border border-[#C6A36A]/30">
              <span className="text-[11px]">⌘</span>K
            </kbd>
          </div>
        </div>
      </div>

      {/* Right: Notifications & User Profile */}
      <div className="flex items-center gap-2 md:gap-4 pl-4">
        {/* Notifications Dropdown Container */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsNotificationsOpen((prev) => !prev);
              setIsProfileOpen(false);
            }}
            aria-expanded={isNotificationsOpen}
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#30253D]/40 text-[#F1E7D2]/80 border border-[#C6A36A]/20 hover:bg-[#30253D] hover:text-[#C6A36A] hover:border-[#C6A36A]/40 transition-all duration-200 cursor-pointer focus-enchanted"
          >
            <BellIcon size={18} />
          </button>

          {/* Notifications Popover (Honest empty state, no fake activity) */}
          {isNotificationsOpen && (
            <div
              role="region"
              aria-label="Notifications Panel"
              className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#241D30] p-4 text-[#F1E7D2] shadow-2xl border border-[#C6A36A]/35 backdrop-blur-md animate-in fade-in-0 zoom-in-95 duration-150 z-50"
            >
              <div className="flex items-center justify-between border-b border-[#C6A36A]/15 pb-2.5">
                <span className="font-serif text-sm font-semibold tracking-wide text-[#C6A36A]">
                  Notifications
                </span>
                <span className="text-[10px] text-[#F1E7D2]/40 font-mono">
                  All caught up
                </span>
              </div>

              {/* Honest Empty State */}
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#30253D] text-[#C6A36A]/60 border border-[#C6A36A]/20 mb-3">
                  <BellIcon size={22} />
                </div>
                <p className="text-sm font-medium text-[#F1E7D2]">
                  No new notifications
                </p>
                <p className="mt-1 text-xs text-[#F1E7D2]/50 max-w-[220px]">
                  Transcripts, session digests and system updates will appear here when active.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Container (Explicitly marked Demo / Prototype Account) */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsProfileOpen((prev) => !prev);
              setIsNotificationsOpen(false);
            }}
            aria-expanded={isProfileOpen}
            aria-label="User Account Menu"
            className="flex items-center gap-2.5 rounded-xl bg-[#30253D]/40 p-1.5 pr-3 border border-[#C6A36A]/25 hover:bg-[#30253D] hover:border-[#C6A36A]/50 transition-all duration-200 cursor-pointer focus-enchanted"
          >
            {/* Avatar Insignia */}
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C6A36A]/20 text-[#DFC08A] font-serif text-xs font-semibold border border-[#C6A36A]/40 shadow-sm">
              GA
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-medium text-[#F1E7D2] leading-tight">
                Guest Archivist
              </span>
              <span className="text-[10px] text-[#C6A36A]/75 font-mono leading-tight">
                Demo Account
              </span>
            </div>
          </button>

          {/* User Profile Menu */}
          {isProfileOpen && (
            <div
              role="menu"
              aria-label="Account Settings"
              className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#241D30] p-4 text-[#F1E7D2] shadow-2xl border border-[#C6A36A]/35 backdrop-blur-md animate-in fade-in-0 zoom-in-95 duration-150 z-50"
            >
              <div className="flex items-center gap-3 border-b border-[#C6A36A]/15 pb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C6A36A]/20 text-[#DFC08A] font-serif font-bold border border-[#C6A36A]/40">
                  GA
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="truncate text-sm font-semibold text-[#F1E7D2]">
                    Guest Archivist
                  </span>
                  <span className="truncate text-xs text-[#F1E7D2]/50">
                    local.sandbox@quill.internal
                  </span>
                </div>
              </div>

              <div className="py-2.5">
                <div className="flex items-center justify-between py-1 text-xs text-[#F1E7D2]/70">
                  <span>Session Mode</span>
                  <Badge variant="outline" size="sm">Prototype UI</Badge>
                </div>
                <div className="flex items-center justify-between py-1 text-xs text-[#F1E7D2]/70">
                  <span>Auth Status</span>
                  <span className="text-[11px] text-[#F1E7D2]/50 font-mono">Unauthenticated</span>
                </div>
              </div>

              <div className="border-t border-[#C6A36A]/15 pt-2.5">
                <p className="text-[11px] text-[#C6A36A]/80 italic">
                  Note: Backend authentication is not connected. All actions run in local browser preview.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

