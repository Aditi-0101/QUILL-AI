"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { AudioWaveform } from "@/components/recording/AudioWaveform";
import { AudioReviewPlayer } from "@/components/recording/AudioReviewPlayer";
import { TranscriptionPanel } from "@/components/recording/TranscriptionPanel";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  MicIcon,
  PlayIcon,
  PauseIcon,
  SquareIcon,
  RotateCcwIcon,
  SparklesIcon,
  CheckIcon,
  Volume2Icon,
  ClockIcon,
  AlertCircleIcon,
  XIcon,
} from "@/components/ui/Icons";
import { AiModeId } from "@/types/dashboard";
import {
  ErrorRecoveryAction,
  SupportedLanguage,
  TranscribeResponse,
  TranscriptionProcessStatus,
} from "@/types/transcription";
import { apiService } from "@/services/api";

export type RecordingWidgetState = "idle" | "recording" | "paused" | "stopped";

export interface RecordingWidgetProps {
  selectedMode?: AiModeId;
  onSelectMode?: (mode: AiModeId) => void;
  onSessionComplete?: (durationSeconds: number, targetMode: AiModeId, audioBlob?: Blob) => void;
  onTranscriptionComplete?: (transcript: TranscribeResponse, modeId: AiModeId) => void;
  className?: string;
}

const TARGET_MODES: { id: AiModeId; name: string; label: string }[] = [
  { id: "rita", name: "Rita", label: "Interview" },
  { id: "hermione", name: "Hermione", label: "Scholar" },
  { id: "lockhart", name: "Lockhart", label: "Creative" },
  { id: "arthur", name: "Arthur", label: "Council" },
  { id: "mcgonagall", name: "McGonagall", label: "Editorial" },
  { id: "dumbledore", name: "Dumbledore", label: "Knowledge" },
];

/**
 * Detects the highest quality supported audio recording MIME type across modern browsers.
 */
const getSupportedMimeType = (): string => {
  if (typeof window === "undefined" || typeof window.MediaRecorder === "undefined") {
    return "";
  }
  const candidateTypes = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const type of candidateTypes) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
};

const formatFileSize = (bytes: number): string => {
  if (!bytes || bytes === 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const RecordingWidget: React.FC<RecordingWidgetProps> = ({
  selectedMode: controlledMode,
  onSelectMode,
  onSessionComplete,
  onTranscriptionComplete,
  className = "",
}) => {
  const [state, setState] = useState<RecordingWidgetState>("idle");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [internalMode, setInternalMode] = useState<AiModeId>("lockhart");

  // Single source of truth: use controlled prop when provided, fallback to internal state
  const activeMode = controlledMode ?? internalMode;

  // Real Audio Recording State
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [audioSize, setAudioSize] = useState<number>(0);
  const [negotiatedMimeType, setNegotiatedMimeType] = useState<string>("");
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);

  // Speech-to-Text Transcription State (Phase 8.3B single source of truth)
  const [transcriptionStatus, setTranscriptionStatus] = useState<TranscriptionProcessStatus>("idle");
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>("auto");
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscribeResponse | null>(null);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<ErrorRecoveryAction>("retry_transcription");

  // Concurrency, Invalidation & Session Generation Refs
  const sessionTokenRef = useRef<symbol>(Symbol("initial-session"));
  const activeControllerRef = useRef<AbortController | null>(null);
  const isSubmittingRef = useRef<boolean>(false);

  // Refs for audio hardware streams & recorder
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleModeChange = (modeId: AiModeId) => {
    if (onSelectMode) {
      onSelectMode(modeId);
    } else {
      setInternalMode(modeId);
    }
  };

  // Safely stop and release all hardware microphone tracks
  const releaseMicrophoneTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Track stop fallback
        }
      });
      streamRef.current = null;
    }
    setAudioStream(null);
  }, []);

  // Revoke any existing object URL to prevent memory leaks
  const cleanupRecordedUrl = useCallback(() => {
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
  }, [recordedUrl]);

  // Safely invalidates active session, requests abort of in-flight network requests, and resets transcription state
  const invalidateTranscriptionSession = useCallback(() => {
    sessionTokenRef.current = Symbol("new-session");
    if (activeControllerRef.current) {
      try {
        activeControllerRef.current.abort();
      } catch {
        // Abort fallback
      }
      activeControllerRef.current = null;
    }
    isSubmittingRef.current = false;
    setTranscriptionStatus("idle");
    setRecordingId(null);
    setTranscript(null);
    setTranscriptionError(null);
    setErrorAction("retry_transcription");
  }, []);

  // Synchronized Recording Timer loop
  useEffect(() => {
    if (state === "recording") {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [state]);

  // Real Browser Microphone Recording — Start
  const handleStart = useCallback(async () => {
    // 0. Invalidate any in-flight transcription session and reset state
    invalidateTranscriptionSession();

    // 1. Reset previous recording session artifacts
    cleanupRecordedUrl();
    setRecordedBlob(null);
    setAudioSize(0);
    audioChunksRef.current = [];
    setElapsedSeconds(0);
    setErrorMessage(null);

    // 2. Verify mediaDevices support
    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorMessage(
        "Audio recording is not supported in this browser environment (navigator.mediaDevices is unavailable)."
      );
      return;
    }

    // 3. Request user microphone permission and establish MediaRecorder
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setAudioStream(stream);

      const detectedMimeType = getSupportedMimeType();
      const recorderOptions: MediaRecorderOptions = detectedMimeType
        ? { mimeType: detectedMimeType }
        : {};

      const recorder = new MediaRecorder(stream, recorderOptions);
      mediaRecorderRef.current = recorder;
      setNegotiatedMimeType(recorder.mimeType || detectedMimeType || "audio/webm");

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalType = recorder.mimeType || detectedMimeType || "audio/webm";
        const finalBlob = new Blob(audioChunksRef.current, { type: finalType });
        setRecordedBlob(finalBlob);
        setAudioSize(finalBlob.size);
        const url = URL.createObjectURL(finalBlob);
        setRecordedUrl(url);
      };

      recorder.onerror = () => {
        setErrorMessage("An unexpected hardware or encoding error occurred during recording.");
      };

      // Collect audio chunks every 250ms for consistent data aggregation
      recorder.start(250);
      setState("recording");
    } catch (err: unknown) {
      if (err instanceof DOMException) {
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setErrorMessage(
            "Microphone access was denied. Please allow microphone permissions in your browser address bar to record."
          );
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          setErrorMessage(
            "No microphone input device detected. Please connect a microphone to your system."
          );
        } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
          setErrorMessage(
            "Microphone is currently in use by another application or unavailable."
          );
        } else {
          setErrorMessage(`Microphone error (${err.name}): ${err.message}`);
        }
      } else {
        setErrorMessage("Could not initialize microphone. Please check system permissions.");
      }
      setState("idle");
      releaseMicrophoneTracks();
    }
  }, [cleanupRecordedUrl, invalidateTranscriptionSession, releaseMicrophoneTracks]);

  // Pause real recording session
  const handlePause = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      try {
        mediaRecorderRef.current.pause();
      } catch {
        // Fallback if pause fails
      }
    }
    setState("paused");
  }, []);

  // Resume real recording session
  const handleResume = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "paused") {
      try {
        mediaRecorderRef.current.resume();
      } catch {
        // Fallback if resume fails
      }
    }
    setState("recording");
  }, []);

  // Stop real recording session and release microphone hardware
  const handleStop = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Fallback if stop fails
      }
    }
    // Release hardware microphone tracks immediately
    releaseMicrophoneTracks();
    setState("stopped");
    onSessionComplete?.(elapsedSeconds, activeMode, recordedBlob ?? undefined);
  }, [activeMode, elapsedSeconds, onSessionComplete, recordedBlob, releaseMicrophoneTracks]);

  // Discard recording session, release hardware, and reset state
  const handleDiscard = useCallback(() => {
    // Invalidate active transcription session and request abort
    invalidateTranscriptionSession();

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Fallback
      }
    }
    releaseMicrophoneTracks();
    cleanupRecordedUrl();
    audioChunksRef.current = [];
    setRecordedBlob(null);
    setAudioSize(0);
    setElapsedSeconds(0);
    setErrorMessage(null);
    setState("idle");
  }, [cleanupRecordedUrl, invalidateTranscriptionSession, releaseMicrophoneTracks]);

  // Speech-to-Text Transcription Execution with Session Guarding & Cancellation
  const handleExecuteTranscription = useCallback(
    async (targetLanguage?: SupportedLanguage) => {
      // 1. Prevent concurrent clicks synchronously
      if (isSubmittingRef.current) {
        return;
      }
      if (!recordedBlob) {
        return;
      }

      isSubmittingRef.current = true;
      const currentToken = sessionTokenRef.current;
      const controller = new AbortController();
      activeControllerRef.current = controller;
      const signal = controller.signal;

      const lang = targetLanguage || selectedLanguage;

      // 2. Set loading state (guarded by session token)
      if (sessionTokenRef.current !== currentToken) return;
      setTranscriptionStatus(recordingId ? "transcribing" : "uploading");
      setTranscriptionError(null);

      try {
        let activeRecId = recordingId;

        // Phase 1: Upload (reused if recordingId already retained from prior upload)
        if (!activeRecId) {
          const uploadRes = await apiService.uploadRecording(
            recordedBlob,
            {
              modeId: activeMode,
              durationSeconds: elapsedSeconds,
              mimeType: negotiatedMimeType,
            },
            signal
          );

          // Check token after await upload
          if (sessionTokenRef.current !== currentToken) return;
          activeRecId = uploadRes.recording_id;
          setRecordingId(activeRecId);
        }

        // Phase 2: Transcribe
        if (sessionTokenRef.current !== currentToken) return;
        setTranscriptionStatus("transcribing");

        const transRes = await apiService.transcribeRecording(
          {
            recordingId: activeRecId,
            language: lang,
            modeId: activeMode,
          },
          signal
        );

        // Check token after await transcribe
        if (sessionTokenRef.current !== currentToken) return;
        setTranscript(transRes);
        setTranscriptionStatus("success");
        setTranscriptionError(null);

        // Optional callback for Phase 8.3C
        onTranscriptionComplete?.(transRes, activeMode);
      } catch (err: unknown) {
        // Guard in catch block
        if (sessionTokenRef.current !== currentToken) return;

        if (err instanceof Error && err.name === "AbortError") {
          // Expected cancellation; suppress error message
          return;
        }

        const classified = apiService.classifyError(err, Boolean(recordingId));
        setTranscriptionError(classified.message);
        setErrorAction(classified.action);
        setTranscriptionStatus(recordingId ? "transcription_error" : "upload_error");
      } finally {
        // Guard in finally block: only active controller releases its lock
        if (sessionTokenRef.current === currentToken) {
          if (activeControllerRef.current === controller) {
            activeControllerRef.current = null;
          }
          isSubmittingRef.current = false;
        }
      }
    },
    [
      activeMode,
      elapsedSeconds,
      negotiatedMimeType,
      onTranscriptionComplete,
      recordedBlob,
      recordingId,
      selectedLanguage,
    ]
  );

  // Component unmount lifecycle cleanup
  useEffect(() => {
    return () => {
      invalidateTranscriptionSession();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            // ignore
          }
        });
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [invalidateTranscriptionSession]);

  // Global keyboard shortcut handler: Space to toggle, Escape to discard/reset
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if (isEditable) {
        return;
      }

      // Handle Escape: discard/reset recording if currently active, paused, or stopped
      if (e.key === "Escape" || e.code === "Escape") {
        if (state !== "idle") {
          e.preventDefault();
          handleDiscard();
        }
        return;
      }

      // Handle Space: toggle recording state only when NOT focused on a button or interactive element
      if (e.code === "Space" || e.key === " ") {
        if (target?.tagName === "BUTTON" || target?.closest("button")) {
          // Allow native button activation via Space
          return;
        }

        e.preventDefault();
        if (state === "idle" || state === "stopped") {
          handleStart();
        } else if (state === "recording") {
          handlePause();
        } else if (state === "paused") {
          handleResume();
        }
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [state, handleDiscard, handlePause, handleResume, handleStart]);

  const formatTime = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${pad(mins)}:${pad(secs)}`;
  };

  return (
    <div
      tabIndex={0}
      aria-label="Real Microphone Recording Studio Controller"
      className={`relative overflow-hidden rounded-3xl border border-[#C6A36A]/25 bg-gradient-to-b from-[#241D30]/95 via-[#1E1A2B]/90 to-[#171522] p-6 sm:p-8 shadow-2xl backdrop-blur-md focus-enchanted select-none ${className}`}
    >
      {/* Background ambient lighting */}
      <div
        className={`pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-64 w-64 rounded-full blur-3xl transition-all duration-500 ${state === "recording"
          ? "bg-[#E05252]/20"
          : state === "paused"
            ? "bg-[#E5A84B]/15"
            : "bg-[#C6A36A]/10"
          }`}
        aria-hidden="true"
      />

      {/* Hardware / Permission Error Notice */}
      {errorMessage && (
        <div
          role="alert"
          className="relative z-20 mb-6 flex items-start gap-3 rounded-xl border border-[#E05252]/40 bg-[#E05252]/10 p-4 text-[#F1E7D2] shadow-lg animate-fadeIn"
        >
          <AlertCircleIcon size={20} className="text-[#E05252] shrink-0 mt-0.5" />
          <div className="flex-1 text-xs sm:text-sm leading-relaxed">
            <p className="font-semibold text-[#E05252]">Microphone Access Notice</p>
            <p className="mt-0.5 text-[#F1E7D2]/80">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error notice"
            className="text-[#F1E7D2]/50 hover:text-[#F1E7D2] transition-colors p-1"
          >
            <XIcon size={16} />
          </button>
        </div>
      )}

      {/* Top Header: Title, Status Badge & Real Hardware Recording Indicator */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#C6A36A]/15 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs uppercase tracking-[0.3em] font-medium text-[#C6A36A]">
              RECORDING STUDIO
            </span>
            {state === "idle" && (
              <Badge variant="muted" size="sm">
                Standby • Ready
              </Badge>
            )}
            {state === "recording" && (
              <Badge variant="recording" size="sm" dot pulse>
                Live Recording
              </Badge>
            )}
            {state === "paused" && (
              <Badge variant="paused" size="sm" dot>
                Session Paused
              </Badge>
            )}
            {state === "stopped" && (
              <Badge variant="active" size="sm" dot icon={<CheckIcon size={12} />}>
                Audio Captured
              </Badge>
            )}
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl text-[#F1E7D2]">
            Voice Capture Sanctum
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#F1E7D2]/60">
            Let spoken thoughts flow into raw transcript streams, ready for AI synthesis.
          </p>
        </div>

        {/* Real Hardware Recording Indicator */}
        <div className="flex flex-col sm:items-end">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#171522]/90 border border-[#C6A36A]/30 text-[11px] text-[#DFC08A] font-mono shadow-sm">
            <span
              className={`inline-block h-2 w-2 rounded-full ${state === "recording"
                ? "bg-[#E05252] animate-ping"
                : state === "paused"
                  ? "bg-[#E5A84B]"
                  : state === "stopped"
                    ? "bg-[#50B98A]"
                    : "bg-[#C6A36A]"
                }`}
            />
            <span>Live Microphone Recording • MediaRecorder API</span>
          </div>
          <span className="mt-1 text-[10px] text-[#F1E7D2]/40 font-mono">
            {state === "idle"
              ? "Microphone is requested only upon clicking Start"
              : state === "recording"
                ? "Capturing local audio stream in browser memory"
                : state === "paused"
                  ? "Hardware stream paused • Ready to resume"
                  : "Hardware stream released • Audio cached locally"}
          </span>
        </div>
      </div>

      {/* Centerpiece: Audio Waveform Visualizer & Dynamic Timer */}
      <div className="relative z-10 py-8 flex flex-col items-center justify-center">
        {/* Dynamic Timer Display */}
        <div className="flex items-center gap-2.5 mb-4">
          <ClockIcon size={18} className="text-[#C6A36A]" />
          <span
            aria-live="polite"
            className="font-mono text-3xl sm:text-4xl font-bold tracking-widest text-[#F1E7D2]"
          >
            {formatTime(elapsedSeconds)}
          </span>
          <span className="text-xs font-mono text-[#F1E7D2]/40">
            / 10:00 limit
          </span>
        </div>

        {/* 32-Bar Audio Waveform Visualizer */}
        <div className="w-full max-w-xl mx-auto rounded-2xl bg-[#171522]/70 border border-[#C6A36A]/15 px-4 py-3 shadow-inner">
          <AudioWaveform state={state} mediaStream={audioStream} barCount={32} />
        </div>

        {/* Audio Review Player when Recording is Stopped and Blob is Available */}
        {state === "stopped" && recordedUrl && (
          <AudioReviewPlayer
            key={recordedUrl}
            audioUrl={recordedUrl}
            mimeType={negotiatedMimeType}
            audioSize={audioSize}
            durationSeconds={elapsedSeconds}
            targetModeName={TARGET_MODES.find((m) => m.id === activeMode)?.name}
            className="mt-6"
          />
        )}

        {/* Speech-to-Text Transcription Hub */}
        {state === "stopped" && recordedBlob && (
          <TranscriptionPanel
            status={transcriptionStatus}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={setSelectedLanguage}
            onTranscribe={() => handleExecuteTranscription(selectedLanguage)}
            onRetryUpload={() => handleExecuteTranscription(selectedLanguage)}
            onRetryTranscription={() => handleExecuteTranscription(selectedLanguage)}
            onRecordAgain={handleDiscard}
            transcript={transcript}
            errorMessage={transcriptionError}
            errorAction={errorAction}
            recordingId={recordingId}
            className="mt-4"
          />
        )}

        {/* Mode Selector Pill Row */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-[#F1E7D2]/50 font-mono mr-1">
            Route to Mind:
          </span>
          {TARGET_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              disabled={state === "recording"}
              onClick={() => handleModeChange(mode.id)}
              className={`px-3 py-1 text-xs rounded-full border transition-all duration-200 cursor-pointer focus-enchanted disabled:opacity-50 disabled:cursor-not-allowed ${activeMode === mode.id
                ? "bg-[#C6A36A]/20 text-[#DFC08A] border-[#C6A36A] font-medium shadow-sm glow-gold-sm"
                : "bg-[#30253D]/50 text-[#F1E7D2]/60 border-white/5 hover:bg-[#30253D] hover:text-[#F1E7D2]"
                }`}
            >
              {mode.name} • <span className="opacity-75">{mode.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Controls Bar: Centerpiece Circular Mic Button & Secondary Actions */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6 pt-4 border-t border-[#C6A36A]/15">
        {/* Left: Input Indicator */}
        <div className="flex items-center gap-2 text-xs text-[#F1E7D2]/60 font-mono">
          <Volume2Icon size={16} className="text-[#C6A36A]" />
          <span>
            {state === "recording"
              ? `Channel: Microphone (${negotiatedMimeType.split(";")[0] || "audio/webm"})`
              : state === "paused"
                ? "Channel: Microphone (Paused)"
                : state === "stopped"
                  ? `Channel: Stored Blob (${formatFileSize(audioSize)})`
                  : "Channel: Browser Microphone (Standby)"}
          </span>
        </div>

        {/* Center: Main Primary Interactive Control Ring */}
        <div className="flex items-center gap-4">
          {/* Pause / Resume Button (when active) */}
          {(state === "recording" || state === "paused") && (
            <Button
              variant="secondary"
              size="icon"
              aria-label={state === "recording" ? "Pause recording" : "Resume recording"}
              onClick={state === "recording" ? handlePause : handleResume}
              className="h-12 w-12 rounded-full"
            >
              {state === "recording" ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
            </Button>
          )}

          {/* Main Circular Mic Button */}
          <div className="relative">
            {state === "recording" && (
              <span
                className="absolute -inset-2 rounded-full bg-[#E05252]/30 animate-ping opacity-75"
                aria-hidden="true"
              />
            )}
            <button
              type="button"
              onClick={() => {
                if (state === "idle" || state === "stopped") {
                  handleStart();
                } else if (state === "recording") {
                  handlePause();
                } else if (state === "paused") {
                  handleResume();
                }
              }}
              aria-label={
                state === "idle" || state === "stopped"
                  ? "Start microphone recording"
                  : state === "recording"
                    ? "Pause recording"
                    : "Resume recording"
              }
              className={`relative flex h-20 w-20 items-center justify-center rounded-full border-2 transition-all duration-300 shadow-2xl cursor-pointer focus-enchanted ${state === "recording"
                ? "bg-[#E05252] text-white border-white/60 shadow-[#E05252]/40 glow-recording"
                : state === "paused"
                  ? "bg-[#E5A84B] text-[#171522] border-[#F5BE6B] shadow-[#E5A84B]/30"
                  : "bg-gradient-to-tr from-[#C6A36A] via-[#DFC08A] to-[#F3E5C8] text-[#171522] border-[#F1E7D2]/60 hover:scale-105 shadow-[#C6A36A]/30 glow-gold"
                }`}
            >
              {state === "recording" ? (
                <MicIcon size={32} className="animate-pulse" />
              ) : state === "paused" ? (
                <PlayIcon size={30} />
              ) : (
                <MicIcon size={32} />
              )}
            </button>
          </div>

          {/* Stop / Complete Button */}
          {(state === "recording" || state === "paused") && (
            <Button
              variant="primary"
              size="icon"
              aria-label="Stop and finalize recording"
              onClick={handleStop}
              className="h-12 w-12 rounded-full"
            >
              <SquareIcon size={20} />
            </Button>
          )}
        </div>

        {/* Right: Discard / Reset Action */}
        <div className="flex items-center gap-3">
          {state !== "idle" && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcwIcon size={14} />}
              onClick={handleDiscard}
              className="text-[#F1E7D2]/60 hover:text-[#E05252]"
            >
              Discard
            </Button>
          )}

          {state === "stopped" && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<SparklesIcon size={14} />}
              onClick={handleDiscard}
            >
              Record Another
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
