"use client";

import React from "react";
import { AiMode } from "@/types/dashboard";
import {
  NewspaperIcon,
  GraduationCapIcon,
  FeatherIcon,
  ScaleIcon,
  PenToolIcon,
  CompassIcon,
  SparklesIcon,
} from "@/components/ui/Icons";

export interface AiModeCardProps {
  mode: AiMode;
  isActiveInStudio?: boolean;
  onExplore: (mode: AiMode) => void;
}

export const AiModeCard: React.FC<AiModeCardProps> = ({
  mode,
  isActiveInStudio = false,
  onExplore,
}) => {
  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case "newspaper":
        return <NewspaperIcon size={24} className="text-[#C6A36A]" />;
      case "graduation-cap":
        return <GraduationCapIcon size={24} className="text-[#C6A36A]" />;
      case "feather":
        return <FeatherIcon size={24} className="text-[#C6A36A]" />;
      case "scale":
        return <ScaleIcon size={24} className="text-[#C6A36A]" />;
      case "pen-tool":
        return <PenToolIcon size={24} className="text-[#C6A36A]" />;
      case "compass":
        return <CompassIcon size={24} className="text-[#C6A36A]" />;
      default:
        return <SparklesIcon size={24} className="text-[#C6A36A]" />;
    }
  };

  return (
    <article
      onClick={() => onExplore(mode)}
      className="group relative flex flex-col justify-between rounded-2xl border border-[#C6A36A]/20 bg-gradient-to-b from-[#241D30]/90 to-[#1E1A2B]/80 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#C6A36A]/60 hover:bg-[#2C2238] hover:shadow-2xl hover:shadow-black/70 glow-plum cursor-pointer select-none"
    >
      {/* Subtle ambient rune backlight */}
      <div
        className="pointer-events-none absolute top-4 right-4 text-4xl font-serif font-bold text-[#C6A36A]/10 group-hover:text-[#C6A36A]/20 group-hover:scale-110 transition-all duration-300"
        aria-hidden="true"
      >
        {mode.runeSymbol}
      </div>

      {/* Card Content Top */}
      <div>
        {/* Emblem & Rune */}
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#30253D] border border-[#C6A36A]/35 shadow-inner transition-transform duration-300 group-hover:scale-105 glow-gold-sm">
            {renderIcon(mode.iconName)}
          </div>
          <div className="flex items-center gap-2">
            {isActiveInStudio && (
              <span className="flex items-center gap-1.5 text-[10px] text-[#DFC08A] font-mono bg-[#C6A36A]/20 px-2 py-0.5 rounded-full border border-[#C6A36A]/40 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C6A36A]" />
                Studio Mind
              </span>
            )}
            <span className="font-serif text-lg font-bold text-[#C6A36A]/60">
              {mode.runeSymbol}
            </span>
          </div>
        </div>

        {/* Title & Category */}
        <h3 className="mt-5 font-serif text-2xl font-normal text-[#C6A36A] group-hover:text-[#DFC08A] transition-colors">
          {mode.name}
        </h3>
        <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-[#F1E7D2]/50 font-mono">
          {mode.category}
        </p>

        {/* Tagline */}
        <p className="mt-1 text-xs italic text-[#DFC08A]/75 font-serif">
          {mode.tagline}
        </p>

        {/* Description */}
        <p className="mt-3.5 text-sm leading-relaxed text-[#F1E7D2]/70">
          {mode.description}
        </p>
      </div>

      {/* Card Content Bottom: Capabilities & Explore Link */}
      <div className="mt-6 pt-5 border-t border-[#C6A36A]/15 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {mode.capabilities.map((cap) => (
            <span
              key={cap}
              className="rounded-md bg-[#171522]/80 px-2 py-0.5 text-[10px] text-[#F1E7D2]/70 font-mono border border-[#C6A36A]/15 group-hover:border-[#C6A36A]/30 transition-colors"
            >
              {cap}
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C6A36A] group-hover:text-[#F1E7D2] transition-colors">
            <span>Explore Intelligence</span>
            <span aria-hidden="true" className="group-hover:translate-x-1 transition-transform duration-200">
              →
            </span>
          </span>
          <span className="text-[10px] text-[#F1E7D2]/40 font-mono">
            QUILL Core
          </span>
        </div>
      </div>
    </article>
  );
};

