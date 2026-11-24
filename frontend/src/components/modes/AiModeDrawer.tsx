"use client";

import React, { useEffect, useState } from "react";
import { AiMode, AiModeId } from "@/types/dashboard";
import {
  XIcon,
  CheckIcon,
  SparklesIcon,
  MicIcon,
  FileTextIcon,
  NewspaperIcon,
  GraduationCapIcon,
  FeatherIcon,
  ScaleIcon,
  PenToolIcon,
  CompassIcon,
} from "@/components/ui/Icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export interface AiModeDrawerProps {
  mode: AiMode | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectForStudio?: (modeId: AiModeId) => void;
}

export const AiModeDrawer: React.FC<AiModeDrawerProps> = ({
  mode,
  isOpen,
  onClose,
  onSelectForStudio,
}) => {
  const [activeTab, setActiveTab] = useState<"capabilities" | "example">("capabilities");

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      // Lock background scrolling
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mode) return null;

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case "newspaper":
        return <NewspaperIcon size={28} className="text-[#C6A36A]" />;
      case "graduation-cap":
        return <GraduationCapIcon size={28} className="text-[#C6A36A]" />;
      case "feather":
        return <FeatherIcon size={28} className="text-[#C6A36A]" />;
      case "scale":
        return <ScaleIcon size={28} className="text-[#C6A36A]" />;
      case "pen-tool":
        return <PenToolIcon size={28} className="text-[#C6A36A]" />;
      case "compass":
        return <CompassIcon size={28} className="text-[#C6A36A]" />;
      default:
        return <SparklesIcon size={28} className="text-[#C6A36A]" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity animate-in fade-in-0"
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#C6A36A]/35 bg-gradient-to-b from-[#241D30] via-[#1E1A2B] to-[#171522] p-6 sm:p-8 text-[#F1E7D2] shadow-2xl z-10 animate-in fade-in-0 zoom-in-95 duration-200 glow-plum">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#C6A36A]/15 pb-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#30253D] border border-[#C6A36A]/40 shadow-inner glow-gold-sm">
              {renderIcon(mode.iconName)}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-serif text-2xl font-bold text-[#C6A36A]">
                  {mode.name}
                </span>
                <span className="text-xl font-serif text-[#C6A36A]/50">
                  {mode.runeSymbol}
                </span>
                <Badge variant="gold" size="sm">
                  {mode.category}
                </Badge>
              </div>
              <p className="text-xs italic text-[#DFC08A]/80 font-serif">
                {mode.tagline}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close mode exploration"
            className="rounded-xl p-2 text-[#F1E7D2]/60 hover:bg-[#30253D] hover:text-[#C6A36A] border border-transparent hover:border-[#C6A36A]/20 transition-all cursor-pointer focus-enchanted"
          >
            <XIcon size={20} />
          </button>
        </div>

        {/* Prototype Architecture Disclaimer */}
        <div className="my-5 flex items-start gap-3 rounded-xl bg-[#171522]/90 border border-[#C6A36A]/25 p-3.5 text-xs text-[#DFC08A] font-mono">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C6A36A]/20 border border-[#C6A36A]/40 text-[#DFC08A] mt-0.5">
            <SparklesIcon size={12} />
          </span>
          <div>
            <span className="font-bold">[Architecture Specification — QUILL Core]</span>
            <p className="mt-0.5 text-[11px] text-[#F1E7D2]/60 font-sans leading-relaxed">
              Frontend interaction preview. The six specialized intelligences share one central
              QUILL Core orchestrator with custom synthesis prompt topologies. Live AI generation is not connected in this prototype.
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-[#C6A36A]/15 pb-2 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("capabilities")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === "capabilities"
                ? "bg-[#C6A36A]/20 text-[#DFC08A] border border-[#C6A36A]/40"
                : "text-[#F1E7D2]/60 hover:text-[#F1E7D2]"
            }`}
          >
            Capabilities & Use Cases
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("example")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === "example"
                ? "bg-[#C6A36A]/20 text-[#DFC08A] border border-[#C6A36A]/40"
                : "text-[#F1E7D2]/60 hover:text-[#F1E7D2]"
            }`}
          >
            Input / Output Preview
          </button>
        </div>

        {/* Tab 1: Capabilities & Use Cases */}
        {activeTab === "capabilities" && (
          <div className="space-y-6">
            <div>
              <h4 className="text-xs uppercase tracking-wider font-mono text-[#C6A36A] mb-3">
                Core Specializations
              </h4>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {mode.capabilities.map((cap) => (
                  <div
                    key={cap}
                    className="flex items-center gap-2.5 rounded-xl bg-[#30253D]/40 border border-white/5 p-3 text-sm text-[#F1E7D2]"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#50B98A]/20 text-[#63CF9F] border border-[#50B98A]/30">
                      <CheckIcon size={12} />
                    </span>
                    <span>{cap}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs uppercase tracking-wider font-mono text-[#C6A36A] mb-3">
                Primary Use Cases
              </h4>
              <ul className="grid sm:grid-cols-2 gap-2 text-xs text-[#F1E7D2]/70 font-sans">
                {mode.useCases.map((uc) => (
                  <li key={uc} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C6A36A]" />
                    <span>{uc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Tab 2: Example Input / Output */}
        {activeTab === "example" && (
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[#F1E7D2]/60 flex items-center gap-1.5">
                  <MicIcon size={14} className="text-[#C6A36A]" />
                  <span>Sample Raw Voice Input</span>
                </span>
                <span className="text-[10px] text-[#F1E7D2]/40 font-mono">Simulated Speech</span>
              </div>
              <div className="rounded-xl bg-[#171522] border border-white/5 p-3.5 text-xs font-mono text-[#F1E7D2]/80 leading-relaxed italic">
                &ldquo;{mode.exampleInput}&rdquo;
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[#C6A36A] flex items-center gap-1.5">
                  <FileTextIcon size={14} className="text-[#C6A36A]" />
                  <span>Expected Scribed Output ({mode.name})</span>
                </span>
                <span className="text-[10px] text-[#DFC08A] font-mono">Structured Chronicle</span>
              </div>
              <div className="rounded-xl bg-[#30253D]/50 border border-[#C6A36A]/20 p-4 text-xs font-sans text-[#F1E7D2]/90 leading-relaxed whitespace-pre-wrap">
                {mode.exampleOutput}
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-8 pt-5 border-t border-[#C6A36A]/15 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#F1E7D2]/40 font-mono">
            Press <kbd className="px-1.5 py-0.5 rounded bg-[#30253D] text-[#C6A36A]">Esc</kbd> to close
          </span>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<MicIcon size={16} />}
              onClick={() => {
                onSelectForStudio?.(mode.id);
                onClose();
              }}
            >
              Select for Studio
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

