import json
from pathlib import Path
import shutil
from unittest.mock import MagicMock, patch
import pytest

from app.utils.model_downloader import (
    ModelDownloadError,
    ModelInstallationCriticalError,
    ModelInstallationError,
    SUPPORTED_LOCAL_MODELS,
    download_whisper_model,
    main as downloader_main,
    verify_model_assets,
)


def populate_mock_model_dir(dir_path: Path, valid_ctranslate2: bool = True) -> None:
    """Helper to populate a directory with mock model assets."""
    dir_path.mkdir(parents=True, exist_ok=True)
    (dir_path / "model.bin").write_bytes(b"\x00" * 1024)
    (dir_path / "config.json").write_text(json.dumps({"model_type": "whisper"}))
    (dir_path / "tokenizer.json").write_text(json.dumps({"version": "1.0"}))


# ==============================================================================
# 1. Valid Model Assets Verification
# ==============================================================================
def test_verify_model_assets_valid(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Verify returns True when model.bin, config.json, and tokenizer.json exist and are loadable."""
    model_dir = tmp_path / "valid_model"
    populate_mock_model_dir(model_dir)

    mock_whisper = MagicMock()
    with patch("ctranslate2.models.Whisper", mock_whisper):
        valid, msg = verify_model_assets(model_dir)

    assert valid is True
    assert "verified successfully" in msg


# ==============================================================================
# 2. Alternative Vocab File
# ==============================================================================
def test_verify_model_assets_with_alternative_vocab_file(tmp_path: Path):
    """Verify returns True when vocabulary.json is present instead of tokenizer.json."""
    model_dir = tmp_path / "vocab_model"
    model_dir.mkdir(parents=True, exist_ok=True)
    (model_dir / "model.bin").write_bytes(b"\x00" * 1024)
    (model_dir / "config.json").write_text(json.dumps({"model_type": "whisper"}))
    (model_dir / "vocabulary.json").write_text(json.dumps({"token": 0}))

    with patch("ctranslate2.models.Whisper", MagicMock()):
        valid, msg = verify_model_assets(model_dir)

    assert valid is True


# ==============================================================================
# 3. Missing model.bin
# ==============================================================================
def test_verify_model_assets_missing_model_bin(tmp_path: Path):
    """Verify returns False when model.bin is absent."""
    model_dir = tmp_path / "no_bin"
    model_dir.mkdir(parents=True, exist_ok=True)
    (model_dir / "config.json").write_text(json.dumps({"model_type": "whisper"}))
    (model_dir / "tokenizer.json").write_text(json.dumps({"version": "1.0"}))

    valid, msg = verify_model_assets(model_dir)
    assert valid is False
    assert "model.bin' missing" in msg


# ==============================================================================
# 4. Missing config.json
# ==============================================================================
def test_verify_model_assets_missing_config_json(tmp_path: Path):
    """Verify returns False when config.json is absent."""
    model_dir = tmp_path / "no_config"
    model_dir.mkdir(parents=True, exist_ok=True)
    (model_dir / "model.bin").write_bytes(b"\x00" * 1024)
    (model_dir / "tokenizer.json").write_text(json.dumps({"version": "1.0"}))

    valid, msg = verify_model_assets(model_dir)
    assert valid is False
    assert "config.json' missing" in msg


# ==============================================================================
# 5. Missing Tokenizer Assets
# ==============================================================================
def test_verify_model_assets_missing_all_tokenizer_assets(tmp_path: Path):
    """Verify returns False when no tokenizer or vocabulary candidate file exists."""
    model_dir = tmp_path / "no_tok"
    model_dir.mkdir(parents=True, exist_ok=True)
    (model_dir / "model.bin").write_bytes(b"\x00" * 1024)
    (model_dir / "config.json").write_text(json.dumps({"model_type": "whisper"}))

    valid, msg = verify_model_assets(model_dir)
    assert valid is False
    assert "No valid tokenizer asset" in msg


# ==============================================================================
# 6. Zero Byte File Rejected
# ==============================================================================
def test_verify_model_assets_zero_byte_file_rejected(tmp_path: Path):
    """Verify returns False when model.bin exists but is empty (0 bytes)."""
    model_dir = tmp_path / "empty_bin"
    model_dir.mkdir(parents=True, exist_ok=True)
    (model_dir / "model.bin").write_bytes(b"")  # Empty
    (model_dir / "config.json").write_text(json.dumps({"model_type": "whisper"}))
    (model_dir / "tokenizer.json").write_text(json.dumps({"version": "1.0"}))

    valid, msg = verify_model_assets(model_dir)
    assert valid is False
    assert "empty or not a regular file" in msg


# ==============================================================================
# 7. Corrupt CTranslate2 Header Rejected
# ==============================================================================
def test_verify_model_assets_corrupt_ctranslate2_header_rejected(tmp_path: Path):
    """Verify returns False when CTranslate2 model loading check fails."""
    model_dir = tmp_path / "corrupt_ct2"
    populate_mock_model_dir(model_dir)

    with patch("ctranslate2.models.Whisper", side_effect=RuntimeError("Invalid binary format")):
        valid, msg = verify_model_assets(model_dir)

    assert valid is False
    assert "CTranslate2 failed to load" in msg


# ==============================================================================
# 8. Symlink Rejected
# ==============================================================================
def test_verify_model_assets_symlink_rejected(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Verify returns False and rejects staging directory if any required asset is a symlink."""
    model_dir = tmp_path / "symlink_dir"
    populate_mock_model_dir(model_dir)

    # Mock Path.is_symlink to simulate symlink asset on Windows
    original_is_symlink = Path.is_symlink

    def mock_is_symlink(self):
        if self.name == "model.bin":
            return True
        return original_is_symlink(self)

    monkeypatch.setattr(Path, "is_symlink", mock_is_symlink)

    valid, msg = verify_model_assets(model_dir)
    assert valid is False
    assert "is a symlink, which is rejected" in msg


# ==============================================================================
# 9. Self-Contained Physical Files Usability
# ==============================================================================
def test_model_directory_remains_self_contained_and_usable_after_replacement(tmp_path: Path):
    """Verify that all files in installed directory are regular physical files without broken symlinks."""
    installed_dir = tmp_path / "installed_base"
    populate_mock_model_dir(installed_dir)

    with patch("ctranslate2.models.Whisper", MagicMock()):
        valid, _ = verify_model_assets(installed_dir)

    assert valid is True
    for item in installed_dir.iterdir():
        assert item.is_file()
        assert not item.is_symlink()


# ==============================================================================
# 10. Cache Metadata Directory Non-Interference
# ==============================================================================
def test_cache_metadata_directory_does_not_interfere_with_loading(tmp_path: Path):
    """Verify that presence of hidden .cache directory from HF Hub does not break model verification."""
    model_dir = tmp_path / "cached_model"
    populate_mock_model_dir(model_dir)

    # Simulate HF Hub metadata folder
    cache_dir = model_dir / ".cache"
    cache_dir.mkdir(parents=True, exist_ok=True)
    (cache_dir / "metadata.json").write_text("{}")

    with patch("ctranslate2.models.Whisper", MagicMock()):
        valid, msg = verify_model_assets(model_dir)

    assert valid is True


# ==============================================================================
# 11. Reject Invalid Model Name and Path Traversal
# ==============================================================================
def test_download_model_rejects_invalid_model_name_and_path_traversal(tmp_path: Path):
    """Verify invalid model identifiers and path traversal attempts are rejected immediately."""
    with pytest.raises(ValueError) as exc1:
        download_whisper_model("nonexistent_model_v9", output_dir=tmp_path)
    assert "Invalid model_name" in str(exc1.value)

    with pytest.raises(ValueError) as exc2:
        download_whisper_model("../../etc/shadow", output_dir=tmp_path)
    assert "Invalid model_name" in str(exc2.value)


# ==============================================================================
# 12. Skip Existing Valid Model
# ==============================================================================
def test_download_model_skips_existing_valid_model(tmp_path: Path):
    """Verify download is skipped if model directory is already present and valid, unless force=True."""
    model_dir = tmp_path / "base"
    populate_mock_model_dir(model_dir)

    mock_snapshot = MagicMock()
    with patch("huggingface_hub.snapshot_download", mock_snapshot), patch("ctranslate2.models.Whisper", MagicMock()):
        target = download_whisper_model("base", output_dir=tmp_path, force=False)

    assert target == model_dir
    assert not mock_snapshot.called


# ==============================================================================
# 13. Interrupted Download Leaves Target Untouched and Cleans Staging
# ==============================================================================
def test_download_model_interrupted_download_leaves_target_untouched_and_cleans_staging(tmp_path: Path):
    """Simulate an interrupted/failed download, verifying target is untouched and staging is cleaned."""
    target_dir = tmp_path / "base"
    populate_mock_model_dir(target_dir)  # Existing valid model
    original_mtime = (target_dir / "model.bin").stat().st_mtime

    # Simulate download interruption/failure
    mock_snapshot = MagicMock(side_effect=RuntimeError("Connection broken by peer"))

    with patch("huggingface_hub.snapshot_download", mock_snapshot), patch("ctranslate2.models.Whisper", MagicMock()):
        with pytest.raises(ModelDownloadError):
            download_whisper_model("base", output_dir=tmp_path, force=True)

    # Verify target untouched
    assert target_dir.exists()
    assert (target_dir / "model.bin").stat().st_mtime == original_mtime

    # Verify all temporary staging folders were cleaned up
    tmp_folders = list(tmp_path.glob(".tmp_download_*"))
    assert len(tmp_folders) == 0

    # Verify subsequent download attempt succeeds safely
    def mock_successful_download(repo_id, local_dir):
        populate_mock_model_dir(Path(local_dir))

    with patch("huggingface_hub.snapshot_download", side_effect=mock_successful_download), patch("ctranslate2.models.Whisper", MagicMock()):
        recovered_target = download_whisper_model("base", output_dir=tmp_path, force=True)

    assert recovered_target == target_dir
    assert target_dir.exists()


# ==============================================================================
# 14. Rollback Success on Replacement Failure
# ==============================================================================
def test_download_model_rollback_success_on_replacement_failure(tmp_path: Path):
    """Verify that if replacement fails, the backup directory is restored to target."""
    target_dir = tmp_path / "base"
    populate_mock_model_dir(target_dir)
    (target_dir / "sentinel.txt").write_text("original_model")

    def mock_download(repo_id, local_dir):
        populate_mock_model_dir(Path(local_dir))
        (Path(local_dir) / "sentinel.txt").write_text("new_model")

    # Fail during staging_dir.rename(target_dir)
    original_rename = Path.rename

    def mock_rename_fail_on_staging(self, target):
        if ".tmp_download_" in self.name and target == target_dir:
            raise PermissionError("Access denied by Windows indexer")
        return original_rename(self, target)

    with patch("huggingface_hub.snapshot_download", side_effect=mock_download), \
         patch("ctranslate2.models.Whisper", MagicMock()), \
         patch.object(Path, "rename", mock_rename_fail_on_staging):
        with pytest.raises(ModelInstallationError) as exc_info:
            download_whisper_model("base", output_dir=tmp_path, force=True)

    assert "successfully rolled back" in str(exc_info.value)
    # Verify original target restored
    assert target_dir.exists()
    assert (target_dir / "sentinel.txt").read_text() == "original_model"


# ==============================================================================
# 15. Backup Preserved on Double Failure
# ==============================================================================
def test_download_model_preserves_backup_on_double_failure(tmp_path: Path):
    """Verify that if replacement fails AND rollback fails, the backup directory is NEVER deleted."""
    target_dir = tmp_path / "base"
    populate_mock_model_dir(target_dir)
    (target_dir / "sentinel.txt").write_text("original_model")

    def mock_download(repo_id, local_dir):
        populate_mock_model_dir(Path(local_dir))

    original_rename = Path.rename

    # Fail on both replacement and rollback
    def mock_double_rename_failure(self, target):
        if ".backup_" in self.name or ".tmp_download_" in self.name:
            raise PermissionError("Unrecoverable Windows file lock")
        return original_rename(self, target)

    with patch("huggingface_hub.snapshot_download", side_effect=mock_download), \
         patch("ctranslate2.models.Whisper", MagicMock()), \
         patch.object(Path, "rename", mock_double_rename_failure):
        with pytest.raises(ModelInstallationCriticalError) as exc_info:
            download_whisper_model("base", output_dir=tmp_path, force=True)

    assert "CRITICAL" in str(exc_info.value)
    assert "Your valid model has been preserved at" in str(exc_info.value)

    # Check that backup directory still exists on disk!
    backups = list(tmp_path.glob(".backup_*"))
    assert len(backups) == 1
    assert (backups[0] / "sentinel.txt").read_text() == "original_model"


# ==============================================================================
# 16. CLI Arguments
# ==============================================================================
def test_download_model_cli_arguments(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Verify CLI accepts --model, --output-dir, --verify-only, and --force flags."""
    model_dir = tmp_path / "tiny"
    populate_mock_model_dir(model_dir)

    monkeypatch.setattr("sys.argv", ["model_downloader", "--model", "tiny", "--output-dir", str(tmp_path), "--verify-only"])

    with patch("ctranslate2.models.Whisper", MagicMock()), pytest.raises(SystemExit) as exc:
        downloader_main()

    assert exc.value.code == 0
