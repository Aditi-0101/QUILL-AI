/**
 * QUILL AI — The Enchanted Desk
 * Frontend API Service for Recording Uploads and Speech-to-Text Transcriptions
 */

import {
  ClassifiedError,
  TranscribeRequestParams,
  TranscribeResponse,
  UploadRecordingOptions,
  UploadRecordingResponse,
} from "@/types/transcription";

const getApiBaseUrl = (): string => {
  if (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/+$/, "");
  }
  return "http://localhost:8000";
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number = 0,
    public readonly detail: string = "",
    public readonly isNetworkError: boolean = false
  ) {
    super(message);
    this.name = "ApiError";
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

/**
 * Safely parse error messages from FastAPI HTTP response payloads.
 */
const parseErrorDetail = async (response: Response): Promise<string> => {
  try {
    const data = await response.json();
    if (typeof data.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data.detail)) {
      // Pydantic validation error list
      return data.detail.map((err: { msg?: string }) => err.msg || "Validation error").join("; ");
    }
    return JSON.stringify(data);
  } catch {
    return response.statusText || `HTTP ${response.status} Error`;
  }
};

/**
 * Uploads a recorded audio Blob to the backend storage endpoint.
 *
 * Notice: Content-Type header is deliberately omitted so the browser automatically
 * computes the multipart/form-data boundary.
 */
export const uploadRecording = async (
  file: Blob,
  options: UploadRecordingOptions = {},
  signal?: AbortSignal
): Promise<UploadRecordingResponse> => {
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/v1/recordings/upload`;

  const formData = new FormData();
  const filename = options.filename || "recording.webm";
  formData.append("file", file, filename);

  if (options.modeId) {
    formData.append("mode_id", options.modeId);
  }
  if (options.durationSeconds !== undefined && Number.isFinite(options.durationSeconds)) {
    formData.append("duration_seconds", options.durationSeconds.toString());
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      body: formData,
      signal,
    });

    if (!response.ok) {
      const detail = await parseErrorDetail(response);
      throw new ApiError(detail, response.status, detail, false);
    }

    return (await response.json()) as UploadRecordingResponse;
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      "Unable to reach the server to upload audio. Please check your network connection.",
      0,
      err instanceof Error ? err.message : "Network error",
      true
    );
  }
};

/**
 * Submits a speech-to-text transcription request for an already stored recording ID.
 */
export const transcribeRecording = async (
  params: TranscribeRequestParams,
  signal?: AbortSignal
): Promise<TranscribeResponse> => {
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/v1/transcriptions/`;

  const payload: Record<string, string> = {
    recording_id: params.recordingId,
    language: params.language || "auto",
  };

  if (params.prompt && params.prompt.trim()) {
    payload.prompt = params.prompt.trim().slice(0, 200);
  }
  if (params.modeId) {
    payload.mode_id = params.modeId;
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal,
    });

    if (!response.ok) {
      const detail = await parseErrorDetail(response);
      throw new ApiError(detail, response.status, detail, false);
    }

    return (await response.json()) as TranscribeResponse;
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      "Unable to reach the server to transcribe audio. Please check your network connection.",
      0,
      err instanceof Error ? err.message : "Network error",
      true
    );
  }
};

/**
 * Classifies errors into non-retryable and retryable buckets with recovery actions.
 */
export const classifyError = (err: unknown, hasRecordingId: boolean): ClassifiedError => {
  if (err instanceof ApiError) {
    const detailLower = err.detail.toLowerCase();

    // 400 Bad Request
    if (err.status === 400) {
      if (detailLower.includes("no intelligible speech") || detailLower.includes("empty")) {
        return {
          message: "No spoken words were detected in this audio. Please speak clearly and record your thought again.",
          isRetryable: false,
          action: "record_again",
        };
      }
      if (detailLower.includes("aac")) {
        return {
          message: "Standalone raw AAC audio is not supported for transcription. Please record using WebM, MP4, or WAV.",
          isRetryable: false,
          action: "record_again",
        };
      }
      return {
        message: err.detail || "The audio file could not be processed for transcription.",
        isRetryable: false,
        action: "record_again",
      };
    }

    // 413 Content Too Large
    if (err.status === 413) {
      return {
        message: "Audio recording exceeds the maximum upload limit of 25 MB. Please capture a shorter recording.",
        isRetryable: false,
        action: "record_again",
      };
    }

    // 415 Unsupported Media Type
    if (err.status === 415) {
      return {
        message: "The recorded audio format is not supported by the server. Please check your browser audio settings.",
        isRetryable: false,
        action: "record_again",
      };
    }

    // 422 Unprocessable Entity
    if (err.status === 422) {
      return {
        message: "Request parameters or mode identifier were rejected by the server. Please check the selected configuration.",
        isRetryable: false,
        action: "review_settings",
      };
    }

    // 502 Bad Gateway (Whisper upstream error or rate limit)
    if (err.status === 502) {
      return {
        message: "The transcription provider encountered an error. Please try again.",
        isRetryable: true,
        action: hasRecordingId ? "retry_transcription" : "retry_upload",
      };
    }

    // 503 Service Unavailable (Missing API key)
    if (err.status === 503) {
      return {
        message: "Speech-to-text service is unavailable because the backend OPENAI_API_KEY is not configured. Please configure the key in the backend environment before retrying.",
        isRetryable: true,
        action: hasRecordingId ? "retry_transcription" : "retry_upload",
      };
    }

    // 504 Gateway Timeout
    if (err.status === 504) {
      return {
        message: "The transcription request timed out waiting for the provider. Please try again.",
        isRetryable: true,
        action: hasRecordingId ? "retry_transcription" : "retry_upload",
      };
    }

    // Generic server error
    if (err.status >= 500) {
      return {
        message: "A server error occurred. Please try again in a few moments.",
        isRetryable: true,
        action: hasRecordingId ? "retry_transcription" : "retry_upload",
      };
    }

    // Network error
    if (err.isNetworkError) {
      return {
        message: hasRecordingId
          ? "Unable to reach the server to transcribe audio. Please check your network connection and retry."
          : "Unable to reach the server to upload audio. Please check your network connection and retry.",
        isRetryable: true,
        action: hasRecordingId ? "retry_transcription" : "retry_upload",
      };
    }

    return {
      message: err.detail || "An unexpected error occurred during processing.",
      isRetryable: true,
      action: hasRecordingId ? "retry_transcription" : "retry_upload",
    };
  }

  // Fallback for non-ApiError instances
  return {
    message: err instanceof Error ? err.message : "An unexpected error occurred. Please try again.",
    isRetryable: true,
    action: hasRecordingId ? "retry_transcription" : "retry_upload",
  };
};

export const apiService = {
  uploadRecording,
  transcribeRecording,
  classifyError,
};
