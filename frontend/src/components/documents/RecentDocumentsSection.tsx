"use client";

import React, { useState, useEffect } from "react";
import { DocumentItem } from "@/types/dashboard";
import { DocumentCard } from "@/components/documents/DocumentCard";
import { DocumentModal } from "@/components/documents/DocumentModal";
import { Button } from "@/components/ui/Button";
import { FileTextIcon, MicIcon, SparklesIcon, XIcon, InfoIcon } from "@/components/ui/Icons";

export const SAMPLE_DOCUMENTS: DocumentItem[] = [
  {
    id: "doc-1",
    title: "Executive Council Strategy: Q4 Product Governance & Budget Allocation",
    modeId: "arthur",
    modeName: "Arthur",
    category: "Council Intelligence",
    createdAt: "Nov 18, 2026 (Demo)",
    updatedAt: "Nov 18, 2026",
    wordCount: 1840,
    durationFormatted: "32m 14s",
    status: "synthesized",
    isDemoSample: true,
    excerpt:
      "Formal council deliberations on cloud computing budgets, core orchestrator refactoring, and delegated follow-ups across the infrastructure committee.",
    sampleTranscript:
      "Good morning everyone. Let us review the third-quarter cloud expenditure. We notice a 14% delta in database read operations. Dave, could your team inspect the connection pooling by Friday? Second, regarding the Q4 product roadmap, we formally approve the voice capture staging timeline.",
    synthesizedContent:
      "# Executive Council Resolutions & Minutes\n\n### Formal Resolutions Adopted\n- **Resolution 26-C**: The proposed Q4 Voice Capture staging timeline is formally ratified.\n- **Budget Amendment**: Approved reallocation of database optimization buffers for infrastructure stabilization.\n\n### Action Items & Delegated Responsibilities\n1. [ ] **Dave**: Review connection pooling telemetry and cache eviction metrics by Friday.\n2. [ ] **Sarah**: Circulate updated security compliance certificates to external auditors.\n3. [ ] **Marcus**: Finalize cross-region latency bench testing before next Wednesday's standing session.",
  },
  {
    id: "doc-2",
    title: "Advanced Quantum Computing: Decoherence & Superconducting Qubits",
    modeId: "hermione",
    modeName: "Hermione",
    category: "Scholar Intelligence",
    createdAt: "Nov 14, 2026 (Demo)",
    updatedAt: "Nov 14, 2026",
    wordCount: 2650,
    durationFormatted: "46m 08s",
    status: "synthesized",
    isDemoSample: true,
    excerpt:
      "Rigorous lecture summary detailing macroscopic quantum superposition, environmental decoherence pathways, and transmon qubit Hamiltonian equations.",
    sampleTranscript:
      "When we observe quantum decoherence in superconducting circuits, the transmon architecture suppresses charge noise by operating in the high Ej over Ec regime. Environmental degrees of freedom entangle with the qubit state, causing the off-diagonal density matrix terms to vanish exponentially.",
    synthesizedContent:
      "# Quantum Computing: Environmental Decoherence & Transmon Topologies\n\n### 1. Theoretical Foundations\n- **Decoherence Mechanism**: Environmental interaction entangles microscopic degrees of freedom with the quantum state, inducing exponential decay of off-diagonal elements in the density matrix $\\rho(t)$.\n- **Transmon Qubit Principle**: By engineering $E_J / E_C \\gg 1$, the system operates in an anharmonic regime insensitive to first-order charge fluctuations.\n\n### 2. Core Equations\n- **Relaxation Rate**: $\\frac{1}{T_1} = \\frac{1}{2T_2} + \\frac{1}{T_\\phi}$\n- **Charge Dispersion**: $\\epsilon_m \\propto \\exp(-\\sqrt{8 E_J / E_C})$\n\n### 3. Study Flashcards\n- **Q**: How does a transmon suppress charge noise?\n- **A**: By dramatically elevating the Josephson energy $E_J$ relative to charging energy $E_C$.",
  },
  {
    id: "doc-3",
    title: "The Whispering Library of Alexandria: Chapter 1 — The Midnight Archivist",
    modeId: "lockhart",
    modeName: "Lockhart",
    category: "Creative Writing",
    createdAt: "Nov 09, 2026 (Demo)",
    updatedAt: "Nov 09, 2026",
    wordCount: 1420,
    durationFormatted: "21m 45s",
    status: "synthesized",
    isDemoSample: true,
    excerpt:
      "Spoken storytelling dictation transformed into atmospheric historical fiction with lush sensory prose and dark-academia character drama.",
    sampleTranscript:
      "The candle flickered in the draft from the stone corridor. Master Nicholas pushed his spectacles up his nose and opened the iron-bound codex. The vellum smelled like dried thyme and old ash.",
    synthesizedContent:
      "The taper candle trembled within the draft that seeped between the damp granite arches of the lower corridor. Master Nicholas adjusted his brass-rimmed spectacles, his breath misting in the subterranean chill as he unclasped the iron-bound codex.\n\nThe vellum released a familiar, melancholic perfume—steeped in dried thyme, ancient tallow, and the powdery ash of manuscripts long thought incinerated in the great sack of Alexandria. Across the parchment, the sepia ink shimmered with an eerie, phosphorescent vitality, whispering secrets that time had failed to bury.",
  },
];

export interface RecentDocumentsSectionProps {
  onRecordFirstThought?: () => void;
  className?: string;
}

export const RecentDocumentsSection: React.FC<RecentDocumentsSectionProps> = ({
  onRecordFirstThought,
  className = "",
}) => {
  // Empty state by default for authentic new user experience
  const [showDemoSamples, setShowDemoSamples] = useState(false);
  const [activeDoc, setActiveDoc] = useState<DocumentItem | null>(null);
  const [exportNoticeDoc, setExportNoticeDoc] = useState<DocumentItem | null>(null);

  // Keyboard shortcut: Escape to close export notice modal and lock background scroll
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && exportNoticeDoc) {
        setExportNoticeDoc(null);
      }
    };

    if (exportNoticeDoc) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [exportNoticeDoc]);

  const displayedDocs = showDemoSamples ? SAMPLE_DOCUMENTS : [];

  return (
    <section
      id="documents"
      aria-label="Personal Document Archive"
      className={`rounded-3xl border border-[#C6A36A]/20 bg-[#241D30]/60 p-6 sm:p-8 backdrop-blur-sm ${className}`}
    >
      {/* Header & Toggle Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#C6A36A]/15 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] font-medium text-[#C6A36A]">
            PERSONAL ARCHIVE
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#F1E7D2]">
            Recent Documents
          </h2>
          <p className="mt-1 text-sm text-[#F1E7D2]/60">
            Transcripts, structured lecture digests, meeting resolutions, and creative prose.
          </p>
        </div>

        {/* Right: Sample Chronicles Preview Toggle Switch */}
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <span className="text-xs font-mono text-[#F1E7D2]/70">
              Sample Chronicles (Preview)
            </span>
            <div className="relative">
              <input
                type="checkbox"
                checked={showDemoSamples}
                onChange={(e) => setShowDemoSamples(e.target.checked)}
                className="sr-only peer"
                aria-label="Toggle sample demo documents"
              />
              <div className="w-10 h-6 bg-[#171522] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-[#C6A36A] after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all border border-[#C6A36A]/30 peer-checked:bg-[#30253D]" />
            </div>
          </label>
        </div>
      </div>

      {/* Main Content Area */}
      {displayedDocs.length > 0 ? (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#DFC08A] font-mono px-1">
            <span>Displaying {displayedDocs.length} Sample Chronicles</span>
            <span>All items explicitly flagged as Demo Data</span>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {displayedDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                onRead={(d) => setActiveDoc(d)}
                onExport={(d) => setExportNoticeDoc(d)}
              />
            ))}
          </div>
        </div>
      ) : (
        /* Empty State (Default) */
        <div className="mt-8 flex flex-col items-center justify-center py-14 text-center px-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#30253D] text-[#C6A36A]/75 border border-[#C6A36A]/30 mb-4 shadow-inner glow-gold-sm">
            <FileTextIcon size={32} />
          </div>

          <h3 className="font-serif text-2xl text-[#F1E7D2]">
            Your Personal Archive Awaits
          </h3>

          <p className="mt-2 max-w-md text-sm text-[#F1E7D2]/60 leading-relaxed">
            No chronicles have been recorded yet. Launch your first voice capture session in the
            Recording Studio, or toggle <span className="text-[#DFC08A] font-mono">Sample Chronicles (Preview)</span> above to inspect example outputs.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<MicIcon size={16} />}
              onClick={onRecordFirstThought}
            >
              Record First Thought
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<SparklesIcon size={14} />}
              onClick={() => setShowDemoSamples(true)}
            >
              Load Sample Chronicles
            </Button>
          </div>
        </div>
      )}

      {/* Document Exploration / Reading Modal */}
      <DocumentModal
        document={activeDoc}
        isOpen={Boolean(activeDoc)}
        onClose={() => setActiveDoc(null)}
        onExport={(d) => {
          setActiveDoc(null);
          setExportNoticeDoc(d);
        }}
      />

      {/* Honest Export Prototype Notice Modal */}
      {exportNoticeDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Export Notice"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setExportNoticeDoc(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            aria-hidden="true"
          />

          <div className="relative w-full max-w-md rounded-2xl border border-[#C6A36A]/40 bg-[#241D30] p-6 text-[#F1E7D2] shadow-2xl z-10 glow-plum">
            <div className="flex items-center justify-between border-b border-[#C6A36A]/15 pb-3 mb-4">
              <div className="flex items-center gap-2 text-[#C6A36A]">
                <InfoIcon size={18} />
                <span className="font-serif text-base font-semibold">
                  Export Chronicle Specification
                </span>
              </div>
              <button
                type="button"
                onClick={() => setExportNoticeDoc(null)}
                aria-label="Close notice"
                className="rounded-lg p-1 text-[#F1E7D2]/60 hover:text-[#C6A36A]"
              >
                <XIcon size={18} />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[#F1E7D2]/80">
              The export functionality for <span className="font-semibold text-[#DFC08A]">&ldquo;{exportNoticeDoc.title}&rdquo;</span> is currently a UI interaction prototype.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#F1E7D2]/60">
              In production, this module will compile the synthesized chronicle into formatted PDF and Markdown deliverables via QUILL Core. No mock download files are generated in this preview.
            </p>

            <div className="mt-5 flex justify-end">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setExportNoticeDoc(null)}
              >
                Understood
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

