"use client";

import React, { useState, useMemo } from "react";
import { AiMode, AiModeId } from "@/types/dashboard";
import { AiModeCard } from "@/components/modes/AiModeCard";
import { AiModeDrawer } from "@/components/modes/AiModeDrawer";
import { Badge } from "@/components/ui/Badge";

export const CANONICAL_AI_MODES: AiMode[] = [
  {
    id: "rita",
    name: "Rita",
    category: "Interview Intelligence",
    tagline: "Conversation & Press",
    description: "Capture dialogues, speaker-labelled interactions, and extract compelling quotes into narrative articles.",
    iconName: "newspaper",
    runeSymbol: "ᚱ",
    capabilities: [
      "Interview transcription",
      "Speaker-labelled conversation structure",
      "Question and answer extraction",
      "Journalism and article generation",
    ],
    useCases: [
      "Journalistic interviews & press conferences",
      "Customer discovery & user research sessions",
      "Podcast recordings & oral history transcripts",
      "Executive Q&A syntheses",
    ],
    exampleInput:
      "So Dr. Vance, what was the primary breakthrough? Well, around midnight on Tuesday, the sensor telemetry showed zero phase distortion across all three superconducting arrays.",
    exampleOutput:
      "### The Midnight Breakthrough\n\n**Interviewer**: \"What was the primary breakthrough?\"\n**Dr. Vance**: \"Around midnight on Tuesday, the sensor telemetry showed zero phase distortion across all three superconducting arrays.\"\n\n**Journalistic Summary**: In a landmark late-night trial, Dr. Vance's team confirmed that all three superconducting arrays maintained perfect phase coherence without distortion.",
  },
  {
    id: "hermione",
    name: "Hermione",
    category: "Scholar Intelligence",
    tagline: "Academia & Research",
    description: "Transform dense university lectures and research seminars into structured notes, concept glossaries, and flashcards.",
    iconName: "graduation-cap",
    runeSymbol: "ᚻ",
    capabilities: [
      "Lecture transcription",
      "Structured notes",
      "Summaries and definitions",
      "Flashcards and practice questions",
    ],
    useCases: [
      "University lectures & academic coursework",
      "Symposium recordings & technical whitepapers",
      "Active-recall revision & exam preparation",
      "Literature review concept mapping",
    ],
    exampleInput:
      "Today we examine thermodynamic entropy. Remember that in an isolated system, total entropy never decreases. It reflects the microstate multiplicity corresponding to a given macrostate.",
    exampleOutput:
      "# Thermodynamics: Entropy & Multiplicity\n\n### Fundamental Principles\n- **Second Law of Thermodynamics**: In any isolated system, entropy change ΔS ≥ 0.\n- **Microscopic Definition**: S = k_B * ln(Ω), where Ω represents accessible microstates.\n\n### Revision Flashcards\n- **Q**: What does entropy measure at the microscopic scale?\n- **A**: The multiplicity of microstates corresponding to the observed macroscopic state.",
  },
  {
    id: "lockhart",
    name: "Lockhart",
    category: "Creative Writing",
    tagline: "Fiction & Narrative",
    description: "Turn raw spoken musings, stream-of-consciousness ideas, and dictations into evocative stories, essays, and prose.",
    iconName: "feather",
    runeSymbol: "ᛚ",
    capabilities: [
      "Stories and essays",
      "Blog generation",
      "Spoken-thought transformation",
      "Creative rewriting",
    ],
    useCases: [
      "Novels, short stories & speculative fiction",
      "Personal memoirs & narrative nonfiction",
      "Literary blogging & thought leadership",
      "Screenplay dialogue & stream-of-consciousness drafting",
    ],
    exampleInput:
      "The rain was hitting the copper roof, sounding like gravel thrown against glass. Julian held the tarnished brass compass, its needle pointing stubbornly toward the cellar.",
    exampleOutput:
      "Rain cascaded across the aged copper roof with the sharp persistence of gravel flung against stained glass. In the cold gloom of the hallway, Julian's trembling fingers tightened around the tarnished brass compass. Its emerald needle shuddered, refusing the north, locked unwaveringly toward the stone cellar below.",
  },
  {
    id: "arthur",
    name: "Arthur",
    category: "Council Intelligence",
    tagline: "Governance & Meetings",
    description: "Distill formal board meetings, team standups, and committee debates into clear resolutions, minutes, and action items.",
    iconName: "scale",
    runeSymbol: "ᚨ",
    capabilities: [
      "Meeting minutes",
      "Decisions and resolutions",
      "Action-item extraction",
      "Responsibilities and follow-ups",
    ],
    useCases: [
      "Corporate executive board meetings",
      "Parliamentary & council hearings",
      "Project stakeholder scrums & quarterly retrospectives",
      "Cross-functional strategic alignments",
    ],
    exampleInput:
      "Alright, everyone agrees we move the deployment to next Thursday. Sarah, please review the security audit logs by Tuesday. Dave will coordinate with cloud ops.",
    exampleOutput:
      "# Council Minutes & Resolutions\n\n### Resolutions Adopted\n- **Resolution 24-B**: Staging deployment rescheduled to next Thursday.\n\n### Action Items\n1. [ ] **Sarah**: Review and sign off on security audit logs by Tuesday.\n2. [ ] **Dave**: Coordinate staging alignment with Cloud Operations.",
  },
  {
    id: "mcgonagall",
    name: "McGonagall",
    category: "Editorial Intelligence",
    tagline: "Precision Editing",
    description: "Rigorous line-editing, tone transformation, stylistic coherence, and sentence-level clarity for publication-grade text.",
    iconName: "pen-tool",
    runeSymbol: "ᛗ",
    capabilities: [
      "Grammar correction",
      "Professional rewriting",
      "Tone adjustment",
      "Clarity and refinement",
    ],
    useCases: [
      "Manuscript & monograph final revisions",
      "Executive correspondence & client proposals",
      "Academic journal submission proofing",
      "Syntactic tone elevation & cadence balancing",
    ],
    exampleInput:
      "Basically the thing is that we gotta make sure the text isn't too wordy and gets to the point fast without losing any of the important facts.",
    exampleOutput:
      "**Refined Manuscript Version**:\n\"Our objective is to eliminate extraneous phrasing and achieve concision while preserving complete factual integrity.\"\n\n**Editorial Analysis**:\n- Stripped colloquial filler (\"basically the thing is\").\n- Converted weak verbs into precise, assertive prose.\n- Elevated register to authoritative academic/professional standard.",
  },
  {
    id: "dumbledore",
    name: "Dumbledore",
    category: "Knowledge Intelligence",
    tagline: "Pensieve Archive",
    description: "Query and cross-reference your entire vault of spoken archives to discover latent connections and recall prior discussions.",
    iconName: "compass",
    runeSymbol: "ᛞ",
    capabilities: [
      "Knowledge archive",
      "Search saved transcripts",
      "Retrieve previous discussions",
      "Connect related information",
    ],
    useCases: [
      "Cross-session thematic indexing",
      "Historical deliberation recall",
      "Associative memory synthesis across months of notes",
      "Institutional knowledge discovery",
    ],
    exampleInput:
      "Where did we talk about the cryogenic cooling failure from last November?",
    exampleOutput:
      "# Pensieve Retrieval Result\n\n**Primary Match**: Engineering Debrief #44 (Nov 12, 2025)\n- **Speaker**: Dr. Aris Thorne\n- **Context**: Pump B suffered seal cavitation under elevated thermal delta.\n- **Interconnected Sessions**: Council Meeting #18, Thermodynamics Lecture #6.",
  },
];

export interface AiModesSectionProps {
  selectedModeId?: AiModeId;
  onSelectModeForStudio?: (modeId: AiModeId) => void;
  className?: string;
}

export const AiModesSection: React.FC<AiModesSectionProps> = ({
  selectedModeId,
  onSelectModeForStudio,
  className = "",
}) => {
  const [selectedMode, setSelectedMode] = useState<AiMode | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const categories = useMemo(() => {
    return [
      { id: "all", label: "All Minds" },
      { id: "Interview Intelligence", label: "Interview" },
      { id: "Scholar Intelligence", label: "Scholar" },
      { id: "Creative Writing", label: "Creative" },
      { id: "Council Intelligence", label: "Council" },
      { id: "Editorial Intelligence", label: "Editorial" },
      { id: "Knowledge Intelligence", label: "Knowledge" },
    ];
  }, []);

  const filteredModes = useMemo(() => {
    if (activeCategory === "all") return CANONICAL_AI_MODES;
    return CANONICAL_AI_MODES.filter((m) => m.category === activeCategory);
  }, [activeCategory]);

  return (
    <section
      id="ai-modes"
      aria-label="QUILL AI Modes Collection"
      className={`space-y-6 ${className}`}
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#C6A36A]/15 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] font-medium text-[#C6A36A]">
            THE QUILL COLLECTION
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#F1E7D2]">
            Choose Your Intelligence
          </h2>
          <p className="mt-1 text-sm text-[#F1E7D2]/60">
            Six specialized minds. One central voice-to-writing companion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="gold" size="md">
            6 Active Minds
          </Badge>
          <span className="text-[11px] text-[#F1E7D2]/40 font-mono hidden sm:inline">
            QUILL Core 2.5
          </span>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3 py-1.5 text-xs rounded-full border transition-all duration-200 cursor-pointer focus-enchanted ${
              activeCategory === cat.id
                ? "bg-[#C6A36A]/20 text-[#DFC08A] border-[#C6A36A] font-medium shadow-sm glow-gold-sm"
                : "bg-[#241D30]/60 text-[#F1E7D2]/60 border-white/5 hover:bg-[#30253D] hover:text-[#F1E7D2]"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Mode Cards Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 pt-2">
        {filteredModes.map((mode) => (
          <AiModeCard
            key={mode.id}
            mode={mode}
            isActiveInStudio={selectedModeId === mode.id}
            onExplore={(m) => setSelectedMode(m)}
          />
        ))}
      </div>

      {/* Exploration Drawer / Modal */}
      <AiModeDrawer
        mode={selectedMode}
        isOpen={Boolean(selectedMode)}
        onClose={() => setSelectedMode(null)}
        onSelectForStudio={(modeId) => {
          onSelectModeForStudio?.(modeId);
          setSelectedMode(null);
        }}
      />
    </section>
  );
};

