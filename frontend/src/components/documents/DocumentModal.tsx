"use client";

import React, { useEffect } from "react";
import { DocumentItem } from "@/types/dashboard";
import { XIcon, DownloadIcon, SparklesIcon, FileTextIcon, MicIcon } from "@/components/ui/Icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export interface DocumentModalProps {
  document: DocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onExport: (doc: DocumentItem) => void;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({
  document: doc,
  isOpen,
  onClose,
  onExport,
}) => {
  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !doc) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity animate-in fade-in-0"
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#C6A36A]/35 bg-gradient-to-b from-[#241D30] via-[#1E1A2B] to-[#171522] p-6 sm:p-8 text-[#F1E7D2] shadow-2xl z-10 animate-in fade-in-0 zoom-in-95 duration-200 glow-plum">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#C6A36A]/15 pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge variant="gold" size="sm" icon={<SparklesIcon size={12} />}>
                {doc.modeName} • {doc.category}
              </Badge>
              {doc.isDemoSample && (
                <Badge variant="muted" size="sm">
                  Demo Chronicle
                </Badge>
              )}
            </div>
            <h2 id="doc-modal-title" className="font-serif text-2xl sm:text-3xl font-normal text-[#F1E7D2]">
              {doc.title}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#F1E7D2]/50 font-mono">
              <span>Duration: {doc.durationFormatted}</span>
              <span>•</span>
              <span>Word Count: {doc.wordCount.toLocaleString()}</span>
              <span>•</span>
              <span>Created: {doc.createdAt}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close document preview"
            className="rounded-xl p-2 text-[#F1E7D2]/60 hover:bg-[#30253D] hover:text-[#C6A36A] border border-transparent hover:border-[#C6A36A]/20 transition-all cursor-pointer focus-enchanted"
          >
            <XIcon size={20} />
          </button>
        </div>

        {/* Content Body: Split View (Synthesized Chronicle & Raw Transcript) */}
        <div className="my-6 space-y-6">
          {/* Synthesized Output */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-mono uppercase tracking-wider text-[#C6A36A] flex items-center gap-1.5">
                <FileTextIcon size={14} className="text-[#C6A36A]" />
                <span>Synthesized Chronicle</span>
              </span>
              <span className="text-[10px] text-[#DFC08A] font-mono">QUILL AI Core Scribe</span>
            </div>
            <div className="rounded-2xl bg-[#30253D]/40 border border-[#C6A36A]/25 p-5 text-sm font-sans leading-relaxed text-[#F1E7D2]/90 whitespace-pre-wrap shadow-inner">
              {doc.synthesizedContent || doc.excerpt}
            </div>
          </div>

          {/* Raw Speech Transcript */}
          {doc.sampleTranscript && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-mono uppercase tracking-wider text-[#F1E7D2]/60 flex items-center gap-1.5">
                  <MicIcon size={14} className="text-[#C6A36A]" />
                  <span>Original Audio Transcript</span>
                </span>
                <span className="text-[10px] text-[#F1E7D2]/40 font-mono">Unedited Speech Stream</span>
              </div>
              <div className="rounded-xl bg-[#171522]/90 border border-white/5 p-4 text-xs font-mono leading-relaxed text-[#F1E7D2]/70 italic whitespace-pre-wrap">
                &ldquo;{doc.sampleTranscript}&rdquo;
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-5 border-t border-[#C6A36A]/15 flex items-center justify-between">
          <span className="text-xs text-[#F1E7D2]/40 font-mono">
            Press <kbd className="px-1.5 py-0.5 rounded bg-[#30253D] text-[#C6A36A]">Esc</kbd> to close
          </span>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<DownloadIcon size={14} />}
              onClick={() => onExport(doc)}
            >
              Export Chronicle
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

