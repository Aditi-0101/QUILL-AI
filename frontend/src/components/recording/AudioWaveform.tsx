"use client";

import React, { useEffect, useRef, useCallback } from "react";

export interface AudioWaveformProps {
  state: "idle" | "recording" | "paused" | "stopped";
  mediaStream?: MediaStream | null;
  barCount?: number;
  className?: string;
}

// Baseline symmetrical harmonic shape for 32 bars
const BASELINE_AMPLITUDES = [
  18, 24, 32, 45, 60, 75, 88, 95, 100, 92, 80, 68, 55, 42, 35, 28,
  28, 35, 42, 55, 68, 80, 92, 100, 95, 88, 75, 60, 45, 32, 24, 18,
];

const getStaticAmplitudes = (
  state: "idle" | "recording" | "paused" | "stopped",
  count: number
): number[] => {
  const slice = BASELINE_AMPLITUDES.slice(0, count);
  if (state === "paused") {
    return slice.map((v) => Math.max(15, v * 0.55));
  }
  if (state === "stopped") {
    return slice.map((v) => Math.max(12, v * 0.35));
  }
  // idle or initial standby baseline
  return slice.map((v) => Math.max(12, v * 0.2));
};

export const AudioWaveform: React.FC<AudioWaveformProps> = ({
  state,
  mediaStream = null,
  barCount = 32,
  className = "",
}) => {
  // Web Audio API refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Direct DOM references for 32 bars to avoid React re-renders during 60fps audio analysis
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Persistent ref storing the exact last rendered heights to preserve positions on pause and stop
  const lastRenderedHeightsRef = useRef<number[]>(
    getStaticAmplitudes("idle", barCount)
  );

  // Safe Web Audio node and context teardown
  const cleanupAudioNodes = useCallback(() => {
    if (animFrameIdRef.current !== null) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // node disconnect fallback
      }
      sourceNodeRef.current = null;
    }
    if (analyserNodeRef.current) {
      try {
        analyserNodeRef.current.disconnect();
      } catch {
        // analyser disconnect fallback
      }
      analyserNodeRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      try {
        audioContextRef.current.close().catch(() => { });
      } catch {
        // audioContext close fallback
      }
      audioContextRef.current = null;
    }
  }, []);

  // Web Audio real-time analyser and animation lifecycle
  useEffect(() => {
    // 1. Paused state: freeze animation loop, suspend AudioContext, and preserve exact last rendered heights
    if (state === "paused") {
      if (animFrameIdRef.current !== null) {
        cancelAnimationFrame(animFrameIdRef.current);
        animFrameIdRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state === "running") {
        try {
          audioContextRef.current.suspend().catch(() => { });
        } catch {
          // suspend fallback
        }
      }
      // Strictly preserve the last active rendered heights without resetting to standby baseline
      barRefs.current.forEach((bar, idx) => {
        if (bar && lastRenderedHeightsRef.current[idx] !== undefined) {
          bar.style.height = `${Math.round(lastRenderedHeightsRef.current[idx])}%`;
        }
      });
      return;
    }

    // 2. Stopped state: finalize analysis, release nodes, and preserve captured shape in calm completed posture
    if (state === "stopped") {
      cleanupAudioNodes();
      barRefs.current.forEach((bar, idx) => {
        if (bar && lastRenderedHeightsRef.current[idx] !== undefined) {
          // Keep the actual captured speech shape, gently scaled to completed calm posture
          const calmHeight = Math.max(12, Math.min(80, lastRenderedHeightsRef.current[idx] * 0.85));
          bar.style.height = `${Math.round(calmHeight)}%`;
        }
      });
      return;
    }

    // 3. Idle state or no stream: reset to subtle standby baseline
    if (state === "idle" || !mediaStream) {
      cleanupAudioNodes();
      const idleHeights = getStaticAmplitudes("idle", barCount);
      lastRenderedHeightsRef.current = [...idleHeights];
      barRefs.current.forEach((bar, idx) => {
        if (bar && idleHeights[idx] !== undefined) {
          bar.style.height = `${Math.round(idleHeights[idx])}%`;
        }
      });
      return;
    }

    // 4. Active Recording state: connect to MediaStream (or resume) and start real-time frequency analysis
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextClass) {
      return;
    }

    let audioCtx = audioContextRef.current;
    if (!audioCtx || audioCtx.state === "closed") {
      try {
        audioCtx = new AudioContextClass();
        audioContextRef.current = audioCtx;
      } catch {
        return;
      }
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => { });
    }

    try {
      // Reuse existing source and analyser nodes on resume; create only if not already connected
      let analyserNode = analyserNodeRef.current;
      if (!sourceNodeRef.current || !analyserNode) {
        const sourceNode = audioCtx.createMediaStreamSource(mediaStream);
        sourceNodeRef.current = sourceNode;

        analyserNode = audioCtx.createAnalyser();
        analyserNode.fftSize = 128; // 64 frequency bins
        analyserNode.smoothingTimeConstant = 0.75;
        analyserNodeRef.current = analyserNode;

        // Connect source to analyser only (never connect to destination to avoid acoustic feedback)
        sourceNode.connect(analyserNode);
      }

      const bufferLength = analyserNode.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      const baselineSlice = BASELINE_AMPLITUDES.slice(0, barCount);

      const updateWaveform = () => {
        if (!analyserNodeRef.current || state !== "recording") {
          return;
        }

        analyserNodeRef.current.getByteFrequencyData(dataArray);

        // Compute overall volume energy (0.0 to 1.0)
        let totalEnergy = 0;
        for (let j = 0; j < bufferLength; j++) {
          totalEnergy += dataArray[j];
        }
        const averageVolume = totalEnergy / (bufferLength * 255);

        if (prefersReducedMotion) {
          // Accessible reduced motion mode: gentle breathing pulse without rapid bar fluctuations
          const calmHeight = Math.min(65, Math.max(15, averageVolume * 55 + 20));
          barRefs.current.forEach((bar, idx) => {
            if (bar) {
              lastRenderedHeightsRef.current[idx] = calmHeight;
              bar.style.height = `${Math.round(calmHeight)}%`;
            }
          });
        } else {
          // Standard full-fidelity real-time visualization across 32 bars
          for (let i = 0; i < barCount; i++) {
            const bar = barRefs.current[i];
            if (!bar) continue;

            // Symmetrical mapping: vocal energy centered in the middle of the 32 bars
            const centerDist = Math.abs(i - (barCount - 1) / 2);
            // Lower vocal frequencies (100Hz–2000Hz) mapped to the center bars, harmonics to outer bars
            const binIndex = Math.min(
              bufferLength - 1,
              Math.max(1, Math.floor(((barCount / 2) - centerDist) * (bufferLength / barCount) * 1.5))
            );

            const binEnergy = dataArray[binIndex] / 255;
            const baseHeight = baselineSlice[i] || 25;

            // Dynamic height: floor at 12%, baseline proportion, vocal frequency reactivity, and volume boost
            const dynamicHeight = Math.min(
              100,
              Math.max(12, (baseHeight * 0.22) + (binEnergy * 65) + (averageVolume * 30))
            );

            // Store in persistent ref for pause & stop state preservation
            lastRenderedHeightsRef.current[i] = dynamicHeight;
            bar.style.height = `${Math.round(dynamicHeight)}%`;
          }
        }

        animFrameIdRef.current = requestAnimationFrame(updateWaveform);
      };

      animFrameIdRef.current = requestAnimationFrame(updateWaveform);
    } catch {
      // Gracefully catch any Web Audio initialization errors without disrupting UI
    }

    return () => {
      if (animFrameIdRef.current !== null) {
        cancelAnimationFrame(animFrameIdRef.current);
        animFrameIdRef.current = null;
      }
    };
  }, [state, mediaStream, barCount, cleanupAudioNodes]);

  // Component unmount cleanup
  useEffect(() => {
    return () => {
      cleanupAudioNodes();
    };
  }, [cleanupAudioNodes]);

  // Determine bar styling according to recording state
  const getBarColor = () => {
    if (state === "recording") {
      return "bg-gradient-to-t from-[#C6A36A] via-[#DFC08A] to-[#F3E5C8]";
    }
    if (state === "paused") {
      return "bg-[#E5A84B]/70";
    }
    if (state === "stopped") {
      return "bg-[#50B98A]/70";
    }
    return "bg-[#C6A36A]/25";
  };

  const barColorClass = getBarColor();
  const baselineHeights = getStaticAmplitudes(state, barCount);

  return (
    <div
      className={`flex items-center justify-center gap-1 sm:gap-1.5 h-16 w-full px-2 py-2 select-none ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: barCount }).map((_, idx) => (
        <div
          key={idx}
          className="flex-1 flex items-center justify-center h-full"
        >
          <div
            ref={(el) => {
              barRefs.current[idx] = el;
            }}
            className={`w-full max-w-[4px] rounded-full transition-[height] duration-75 ease-out motion-reduce:transition-none ${barColorClass}`}
            style={{
              height: `${Math.round(baselineHeights[idx] || 12)}%`,
              minHeight: "4px",
            }}
          />
        </div>
      ))}
    </div>
  );
};
