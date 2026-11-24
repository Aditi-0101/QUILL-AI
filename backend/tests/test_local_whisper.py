"""Comprehensive unit and integration tests for LocalWhisperService.

Phase 8.3B.1 Subphase 3:
1. Lazy model initialization.
2. Model initialized only once.
3. Thread-safe concurrent initialization.
4. Correct model configuration.
5. English transcription.
6. Hindi transcription.
7. Automatic language detection.
8. Explicit language selection.
9. Correct WhisperResult fields.
10. Correct word count.
11. Missing model directory.
12. Invalid model initialization.
13. Inference exceptions.
14. Empty transcription.
15. Async event loop remains responsive.
16. Concurrency limit enforcement.
17. Cancellation does not prematurely release the inference slot.
18. Factory resolves the local provider correctly.
19. Existing Groq and OpenAI provider behavior remains intact.
"""

import asyncio
from dataclasses import dataclass
import json
from pathlib import Path
import threading
import time
from typing import List, Optional
from unittest.mock import MagicMock, patch

import pytest

from app.core.config import settings
from app.services.base import (
    WhisperConfigError,
    WhisperEmptyTranscriptError,
    WhisperError,
    WhisperInvalidAudioError,
    WhisperResult,
    WhisperServerError,
)
from app.services.factory import get_transcription_service
from app.services.groq_whisper import GroqWhisperService, groq_whisper_service
from app.services.local_whisper import (
    LocalWhisperService,
    local_whisper_service,
)
from app.services.openai_whisper import OpenAIWhisperService, openai_whisper_service


@dataclass
class MockSegment:
    text: str
    start: float = 0.0
    end: float = 2.0


@dataclass
class MockTranscriptionInfo:
    language: str
    duration: float
    language_probability: float = 0.99


def populate_mock_model_dir(dir_path: Path) -> Path:
    """Helper to populate a directory with mock model assets."""
    dir_path.mkdir(parents=True, exist_ok=True)
    (dir_path / "model.bin").write_bytes(b"\x00" * 1024)
    (dir_path / "config.json").write_text(json.dumps({"model_type": "whisper"}))
    (dir_path / "tokenizer.json").write_text(json.dumps({"version": "1.0"}))
    return dir_path


@pytest.fixture
def mock_model_dir(tmp_path: Path) -> Path:
    """Create a temporary valid model structure for 'base'."""
    models_dir = tmp_path / "models"
    base_dir = models_dir / "base"
    populate_mock_model_dir(base_dir)
    return models_dir


@pytest.fixture
def sample_audio_file(tmp_path: Path) -> Path:
    """Create a dummy non-empty audio recording file."""
    audio_path = tmp_path / "test_recording.webm"
    audio_path.write_bytes(b"\x1aE\xdf\xa3" + b"\x00" * 256)
    return audio_path


# ==============================================================================
# 1. Lazy Model Initialization
# ==============================================================================
@pytest.mark.anyio
async def test_lazy_model_initialization(mock_model_dir: Path, sample_audio_file: Path):
    """Verify model is NOT loaded at instantiation; only on first transcribe_file call."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)
    assert not service.is_model_loaded
    assert service._model is None

    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text="Hello world")],
        MockTranscriptionInfo(language="en", duration=2.0),
    )

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        result = await service.transcribe_file(sample_audio_file, "audio/webm")

    assert service.is_model_loaded
    assert service._model is not None
    assert result.text == "Hello world"


# ==============================================================================
# 2. Model Initialized Only Once
# ==============================================================================
@pytest.mark.anyio
async def test_model_initialized_only_once(mock_model_dir: Path, sample_audio_file: Path):
    """Verify multiple sequential transcribe calls initialize WhisperModel exactly once."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text="Call one")],
        MockTranscriptionInfo(language="en", duration=1.0),
    )
    mock_whisper_cls = MagicMock(return_value=mock_instance)

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", mock_whisper_cls):
        res1 = await service.transcribe_file(sample_audio_file, "audio/webm")
        assert res1.text == "Call one"

        mock_instance.transcribe.return_value = (
            [MockSegment(text="Call two")],
            MockTranscriptionInfo(language="en", duration=1.0),
        )
        res2 = await service.transcribe_file(sample_audio_file, "audio/webm")
        assert res2.text == "Call two"

    assert mock_whisper_cls.call_count == 1


# ==============================================================================
# 3. Thread-Safe Concurrent Initialization
# ==============================================================================
@pytest.mark.anyio
async def test_thread_safe_concurrent_initialization(mock_model_dir: Path, sample_audio_file: Path):
    """Verify concurrent initial transcription requests trigger WhisperModel constructor only once."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    call_count = 0

    def slow_model_init(*args, **kwargs):
        nonlocal call_count
        call_count += 1
        time.sleep(0.05)  # Simulate model loading latency
        inst = MagicMock()
        inst.transcribe.return_value = (
            [MockSegment(text="Concurrent result")],
            MockTranscriptionInfo(language="en", duration=1.5),
        )
        return inst

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", side_effect=slow_model_init):
        # Fire 5 concurrent requests while model is uninitialized
        tasks = [
            service.transcribe_file(sample_audio_file, "audio/webm")
            for _ in range(5)
        ]
        results = await asyncio.gather(*tasks)

    assert call_count == 1
    assert len(results) == 5
    for r in results:
        assert r.text == "Concurrent result"


# ==============================================================================
# 4. Correct Model Configuration
# ==============================================================================
@pytest.mark.anyio
async def test_correct_model_configuration(mock_model_dir: Path, sample_audio_file: Path):
    """Verify WhisperModel receives configured device, compute_type, cpu_threads, and local_files_only."""
    service = LocalWhisperService(
        model_name="base",
        model_dir=mock_model_dir,
        device="cpu",
        compute_type="int8",
        cpu_threads=6,
    )

    mock_whisper_cls = MagicMock()
    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text="Configured")],
        MockTranscriptionInfo(language="en", duration=1.0),
    )
    mock_whisper_cls.return_value = mock_instance

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", mock_whisper_cls):
        await service.transcribe_file(sample_audio_file, "audio/webm")

    mock_whisper_cls.assert_called_once_with(
        model_size_or_path=str((mock_model_dir / "base").resolve()),
        device="cpu",
        compute_type="int8",
        cpu_threads=6,
        num_workers=1,
        local_files_only=True,
    )


# ==============================================================================
# 5. English Transcription
# ==============================================================================
@pytest.mark.anyio
async def test_english_transcription(mock_model_dir: Path, sample_audio_file: Path):
    """Verify English transcription text, language code, duration, and word count."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [
            MockSegment(text="Good morning everyone,"),
            MockSegment(text="welcome to the meeting."),
        ],
        MockTranscriptionInfo(language="en", duration=4.5),
    )

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        result = await service.transcribe_file(sample_audio_file, "audio/webm", language="en")

    assert result.text == "Good morning everyone, welcome to the meeting."
    assert result.language == "en"
    assert result.duration_seconds == 4.5
    assert result.words_count == 7


# ==============================================================================
# 6. Hindi Transcription
# ==============================================================================
@pytest.mark.anyio
async def test_hindi_transcription(mock_model_dir: Path, sample_audio_file: Path):
    """Verify Hindi transcription text, language code, duration, and word count."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    hindi_text = "नमस्ते यह एक परीक्षण रिकॉर्डिंग है"
    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text=hindi_text)],
        MockTranscriptionInfo(language="hi", duration=5.2),
    )

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        result = await service.transcribe_file(sample_audio_file, "audio/webm", language="hi")

    assert result.text == hindi_text
    assert result.language == "hi"
    assert result.duration_seconds == 5.2
    assert result.words_count == len(hindi_text.split())


# ==============================================================================
# 7. Automatic Language Detection
# ==============================================================================
@pytest.mark.anyio
async def test_automatic_language_detection(mock_model_dir: Path, sample_audio_file: Path):
    """Verify when language is 'auto' or None, model.transcribe is called with language=None."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text="Auto detected text")],
        MockTranscriptionInfo(language="fr", duration=2.0),
    )

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        # Case A: language=None
        res_none = await service.transcribe_file(sample_audio_file, "audio/webm", language=None)
        assert res_none.language == "fr"
        mock_instance.transcribe.assert_called_with(
            audio=str(sample_audio_file),
            language=None,
            initial_prompt=None,
            beam_size=5,
            word_timestamps=False,
        )

        # Case B: language="auto"
        res_auto = await service.transcribe_file(sample_audio_file, "audio/webm", language="auto")
        assert res_auto.language == "fr"
        mock_instance.transcribe.assert_called_with(
            audio=str(sample_audio_file),
            language=None,
            initial_prompt=None,
            beam_size=5,
            word_timestamps=False,
        )


# ==============================================================================
# 8. Explicit Language Selection
# ==============================================================================
@pytest.mark.anyio
async def test_explicit_language_selection(mock_model_dir: Path, sample_audio_file: Path):
    """Verify explicit language name or code is normalized and passed to transcribe."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text="Bonjour")],
        MockTranscriptionInfo(language="fr", duration=1.0),
    )

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        # Case A: "english" normalized to "en"
        await service.transcribe_file(sample_audio_file, "audio/webm", language="English")
        assert mock_instance.transcribe.call_args.kwargs["language"] == "en"

        # Case B: "hindi" normalized to "hi"
        await service.transcribe_file(sample_audio_file, "audio/webm", language="Hindi")
        assert mock_instance.transcribe.call_args.kwargs["language"] == "hi"

        # Case C: explicit code "es"
        await service.transcribe_file(sample_audio_file, "audio/webm", language="es")
        assert mock_instance.transcribe.call_args.kwargs["language"] == "es"


# ==============================================================================
# 9. Correct WhisperResult Fields
# ==============================================================================
@pytest.mark.anyio
async def test_correct_whisper_result_fields(mock_model_dir: Path, sample_audio_file: Path):
    """Verify returned object strictly conforms to the WhisperResult dataclass."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text="Testing result dataclass")],
        MockTranscriptionInfo(language="en", duration=3.14),
    )

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        result = await service.transcribe_file(sample_audio_file, "audio/webm")

    assert isinstance(result, WhisperResult)
    assert result.text == "Testing result dataclass"
    assert result.language == "en"
    assert result.duration_seconds == 3.14
    assert result.words_count == 3


# ==============================================================================
# 10. Correct Word Count
# ==============================================================================
@pytest.mark.anyio
async def test_correct_word_count(mock_model_dir: Path, sample_audio_file: Path):
    """Verify word count computation handles extra whitespace and punctuation consistently."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text="   One   two   three,   four!   Five.  ")],
        MockTranscriptionInfo(language="en", duration=2.0),
    )

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        result = await service.transcribe_file(sample_audio_file, "audio/webm")

    assert result.words_count == 5


# ==============================================================================
# 11. Missing Model Directory
# ==============================================================================
@pytest.mark.anyio
async def test_missing_model_directory(tmp_path: Path, sample_audio_file: Path):
    """Verify missing model directory raises WhisperConfigError with actionable CLI instruction."""
    missing_dir = tmp_path / "nonexistent_models"
    service = LocalWhisperService(model_name="base", model_dir=missing_dir)

    with pytest.raises(WhisperConfigError) as exc_info:
        await service.transcribe_file(sample_audio_file, "audio/webm")

    assert exc_info.value.status_code == 503
    assert "model_downloader" in exc_info.value.message
    assert "--model base" in exc_info.value.message


# ==============================================================================
# 12. Invalid Model Initialization
# ==============================================================================
@pytest.mark.anyio
async def test_invalid_model_initialization(tmp_path: Path, sample_audio_file: Path):
    """Verify corrupt assets or invalid compute type raises WhisperConfigError with force instruction."""
    corrupt_dir = tmp_path / "corrupt_models" / "base"
    corrupt_dir.mkdir(parents=True, exist_ok=True)
    # Missing model.bin
    (corrupt_dir / "config.json").write_text("{}")

    service = LocalWhisperService(model_name="base", model_dir=tmp_path / "corrupt_models")

    with pytest.raises(WhisperConfigError) as exc_info:
        await service.transcribe_file(sample_audio_file, "audio/webm")

    assert exc_info.value.status_code == 503
    assert "model_downloader" in exc_info.value.message
    assert "--force" in exc_info.value.message


# ==============================================================================
# 13. Inference Exceptions
# ==============================================================================
@pytest.mark.anyio
async def test_inference_exceptions_mapping(mock_model_dir: Path, sample_audio_file: Path):
    """Verify inference failures are sanitized: audio errors -> 400, compute errors -> 502."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    mock_instance = MagicMock()
    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):

        # Case A: Audio decode failure -> WhisperInvalidAudioError (400)
        mock_instance.transcribe.side_effect = RuntimeError("Failed to decode audio stream using ffmpeg")
        with pytest.raises(WhisperInvalidAudioError) as exc_a:
            await service.transcribe_file(sample_audio_file, "audio/webm")
        assert exc_a.value.status_code == 400

        # Case B: Engine failure -> WhisperServerError (502)
        mock_instance.transcribe.side_effect = RuntimeError("Internal CTranslate2 out-of-memory error")
        with pytest.raises(WhisperServerError) as exc_b:
            await service.transcribe_file(sample_audio_file, "audio/webm")
        assert exc_b.value.status_code == 502


# ==============================================================================
# 14. Empty Transcription
# ==============================================================================
@pytest.mark.anyio
async def test_empty_transcription(mock_model_dir: Path, sample_audio_file: Path):
    """Verify empty transcription raises WhisperEmptyTranscriptError (400)."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    mock_instance = MagicMock()
    mock_instance.transcribe.return_value = (
        [MockSegment(text="   ")],
        MockTranscriptionInfo(language="en", duration=1.0),
    )

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        with pytest.raises(WhisperEmptyTranscriptError) as exc_info:
            await service.transcribe_file(sample_audio_file, "audio/webm")

    assert exc_info.value.status_code == 400


# ==============================================================================
# 15. Async Event Loop Remains Responsive
# ==============================================================================
@pytest.mark.anyio
async def test_async_event_loop_remains_responsive(mock_model_dir: Path, sample_audio_file: Path):
    """Verify inference in thread executor does not block concurrent asyncio event loop tasks."""
    service = LocalWhisperService(model_name="base", model_dir=mock_model_dir)

    def slow_transcribe(*args, **kwargs):
        time.sleep(0.15)  # Simulate CPU inference in worker thread
        return (
            [MockSegment(text="Slow result")],
            MockTranscriptionInfo(language="en", duration=1.0),
        )

    mock_instance = MagicMock()
    mock_instance.transcribe.side_effect = slow_transcribe

    loop_ticks = 0

    async def event_loop_ticker():
        nonlocal loop_ticks
        for _ in range(5):
            await asyncio.sleep(0.02)
            loop_ticks += 1

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        transcribe_task = asyncio.create_task(
            service.transcribe_file(sample_audio_file, "audio/webm")
        )
        ticker_task = asyncio.create_task(event_loop_ticker())

        await asyncio.gather(transcribe_task, ticker_task)

    # Event loop ticked multiple times during transcription, proving non-blocking execution
    assert loop_ticks >= 4


# ==============================================================================
# 16. Concurrency Limit Enforcement
# ==============================================================================
@pytest.mark.anyio
async def test_concurrency_limit_enforcement(mock_model_dir: Path, sample_audio_file: Path):
    """Verify max_concurrent=1 strictly serializes inference requests."""
    service = LocalWhisperService(
        model_name="base",
        model_dir=mock_model_dir,
        max_concurrent=1,
    )

    active_inferences = 0
    peak_active = 0
    lock = threading.Lock()

    def concurrent_transcribe(*args, **kwargs):
        nonlocal active_inferences, peak_active
        with lock:
            active_inferences += 1
            if active_inferences > peak_active:
                peak_active = active_inferences
        time.sleep(0.04)
        with lock:
            active_inferences -= 1
        return (
            [MockSegment(text="Serialized")],
            MockTranscriptionInfo(language="en", duration=1.0),
        )

    mock_instance = MagicMock()
    mock_instance.transcribe.side_effect = concurrent_transcribe

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        tasks = [
            service.transcribe_file(sample_audio_file, "audio/webm")
            for _ in range(3)
        ]
        results = await asyncio.gather(*tasks)

    assert len(results) == 3
    assert peak_active == 1


# ==============================================================================
# 17. Cancellation Does Not Prematurely Release Inference Slot
# ==============================================================================
@pytest.mark.anyio
async def test_cancellation_does_not_prematurely_release_slot(mock_model_dir: Path, sample_audio_file: Path):
    """Verify cancelling an asyncio transcription task retains semaphore slot until worker thread exits."""
    service = LocalWhisperService(
        model_name="base",
        model_dir=mock_model_dir,
        max_concurrent=1,
    )

    thread_started = threading.Event()
    thread_can_finish = threading.Event()
    thread_finished = threading.Event()

    def hanging_transcribe(*args, **kwargs):
        thread_started.set()
        # Wait until allowed to finish
        thread_can_finish.wait(timeout=2.0)
        thread_finished.set()
        return (
            [MockSegment(text="Done")],
            MockTranscriptionInfo(language="en", duration=1.0),
        )

    mock_instance = MagicMock()
    mock_instance.transcribe.side_effect = hanging_transcribe

    with patch("ctranslate2.models.Whisper", MagicMock()), \
         patch("faster_whisper.WhisperModel", return_value=mock_instance):
        # 1. Start task 1
        task1 = asyncio.create_task(service.transcribe_file(sample_audio_file, "audio/webm"))

        # Wait until worker thread actually begins execution
        for _ in range(50):
            if thread_started.is_set():
                break
            await asyncio.sleep(0.01)
        assert thread_started.is_set()

        # 2. Cancel task 1
        task1.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task1

        # At this point, task 1 coroutine is cancelled, BUT worker thread is still running!
        # Verify semaphore is NOT available yet (slot is still held by the worker thread)
        sem = service._get_semaphore()
        assert sem.locked() or sem._value == 0

        # Try to acquire without blocking: should fail because slot is retained
        with pytest.raises(asyncio.TimeoutError):
            await asyncio.wait_for(sem.acquire(), timeout=0.05)

        # 3. Allow worker thread to complete
        thread_can_finish.set()
        for _ in range(50):
            if thread_finished.is_set():
                break
            await asyncio.sleep(0.01)
        assert thread_finished.is_set()

        # Small delay for threadsafe release callback to execute on loop
        await asyncio.sleep(0.05)

        # Now slot should be released and acquirable
        await asyncio.wait_for(sem.acquire(), timeout=0.2)
        sem.release()


# ==============================================================================
# 18. Factory Resolves Local Provider Correctly
# ==============================================================================
def test_factory_resolves_local_provider_correctly(monkeypatch: pytest.MonkeyPatch):
    """Verify factory returns the local provider singleton with explicit or configured selection."""
    # Case A: Explicit parameter
    service = get_transcription_service("local")
    assert isinstance(service, LocalWhisperService)
    assert service is local_whisper_service

    # Case B: Case-insensitive
    service_upper = get_transcription_service("LOCAL")
    assert service_upper is local_whisper_service

    # Case C: Via settings configuration
    monkeypatch.setattr(settings, "transcription_provider", "local")
    service_cfg = get_transcription_service()
    assert service_cfg is local_whisper_service


# ==============================================================================
# 19. Existing Groq and OpenAI Provider Behavior Remains Intact
# ==============================================================================
def test_existing_providers_remain_intact(monkeypatch: pytest.MonkeyPatch):
    """Verify factory still resolves Groq and OpenAI singletons without disruption."""
    # Groq
    groq_svc = get_transcription_service("groq")
    assert isinstance(groq_svc, GroqWhisperService)
    assert groq_svc is groq_whisper_service

    # OpenAI
    openai_svc = get_transcription_service("openai")
    assert isinstance(openai_svc, OpenAIWhisperService)
    assert openai_svc is openai_whisper_service

    # Default provider (Groq)
    monkeypatch.setattr(settings, "transcription_provider", "groq")
    default_svc = get_transcription_service()
    assert default_svc is groq_whisper_service
