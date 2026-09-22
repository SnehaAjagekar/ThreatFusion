import os
import shutil
import time
from typing import Optional
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel

from app.services.prediction_service import (
    DATA_DIR,
    CACHE_PATH,
    get_cached_predictions,
    get_summary_stats,
    validate_artifacts
)

router = APIRouter(
    prefix="/ingest",
    tags=["Data Ingestion"]
)


class FileInfo(BaseModel):
    name: str
    exists: bool
    size_mb: float
    last_modified: Optional[str] = None


class IngestStatusResponse(BaseModel):
    datasets: dict[str, FileInfo]
    pipeline_ready: bool
    cache_exists: bool
    cache_size_mb: float
    last_cache_update: Optional[str] = None


def format_file_info(filepath: str, name: str) -> FileInfo:
    if os.path.exists(filepath):
        size_bytes = os.path.getsize(filepath)
        mtime = os.path.getmtime(filepath)
        mtime_str = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(mtime))
        return FileInfo(
            name=name,
            exists=True,
            size_mb=round(size_bytes / (1024 * 1024), 2),
            last_modified=mtime_str
        )
    return FileInfo(name=name, exists=False, size_mb=0.0, last_modified=None)


@router.get("/status", response_model=IngestStatusResponse)
def get_ingest_status():
    """Get current status of raw activity CSV datasets and ML predictions cache."""
    os.makedirs(DATA_DIR, exist_ok=True)

    files = {
        "logon": os.path.join(DATA_DIR, "logon.csv"),
        "device": os.path.join(DATA_DIR, "device.csv"),
        "file": os.path.join(DATA_DIR, "file.csv"),
        "email": os.path.join(DATA_DIR, "email.csv"),
    }

    datasets_info = {
        key: format_file_info(path, f"{key}.csv")
        for key, path in files.items()
    }

    pipeline_ready = all(info.exists for info in datasets_info.values())

    cache_info = format_file_info(CACHE_PATH, "predictions_cache.csv")

    return IngestStatusResponse(
        datasets=datasets_info,
        pipeline_ready=pipeline_ready,
        cache_exists=cache_info.exists,
        cache_size_mb=cache_info.size_mb,
        last_cache_update=cache_info.last_modified
    )


@router.post("/upload")
async def upload_datasets(
    logon_file: Optional[UploadFile] = File(None),
    device_file: Optional[UploadFile] = File(None),
    file_file: Optional[UploadFile] = File(None),
    email_file: Optional[UploadFile] = File(None),
):
    """
    Upload one or more raw CERT insider threat activity CSV datasets.
    Files are saved directly to insider-threat-data/.
    """
    os.makedirs(DATA_DIR, exist_ok=True)
    uploaded = []

    file_mapping = {
        "logon.csv": logon_file,
        "device.csv": device_file,
        "file.csv": file_file,
        "email.csv": email_file,
    }

    for filename, uploaded_file in file_mapping.items():
        if uploaded_file is not None and uploaded_file.filename:
            destination_path = os.path.join(DATA_DIR, filename)
            # Write file contents in chunks to handle large files efficiently
            with open(destination_path, "wb") as buffer:
                while chunk := await uploaded_file.read(1024 * 1024):  # 1MB chunks
                    buffer.write(chunk)
            uploaded.append(filename)

    if not uploaded:
        raise HTTPException(
            status_code=400,
            detail="No files were provided for upload. Please select at least one dataset."
        )

    return {
        "status": "success",
        "message": f"Successfully uploaded {len(uploaded)} dataset(s): {', '.join(uploaded)}",
        "uploaded_files": uploaded
    }


@router.post("/run-pipeline")
def run_ml_pipeline():
    """
    Execute the full end-to-end ML pipeline:
    1. Validate raw datasets
    2. Load and unify activity events
    3. Generate 49 behavioral baseline deviation features
    4. Run XGBoost model classification
    5. Save predictions to cache
    """
    try:
        validate_artifacts()
        predictions = get_cached_predictions(force_recompute=True)
        summary = get_summary_stats(predictions)
        return {
            "status": "success",
            "message": "Machine learning prediction pipeline executed successfully.",
            "total_user_days_evaluated": summary["total_user_days"],
            "threats_detected": summary["total_threats"],
            "benign_activities": summary["total_benign"],
            "threat_percentage": summary["threat_percentage"]
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to execute machine learning pipeline: {str(e)}"
        )
