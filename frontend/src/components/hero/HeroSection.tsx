"use client";

import React from "react";
import { MagicalQuill } from "@/components/hero/MagicalQuill";
import { Button } from "@/components/ui/Button";
import { MicIcon, SparklesIcon } from "@/components/ui/Icons";

export interface HeroSectionProps {
  onStartRecording?: () => void;
  onExploreModes?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartRecording,
  onExploreModes,
}) => {
  return (
    <section
      aria-label="Welcome to The Enchanted Desk"
      className="relative overflow-hidden rounded-3xl border border-[#C6A36A]/25 bg-gradient-to-b from-[#241D30]/90 via-[#1E1A2B]/80 to-[#171522] p-6 sm:p-10 lg:p-14 shadow-2xl shadow-black/60 glow-plum"
    >
      {/* Background ambient lighting accents */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#C6A36A]/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#30253D]/50 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Editorial Copy & Calls to Action */}
        <div className="flex flex-col lg:col-span-7">
          {/* Eyebrow Label */}
          <div className="mb-4 inline-flex items-center gap-2 select-none">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C6A36A]/20 border border-[#C6A36A]/40 text-[#DFC08A]">
              <SparklesIcon size={12} />
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-[#C6A36A]">
              THE ENCHANTED DESK
            </span>
          </div>

          {/* Main Editorial Headline */}
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-5xl xl:text-6xl font-normal leading-[1.12] text-[#F1E7D2] tracking-tight">
            Welcome to a world where your words become{" "}
            <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-[#C6A36A] via-[#DFC08A] to-[#F3E5C8]">
              something extraordinary.
            </span>
          </h1>

          {/* Core Tagline */}
          <p className="mt-4 font-serif text-base sm:text-lg text-[#DFC08A]/90 tracking-wide">
            Words captured. Intelligence applied. Stories created.
          </p>

          {/* Narrative Summary */}
          <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#F1E7D2]/70 font-sans">
            QUILL AI transforms spoken thoughts into intelligent, structured writing.
            Capture conversations, lectures, meetings, and creative sparks—then let six
            specialized AI minds sculpt raw speech into publication-grade chronicles.
          </p>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button
              variant="primary"
              size="lg"
              leftIcon={<MicIcon size={20} />}
              onClick={onStartRecording}
              className="px-6 py-3.5 shadow-lg shadow-[#C6A36A]/20 hover:shadow-[#C6A36A]/35"
            >
              Start Recording
            </Button>

            <Button
              variant="secondary"
              size="lg"
              leftIcon={<SparklesIcon size={18} className="text-[#C6A36A]" />}
              onClick={onExploreModes}
              className="px-5 py-3.5"
            >
              Explore AI Modes
            </Button>
          </div>

          {/* Status Context Disclaimer */}
          <div className="mt-6 flex items-center gap-2 text-xs text-[#F1E7D2]/45 font-mono">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#C6A36A]/60" />
            <span>Interactive Studio Preview • Direct Audio Transcription Prototype</span>
          </div>
        </div>

        {/* Right Column: Magical Quill Illustration Focal Point */}
        <div className="flex items-center justify-center lg:col-span-5 order-first lg:order-last">
          <div className="relative w-full max-w-[340px] sm:max-w-[400px] lg:max-w-none">
            <MagicalQuill />
          </div>
        </div>
      </div>
    </section>
  );
};

