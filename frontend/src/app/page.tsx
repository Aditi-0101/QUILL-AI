"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopNav } from "@/components/layout/TopNav";
import { HeroSection } from "@/components/hero/HeroSection";
import { RecordingWidget } from "@/components/recording/RecordingWidget";
import { AiModesSection } from "@/components/modes/AiModesSection";
import { RecentDocumentsSection } from "@/components/documents/RecentDocumentsSection";
import { NavigationItemId, AiModeId } from "@/types/dashboard";

export default function Home() {
  const [activeNav, setActiveNav] = useState<NavigationItemId>("dashboard");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  // Shared single source of truth for the active AI intelligence mode
  const [selectedAiMode, setSelectedAiMode] = useState<AiModeId>("lockhart");

  const handleSelectModeForStudio = (modeId: AiModeId) => {
    setSelectedAiMode(modeId);
    // Smoothly focus to Recording Studio to reflect the synchronized mode
    document.getElementById("recording-studio")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleNavSelect = (id: NavigationItemId) => {
    setActiveNav(id);
    if (id === "ai-modes") {
      document.getElementById("ai-modes")?.scrollIntoView({ behavior: "smooth" });
    } else if (id === "my-documents" || id === "knowledge-archive") {
      document.getElementById("documents")?.scrollIntoView({ behavior: "smooth" });
    } else if (id === "recording-studio") {
      document.getElementById("recording-studio")?.scrollIntoView({ behavior: "smooth" });
    } else if (id === "dashboard") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-[#171522] text-[#F1E7D2] flex">
      {/* ============================================================ */}
      {/* 1. COLLAPSIBLE DESKTOP & MOBILE SIDEBAR */}
      {/* ============================================================ */}
      <Sidebar
        activeItem={activeNav}
        onSelectItem={handleNavSelect}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileDrawerOpen}
        onCloseMobile={() => setIsMobileDrawerOpen(false)}
      />

      {/* ============================================================ */}
      {/* 2. MAIN APPLICATION CONTENT AREA */}
      {/* ============================================================ */}
      <div
        className={`flex-1 flex flex-col min-h-screen w-full transition-[padding] duration-300 ease-in-out ${
          isSidebarCollapsed ? "lg:pl-[68px]" : "lg:pl-[240px]"
        }`}
      >
        {/* Sticky Top Navigation */}
        <TopNav
          onToggleMobileMenu={() => setIsMobileDrawerOpen(true)}
        />

        {/* Page Inner Canvas */}
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-12">
          {/* Hero Section & Magical Quill Illustration */}
          <HeroSection
            onStartRecording={() => {
              handleNavSelect("recording-studio");
            }}
            onExploreModes={() => {
              handleNavSelect("ai-modes");
            }}
          />

          {/* Interactive Recording Studio Widget */}
          <section id="recording-studio" aria-label="Recording Studio">
            <RecordingWidget
              selectedMode={selectedAiMode}
              onSelectMode={setSelectedAiMode}
            />
          </section>

          {/* The Six Specialized AI Modes Section */}
          <AiModesSection
            selectedModeId={selectedAiMode}
            onSelectModeForStudio={handleSelectModeForStudio}
          />

          {/* Personal Document Archive Section (Default Empty State + Sample Chronicles Toggle) */}
          <RecentDocumentsSection
            onRecordFirstThought={() => {
              handleNavSelect("recording-studio");
            }}
          />
        </main>

        {/* Global Footer */}
        <footer className="mt-12 border-t border-[#C6A36A]/15 bg-[#171522] px-6 py-8 text-center text-xs text-[#F1E7D2]/50">
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="font-serif text-base font-semibold tracking-widest text-[#C6A36A]">
              QUILL AI
            </span>
            <span className="text-[#C6A36A]/40">•</span>
            <span className="font-serif italic text-[#F1E7D2]/60">
              The Enchanted Desk
            </span>
          </div>
          <p className="text-[11px] text-[#F1E7D2]/40 font-mono">
            Words captured. Intelligence applied. Stories created.
          </p>
        </footer>
      </div>
    </div>
  );
}
