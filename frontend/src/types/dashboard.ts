/**
 * QUILL AI — The Enchanted Desk
 * Type Definitions & Data Models
 */

export type NavigationItemId =
  | "dashboard"
  | "recording-studio"
  | "ai-modes"
  | "my-documents"
  | "knowledge-archive"
  | "settings";

export interface NavigationItem {
  id: NavigationItemId;
  label: string;
  href: string;
  badge?: string;
  iconName: string;
}

export type AiModeId =
  | "rita"
  | "hermione"
  | "lockhart"
  | "arthur"
  | "mcgonagall"
  | "dumbledore";

export interface AiMode {
  id: AiModeId;
  name: string;
  category: string;
  tagline: string;
  description: string;
  iconName: string;
  runeSymbol: string;
  capabilities: string[];
  useCases: string[];
  exampleInput: string;
  exampleOutput: string;
}

export type DocumentStatus = "draft" | "transcribed" | "synthesized" | "archived";

export interface DocumentItem {
  id: string;
  title: string;
  modeId: AiModeId;
  modeName: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  wordCount: number;
  durationFormatted?: string;
  excerpt: string;
  status: DocumentStatus;
  isDemoSample?: boolean;
  sampleTranscript?: string;
  synthesizedContent?: string;
}

export type RecordingState = "idle" | "recording" | "paused";

export interface RecordingSession {
  state: RecordingState;
  elapsedSeconds: number;
  modeId?: AiModeId;
  audioLevels: number[];
  audioBlob?: Blob;
  audioUrl?: string;
  mimeType?: string;
}

