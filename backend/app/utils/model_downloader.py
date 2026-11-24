"""Isolated utility for verifying, downloading, and atomically installing local Whisper models.

Strict architectural boundary:
This module must NOT be imported by application routes, `main.py`, or `app.services.__init__`.
It is exclusively executed via CLI or test fixtures.
"""

import argparse
import json
import logging
from pathlib import Path
import shutil
import sys
from typing import Optional, Set, Tuple
from uuid import uuid4

from app.core.config import settings

logger = logging.getLogger("quill_ai.model_downloader")

SUPPORTED_LOCAL_MODELS: Set[str] = {
    "tiny",
    "tiny.en",
    "base",
    "base.en",
    "small",
    "small.en",
    "medium",
    "medium.en",
    "large-v1",
    "large-v2",
    "large-v3",
    "large-v3-turbo",
}

TOKENIZER_CANDIDATE_FILES = {
    "tokenizer.json",
    "vocabulary.json",
    "vocab.json",
    "tokenizer.model",
    "vocabulary.txt",
}


class ModelDownloadError(Exception):
    """Raised when model downloading or asset validation fails."""
    pass


class ModelInstallationError(Exception):
    """Raised when model installation or atomic replacement fails."""
    pass


class ModelInstallationCriticalError(Exception):
    """Raised when model replacement fails AND rollback fails, preserving backup directory."""
    pass


def verify_model_assets(model_dir: Path) -> Tuple[bool, str]:
    """Verify that a candidate model directory contains valid, physical, uncorrupted CTranslate2 assets."""
    if not model_dir.exists() or not model_dir.is_dir():
        return False, f"Model directory '{model_dir}' does not exist or is not a directory."

    model_bin = model_dir / "model.bin"
    if not model_bin.exists():
        return False, f"Required asset 'model.bin' missing in '{model_dir}'."
    if model_bin.is_symlink():
        return False, f"Asset 'model.bin' in '{model_dir}' is a symlink, which is rejected."
    if not model_bin.is_file() or model_bin.stat().st_size == 0:
        return False, f"Asset 'model.bin' in '{model_dir}' is empty or not a regular file."

    config_json = model_dir / "config.json"
    if not config_json.exists():
        return False, f"Required asset 'config.json' missing in '{model_dir}'."
    if config_json.is_symlink():
        return False, f"Asset 'config.json' in '{model_dir}' is a symlink, which is rejected."
    if not config_json.is_file() or config_json.stat().st_size == 0:
        return False, f"Asset 'config.json' in '{model_dir}' is empty or not a regular file."

    try:
        with open(config_json, "r", encoding="utf-8") as f:
            cfg = json.load(f)
            if not isinstance(cfg, dict):
                return False, f"Asset 'config.json' in '{model_dir}' is not a valid JSON dictionary."
    except Exception as e:
        return False, f"Asset 'config.json' in '{model_dir}' could not be parsed: {e}"

    # Verify at least one physical, non-symlink tokenizer asset is present
    has_valid_tokenizer = False
    for cand in TOKENIZER_CANDIDATE_FILES:
        cand_path = model_dir / cand
        if cand_path.exists():
            if cand_path.is_symlink():
                return False, f"Tokenizer asset '{cand}' in '{model_dir}' is a symlink, which is rejected."
            if cand_path.is_file() and cand_path.stat().st_size > 0:
                has_valid_tokenizer = True
                break

    if not has_valid_tokenizer:
        return False, f"No valid tokenizer asset ({', '.join(sorted(TOKENIZER_CANDIDATE_FILES))}) found in '{model_dir}'."

    # Verify CTranslate2 loadability
    try:
        import ctranslate2
        # Verify CTranslate2 can open the model structure
        _ = ctranslate2.models.Whisper(str(model_dir), device="cpu", compute_type="int8")
    except Exception as e:
        return False, f"CTranslate2 failed to load candidate model assets: {e}"

    return True, "Model assets verified successfully."


def download_whisper_model(
    model_name: str,
    output_dir: Optional[Path] = None,
    force: bool = False,
) -> Path:
    """Download, verify, and atomically install a CTranslate2 Whisper model with rollback protection."""
    clean_model_name = model_name.strip().lower()
    if clean_model_name not in SUPPORTED_LOCAL_MODELS:
        raise ValueError(
            f"Invalid model_name '{model_name}'. Must be one of: {sorted(SUPPORTED_LOCAL_MODELS)}"
        )

    base_dir = (output_dir or settings.whisper_local_model_path).resolve()
    target_dir = (base_dir / clean_model_name).resolve()

    # Prevent path traversal
    if base_dir not in target_dir.parents and target_dir.parent != base_dir:
        raise ValueError(f"Target model directory '{target_dir}' escapes base directory '{base_dir}'.")

    # If model exists and is valid, skip unless force is True
    if target_dir.exists() and not force:
        valid, msg = verify_model_assets(target_dir)
        if valid:
            logger.info("Model '%s' is already installed and verified at '%s'. Skipping.", clean_model_name, target_dir)
            return target_dir

    base_dir.mkdir(parents=True, exist_ok=True)
    staging_dir = (base_dir / f".tmp_download_{clean_model_name}_{uuid4().hex[:8]}").resolve()
    staging_dir.mkdir(parents=True, exist_ok=True)

    # Stage 1: Download to isolated staging directory
    repo_id = f"Systran/faster-whisper-{clean_model_name}"
    try:
        from huggingface_hub import snapshot_download  # type: ignore

        logger.info("Downloading '%s' from Hugging Face into staging folder '%s'...", repo_id, staging_dir)
        snapshot_download(repo_id=repo_id, local_dir=staging_dir)
    except Exception as e:
        shutil.rmtree(staging_dir, ignore_errors=True)
        raise ModelDownloadError(f"Failed to download model '{clean_model_name}' from Hugging Face: {e}") from e

    # Stage 2: Physical verification & loadability check on staging_dir
    valid, msg = verify_model_assets(staging_dir)
    if not valid:
        shutil.rmtree(staging_dir, ignore_errors=True)
        raise ModelDownloadError(f"Downloaded model assets for '{clean_model_name}' failed verification: {msg}")

    # Stage 3: Backup preservation
    backup_dir: Optional[Path] = None
    if target_dir.exists():
        backup_dir = (base_dir / f".backup_{clean_model_name}_{uuid4().hex[:8]}").resolve()
        try:
            target_dir.rename(backup_dir)
            logger.info("Preserved existing model in temporary backup: '%s'", backup_dir)
        except Exception as e:
            shutil.rmtree(staging_dir, ignore_errors=True)
            raise ModelInstallationError(f"Failed to move existing model to backup: {e}") from e

    # Stage 4: Atomic replacement
    try:
        staging_dir.rename(target_dir)
        logger.info("Installed newly verified model at '%s'.", target_dir)
    except Exception as repl_err:
        # Stage 5b: Rollback attempt
        if backup_dir and backup_dir.exists():
            try:
                backup_dir.rename(target_dir)
            except Exception as rollback_err:
                # CRITICAL: Preserve backup permanently on double-failure!
                logger.critical(
                    "CRITICAL: Model replacement failed AND automatic rollback failed. Backup preserved at: '%s'.",
                    backup_dir,
                )
                raise ModelInstallationCriticalError(
                    f"CRITICAL: Model replacement failed ({repl_err}) AND automatic rollback could not restore '{target_dir}' ({rollback_err}). "
                    f"Your valid model has been preserved at '{backup_dir.resolve()}'. Please manually restore this folder."
                ) from rollback_err

            shutil.rmtree(staging_dir, ignore_errors=True)
            raise ModelInstallationError(
                f"Model replacement failed; successfully rolled back to previous model. Cause: {repl_err}"
            ) from repl_err
        else:
            shutil.rmtree(staging_dir, ignore_errors=True)
            raise ModelInstallationError(f"Model replacement failed: {repl_err}") from repl_err

    # Stage 5a: Commit (remove temporary backup)
    if backup_dir and backup_dir.exists():
        shutil.rmtree(backup_dir, ignore_errors=True)

    return target_dir


def main() -> None:
    """CLI interface for operator-initiated model downloads."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    parser = argparse.ArgumentParser(description="QUILL AI Offline Whisper Model Downloader")
    parser.add_argument(
        "--model",
        type=str,
        default="base",
        help=f"Whisper model to download. Supported: {', '.join(sorted(SUPPORTED_LOCAL_MODELS))}",
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default=None,
        help="Optional custom output directory. Defaults to storage/models.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Force download and replacement even if model already exists and is valid.",
    )
    parser.add_argument(
        "--verify-only",
        action="store_true",
        help="Only verify existing model assets without downloading.",
    )

    args = parser.parse_args()

    custom_out = Path(args.output_dir) if args.output_dir else None

    if args.verify_only:
        target_dir = ((custom_out or settings.whisper_local_model_path) / args.model).resolve()
        valid, msg = verify_model_assets(target_dir)
        if valid:
            print(f"SUCCESS: Model '{args.model}' at '{target_dir}' is valid.")
            sys.exit(0)
        else:
            print(f"FAILURE: Model '{args.model}' at '{target_dir}' is invalid: {msg}")
            sys.exit(1)

    try:
        installed_path = download_whisper_model(
            model_name=args.model,
            output_dir=custom_out,
            force=args.force,
        )
        print(f"SUCCESS: Model '{args.model}' ready at: {installed_path}")
        sys.exit(0)
    except Exception as e:
        print(f"ERROR: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
