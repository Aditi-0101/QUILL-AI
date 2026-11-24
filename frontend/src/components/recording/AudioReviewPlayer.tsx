"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { PlayIcon, PauseIcon, RotateCcwIcon, Volume2Icon } from "@/components/ui/Icons";

export interface AudioReviewPlayerProps {
  audioUrl: string;
  mimeType?: string;
  audioSize?: number;
  durationSeconds?: number;
  targetModeName?: string;
  className?: string;
}

const formatTime = (totalSeconds: number): string => {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "00:00";
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(mins)}:${pad(secs)}`;
};

const formatFileSize = (bytes: number): string => {
  if (!bytes || bytes === 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const AudioReviewPlayer: React.FC<AudioReviewPlayerProps> = ({
  audioUrl,
  mimeType = "audio/webm",
  audioSize = 0,
  durationSeconds = 0,
  targetModeName = "Scholar",
  className = "",
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState<number>(durationSeconds);
  const [progressPercent, setProgressPercent] = useState(0);

  // Determine true duration: prioritize finite audio.duration, fallback to recorded timer duration
  const effectiveDuration =
    Number.isFinite(audioDuration) && audioDuration > 0
      ? audioDuration
      : Math.max(durationSeconds, 1);

  // Clean up audio element on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      const dur = audioRef.current.duration;
      if (Number.isFinite(dur) && dur > 0) {
        setAudioDuration(dur);
      } else if (durationSeconds > 0) {
        setAudioDuration(durationSeconds);
      }
    }
    setCurrentTime(0);
    setProgressPercent(0);
  }, [durationSeconds]);

  const handleTimeUpdate = useCallback(() => {
    if (!audioRef.current) return;
    const curr = audioRef.current.currentTime;
    setCurrentTime(curr);

    const dur =
      Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0
        ? audioRef.current.duration
        : effectiveDuration;

    if (dur > 0) {
      const pct = Math.min(100, Math.max(0, (curr / dur) * 100));
      setProgressPercent(pct);
    }
  }, [effectiveDuration]);

  const handlePlay = useCallback(() => {
    setIsPlaying(true);
  }, []);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setProgressPercent(100);
    setCurrentTime(effectiveDuration);
  }, [effectiveDuration]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      if (audioRef.current.ended || currentTime >= effectiveDuration) {
        audioRef.current.currentTime = 0;
        setCurrentTime(0);
        setProgressPercent(0);
      }
      audioRef.current.play().catch(() => {});
    }
  };

  const handleReplay = () => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    setCurrentTime(0);
    setProgressPercent(0);
    audioRef.current.play().catch(() => {});
  };

  const handleScrubberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
      if (effectiveDuration > 0) {
        setProgressPercent(Math.min(100, Math.max(0, (newTime / effectiveDuration) * 100)));
      }
    }
  };

  return (
    <div
      className={`w-full max-w-xl mx-auto rounded-2xl border border-[#C6A36A]/30 bg-[#171522]/90 p-4 sm:p-5 shadow-2xl backdrop-blur-md animate-fadeIn ${className}`}
      aria-label="Recorded Audio Review Player"
    >
      {/* Hidden HTML5 Audio element driving accurate browser playback events */}
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlay={handlePlay}
        onPause={handlePause}
        onEnded={handleEnded}
      />

      {/* Top Meta Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-[#C6A36A]/15 text-xs font-mono">
        <div className="flex items-center gap-2 text-[#DFC08A]">
          <Volume2Icon size={16} className="text-[#C6A36A]" />
          <span className="font-semibold tracking-wide">Captured Audio Review</span>
        </div>
        <div className="flex items-center gap-2 text-[#F1E7D2]/50 text-[11px]">
          <span>{mimeType.split(";")[0]}</span>
          <span>•</span>
          <span>{formatFileSize(audioSize)}</span>
        </div>
      </div>

      {/* Custom Progress Scrubber Bar */}
      <div className="mt-4 mb-2">
        <div className="relative flex items-center group py-1">
          {/* Background track */}
          <div className="h-2 w-full rounded-full bg-[#30253D]/80 border border-[#C6A36A]/20 overflow-hidden relative">
            {/* Active playback progress fill */}
            <div
              className="h-full bg-gradient-to-r from-[#C6A36A] via-[#DFC08A] to-[#F3E5C8] transition-[width] duration-75 ease-out rounded-full shadow-sm"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Accessible HTML Range Input Overlay */}
          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={0.05}
            value={currentTime}
            onChange={handleScrubberChange}
            aria-label="Audio playback seek scrubber"
            aria-valuemin={0}
            aria-valuemax={effectiveDuration}
            aria-valuenow={currentTime}
            aria-valuetext={`${formatTime(currentTime)} of ${formatTime(effectiveDuration)}`}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        {/* Time stamps */}
        <div className="flex items-center justify-between text-[11px] font-mono text-[#F1E7D2]/60 mt-1">
          <span className="text-[#DFC08A]">{formatTime(currentTime)}</span>
          <span>{formatTime(effectiveDuration)}</span>
        </div>
      </div>

      {/* Controls & Mode Routing Footer */}
      <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#C6A36A]/15">
        <div className="flex items-center gap-3">
          {/* Main Play/Pause Button */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause audio review playback" : "Play audio review playback"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#C6A36A] via-[#DFC08A] to-[#F3E5C8] text-[#171522] shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer focus-enchanted"
          >
            {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} className="ml-0.5" />}
          </button>

          {/* Replay Button */}
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay audio from start"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#30253D]/60 text-[#F1E7D2]/70 hover:text-[#F1E7D2] hover:bg-[#30253D] transition-colors cursor-pointer focus-enchanted"
          >
            <RotateCcwIcon size={14} />
          </button>

          <span className="text-xs font-mono text-[#F1E7D2]/70">
            {isPlaying ? "Playing..." : progressPercent >= 100 ? "Finished" : "Paused"}
          </span>
        </div>

        <div className="text-right">
          <div className="text-[10px] text-[#F1E7D2]/40 font-mono">Target Mind</div>
          <div className="text-xs font-serif text-[#DFC08A] font-medium">{targetModeName}</div>
        </div>
      </div>
    </div>
  );
};
