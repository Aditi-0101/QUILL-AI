/**
 * QUILL AI — The Enchanted Desk
 * Speech-to-Text Transcription Types
 */

import { AiModeId } from "@/types/dashboard";

export type SupportedLanguage = "auto" | "en" | "hi";

export type TranscriptionProcessStatus =
  | "idle"
  | "uploading"
  | "uploaded"
  | "transcribing"
  | "success"
  | "upload_error"
  | "transcription_error";

export type ErrorRecoveryAction =
  | "retry_upload"
  | "retry_transcription"
  | "record_again"
  | "review_settings";

export interface UploadRecordingOptions {
  modeId?: AiModeId;
  durationSeconds?: number;
  mimeType?: string;
  filename?: string;
}

export interface UploadRecordingResponse {
  recording_id: string;
  original_filename: string;
  stored_filename: string;
  mime_type: string;
  file_size_bytes: number;
  duration_seconds: number | null;
  mode_id: string | null;
  created_at: string;
}

export interface TranscribeRequestParams {
  recordingId: string;
  language?: SupportedLanguage;
  prompt?: string;
  modeId?: AiModeId;
}

export interface TranscribeResponse {
  transcription_id: string;
  recording_id: string;
  status: string;
  text: string;
  language: string;
  duration_seconds: number;
  words_count: number;
  mode_id: string | null;
  created_at: string;
}

export interface ClassifiedError {
  message: string;
  isRetryable: boolean;
  action: ErrorRecoveryAction;
}
