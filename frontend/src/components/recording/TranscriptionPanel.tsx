"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  SparklesIcon,
  CheckIcon,
  RotateCcwIcon,
  AlertCircleIcon,
  ClockIcon,
  FileTextIcon,
  MicIcon,
} from "@/components/ui/Icons";
import {
  ErrorRecoveryAction,
  SupportedLanguage,
  TranscribeResponse,
  TranscriptionProcessStatus,
} from "@/types/transcription";

export interface TranscriptionPanelProps {
  status: TranscriptionProcessStatus;
  selectedLanguage: SupportedLanguage;
  onSelectLanguage: (lang: SupportedLanguage) => void;
  onTranscribe: () => void;
  onRetryUpload: () => void;
  onRetryTranscription: () => void;
  onRecordAgain: () => void;
  transcript: TranscribeResponse | null;
  errorMessage: string | null;
  errorAction?: ErrorRecoveryAction;
  recordingId?: string | null;
  className?: string;
}

const LANGUAGE_OPTIONS: { id: SupportedLanguage; label: string; subLabel: string }[] = [
  { id: "auto", label: "Auto Detect", subLabel: "Whisper Default" },
  { id: "en", label: "English", subLabel: "en" },
  { id: "hi", label: "Hindi", subLabel: "hi (हिन्दी)" },
];

export const TranscriptionPanel: React.FC<TranscriptionPanelProps> = ({
  status,
  selectedLanguage,
  onSelectLanguage,
  onTranscribe,
  onRetryUpload,
  onRetryTranscription,
  onRecordAgain,
  transcript,
  errorMessage,
  errorAction = "retry_transcription",
  recordingId,
  className = "",
}) => {
  const [copied, setCopied] = useState(false);

  const isBusy = status === "uploading" || status === "transcribing";

  const handleCopy = async () => {
    if (!transcript?.text) return;
    try {
      await navigator.clipboard.writeText(transcript.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write fallback
    }
  };

  return (
    <div
      className={`w-full max-w-xl mx-auto rounded-2xl border border-[#C6A36A]/25 bg-gradient-to-b from-[#241D30]/90 to-[#171522]/95 p-4 sm:p-5 shadow-2xl backdrop-blur-md animate-fadeIn select-none ${className}`}
      aria-label="Speech-to-Text Transcription Hub"
    >
      {/* Top Header: Title & Process Badge */}
      <div className="flex items-center justify-between pb-3 border-b border-[#C6A36A]/15">
        <div className="flex items-center gap-2">
          <SparklesIcon size={16} className="text-[#C6A36A]" />
          <span className="font-serif text-sm font-semibold text-[#F1E7D2] tracking-wide">
            Speech-to-Text Sanctum
          </span>
        </div>

        <div className="flex items-center gap-2">
          {status === "idle" && (
            <Badge variant="muted" size="sm">
              Ready to Transcribe
            </Badge>
          )}
          {status === "uploading" && (
            <Badge variant="recording" size="sm" dot pulse>
              Uploading Audio...
            </Badge>
          )}
          {status === "transcribing" && (
            <Badge variant="paused" size="sm" dot pulse>
              Whisper Transcribing...
            </Badge>
          )}
          {status === "success" && (
            <Badge variant="active" size="sm" dot icon={<CheckIcon size={12} />}>
              Completed
            </Badge>
          )}
          {(status === "upload_error" || status === "transcription_error") && (
            <Badge variant="muted" size="sm" className="border-[#E05252]/40 text-[#F27272]">
              Action Required
            </Badge>
          )}
        </div>
      </div>

      {/* Language Selection Row (Active when not yet transcribed) */}
      {status !== "success" && (
        <div className="mt-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono text-[#F1E7D2]/60 uppercase tracking-wider">
              Transcription Language
            </span>
            <span className="text-[10px] font-mono text-[#DFC08A]/60">OpenAI Whisper-1</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {LANGUAGE_OPTIONS.map((option) => {
              const isSelected = selectedLanguage === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => onSelectLanguage(option.id)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-200 cursor-pointer focus-enchanted disabled:opacity-40 disabled:cursor-not-allowed ${
                    isSelected
                      ? "bg-[#C6A36A]/20 text-[#DFC08A] border-[#C6A36A] font-medium shadow-sm glow-gold-sm"
                      : "bg-[#30253D]/40 text-[#F1E7D2]/65 border-white/5 hover:bg-[#30253D]/70 hover:text-[#F1E7D2]"
                  }`}
                >
                  <span className="text-xs font-sans font-medium">{option.label}</span>
                  <span className="text-[10px] font-mono opacity-60 mt-0.5">{option.subLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Error Alert Notice with Recovery Guidance & Actions */}
      {errorMessage && (status === "upload_error" || status === "transcription_error") && (
        <div
          role="alert"
          className="mt-3 mb-4 rounded-xl border border-[#E05252]/40 bg-[#E05252]/10 p-3.5 text-[#F1E7D2] shadow-lg animate-fadeIn"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircleIcon size={18} className="text-[#E05252] shrink-0 mt-0.5" />
            <div className="flex-1 text-xs leading-relaxed">
              <p className="font-semibold text-[#E05252]">
                {status === "upload_error" ? "Audio Upload Notice" : "Transcription Service Notice"}
              </p>
              <p className="mt-0.5 text-[#F1E7D2]/85">{errorMessage}</p>
            </div>
          </div>

          {/* Recovery Actions Bar */}
          <div className="mt-3 flex items-center justify-end gap-2 pt-2 border-t border-[#E05252]/20">
            {errorAction === "record_again" && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<MicIcon size={14} />}
                onClick={onRecordAgain}
              >
                Record Again
              </Button>
            )}

            {errorAction === "retry_upload" && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<RotateCcwIcon size={14} />}
                onClick={onRetryUpload}
              >
                Retry Upload
              </Button>
            )}

            {errorAction === "retry_transcription" && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<RotateCcwIcon size={14} />}
                onClick={onRetryTranscription}
              >
                Retry Transcription
              </Button>
            )}

            {errorAction === "review_settings" && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RotateCcwIcon size={14} />}
                onClick={onRecordAgain}
              >
                Reset & Review
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Primary Action Button (when not yet successfully transcribed) */}
      {status !== "success" && (
        <div className="mt-2">
          {status === "idle" && (
            <Button
              variant="primary"
              size="md"
              leftIcon={<SparklesIcon size={16} />}
              onClick={onTranscribe}
              className="w-full justify-center shadow-lg"
            >
              Transcribe Thought
            </Button>
          )}

          {status === "uploading" && (
            <Button variant="primary" size="md" isLoading disabled className="w-full justify-center">
              Uploading Audio to Sanctum...
            </Button>
          )}

          {status === "transcribing" && (
            <Button variant="primary" size="md" isLoading disabled className="w-full justify-center">
              Transcribing Speech with Whisper...
            </Button>
          )}
        </div>
      )}

      {/* Completed Transcript View Card */}
      {status === "success" && transcript && (
        <div className="mt-2 space-y-3 animate-fadeIn">
          {/* Metadata Badges Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#171522]/90 border border-[#C6A36A]/15 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[#DFC08A] bg-[#C6A36A]/15 px-2 py-0.5 rounded-md text-[11px] font-medium border border-[#C6A36A]/30">
                <FileTextIcon size={12} />
                {transcript.words_count} {transcript.words_count === 1 ? "word" : "words"}
              </span>

              <span className="inline-flex items-center gap-1 text-[#F1E7D2]/70 bg-[#30253D]/60 px-2 py-0.5 rounded-md text-[11px] border border-white/5">
                <ClockIcon size={12} />
                {transcript.duration_seconds.toFixed(1)}s
              </span>

              <span className="text-[#DFC08A] bg-[#30253D]/40 px-2 py-0.5 rounded-md text-[11px] uppercase border border-white/5">
                Lang: {transcript.language}
              </span>
            </div>

            {/* Copy Action Button */}
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy transcript text to clipboard"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium text-[#DFC08A] bg-[#30253D]/80 hover:bg-[#30253D] hover:text-[#F1E7D2] border border-[#C6A36A]/25 transition-all cursor-pointer focus-enchanted active:scale-95"
            >
              {copied ? (
                <>
                  <CheckIcon size={12} className="text-[#50B98A]" />
                  <span className="text-[#50B98A]">Copied!</span>
                </>
              ) : (
                <>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                  </svg>
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {/* Transcript Content Box */}
          <div className="rounded-xl border border-[#C6A36A]/20 bg-[#171522]/90 p-4 shadow-inner max-h-60 overflow-y-auto">
            <p className="font-serif text-[#F1E7D2] text-sm sm:text-base leading-relaxed whitespace-pre-wrap select-text">
              {transcript.text}
            </p>
          </div>

          {/* Phase 8.3C Staging Handoff Indicator */}
          <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-[#F1E7D2]/50">
            <span className="truncate">
              ID: <span className="text-[#DFC08A]/70">{recordingId || transcript.recording_id}</span>
            </span>

            <Badge variant="muted" size="sm" icon={<SparklesIcon size={12} />}>
              Transcript Staged for Mode Synthesis (Phase 8.3C)
            </Badge>
          </div>
        </div>
      )}
    </div>
  );
};
