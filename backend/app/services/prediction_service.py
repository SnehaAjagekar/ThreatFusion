import os
import sys
import pandas as pd

# Add backend directory to Python path
BACKEND_DIR = os.path.dirname(
    os.path.dirname(
        os.path.dirname(
            os.path.abspath(__file__)
        )
    )
)

if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from feature_engineering import load_activity_data
from predictor import predict_user_day, MODEL_PATH, THRESHOLD_PATH, FEATURE_COLUMNS_PATH

PROJECT_ROOT = os.path.dirname(BACKEND_DIR)

DATA_DIR = os.path.join(
    PROJECT_ROOT,
    "insider-threat-data"
)

PROCESSED_DIR = os.path.join(
    BACKEND_DIR,
    "data",
    "processed"
)

CACHE_PATH = os.path.join(
    PROCESSED_DIR,
    "predictions_cache.csv"
)


def validate_artifacts():
    """Verify raw datasets and model files exist."""
    required_files = {
        "logon.csv": os.path.join(DATA_DIR, "logon.csv"),
        "device.csv": os.path.join(DATA_DIR, "device.csv"),
        "file.csv": os.path.join(DATA_DIR, "file.csv"),
        "email.csv": os.path.join(DATA_DIR, "email.csv"),
        "XGBoost model": MODEL_PATH,
        "Threshold file": THRESHOLD_PATH,
        "Feature columns file": FEATURE_COLUMNS_PATH,
    }

    for name, path in required_files.items():
        if not os.path.exists(path):
            raise FileNotFoundError(f"Required artifact not found: {name} at '{path}'")


def get_cached_predictions(force_recompute: bool = False) -> pd.DataFrame:
    """Load predictions from local cache or recompute if missing."""
    os.makedirs(PROCESSED_DIR, exist_ok=True)

    if not force_recompute and os.path.exists(CACHE_PATH):
        df = pd.read_csv(CACHE_PATH)
        df["date"] = df["date"].astype(str)
        return df

    validate_artifacts()

    logon_df = pd.read_csv(os.path.join(DATA_DIR, "logon.csv"))
    device_df = pd.read_csv(os.path.join(DATA_DIR, "device.csv"))
    file_df = pd.read_csv(os.path.join(DATA_DIR, "file.csv"))
    email_df = pd.read_csv(os.path.join(DATA_DIR, "email.csv"))

    events_df = load_activity_data(logon_df, device_df, file_df, email_df)
    predictions = predict_user_day(events_df)

    if predictions.empty:
        raise ValueError("Prediction generated an empty dataset.")

    predictions["date"] = predictions["date"].astype(str)
    predictions.to_csv(CACHE_PATH, index=False)
    return predictions


def get_summary_stats(df: pd.DataFrame) -> dict:
    """Generate dashboard summary metrics."""
    total_user_days = len(df)
    if total_user_days == 0:
        raise ValueError("No prediction data available to compute summary.")

    total_threats = int((df["prediction"] == 1).sum())
    total_benign = int((df["prediction"] == 0).sum())
    threat_percentage = round((total_threats / total_user_days) * 100, 2)
    score_col = "risk_probability" if "risk_probability" in df.columns else "risk_score"
    avg_risk_score = round(float(df[score_col].mean()), 4)
    max_risk_score = round(float(df[score_col].max()), 4)
    high_risk_count = int(((df["risk_probability"] >= 0.50) if "risk_probability" in df.columns else (df["risk_score"] >= 50.0)).sum())

    return {
        "total_user_days": total_user_days,
        "total_threats": total_threats,
        "total_benign": total_benign,
        "threat_percentage": threat_percentage,
        "average_risk_score": avg_risk_score,
        "maximum_risk_score": max_risk_score,
        "high_risk_count": high_risk_count,
    }


def get_threats_data(df: pd.DataFrame, limit: int = 100, offset: int = 0) -> dict:
    """Extract threat records sorted by highest risk score first."""
    sort_col = "risk_probability" if "risk_probability" in df.columns else "risk_score"
    threats_df = df[df["prediction"] == 1].sort_values(by=sort_col, ascending=False)
    total_threats = len(threats_df)

    sliced = threats_df.iloc[offset : offset + limit] if limit > 0 else threats_df

    return {
        "total_threats": total_threats,
        "returned_records": len(sliced),
        "results": sliced.to_dict(orient="records")
    }


def get_user_aggregations(df: pd.DataFrame, limit: int = 100, offset: int = 0) -> dict:
    """Aggregate predictions per user with risk classification."""
    user_groups = df.groupby("user")
    score_col = "risk_probability" if "risk_probability" in df.columns else "risk_score"

    user_summary_list = []
    high_risk_cnt = 0
    med_risk_cnt = 0
    low_risk_cnt = 0

    for user_id, group in user_groups:
        max_score = round(float(group[score_col].max()), 4)
        avg_score = round(float(group[score_col].mean()), 4)
        threat_days = int((group["prediction"] == 1).sum())
        total_days = len(group)

        # High risk if max score >= 0.5 (50%) or has threat days
        is_high = (max_score >= 0.50) if score_col == "risk_probability" else (max_score >= 50.0)
        is_med = (max_score >= 0.20) if score_col == "risk_probability" else (max_score >= 20.0)

        if is_high or threat_days >= 1:
            category = "High Risk"
            high_risk_cnt += 1
        elif is_med:
            category = "Medium Risk"
            med_risk_cnt += 1
        else:
            category = "Low Risk"
            low_risk_cnt += 1

        status = "Threat" if threat_days > 0 else "Benign"

        user_summary_list.append({
            "user": str(user_id),
            "maximum_risk_score": max_score,
            "average_risk_score": avg_score,
            "number_of_threat_days": threat_days,
            "total_active_days": total_days,
            "status": status,
            "risk_category": category
        })

    # Sort users by maximum risk score descending
    user_summary_list.sort(key=lambda x: x["maximum_risk_score"], reverse=True)

    total_users = len(user_summary_list)
    sliced_users = user_summary_list[offset : offset + limit] if limit > 0 else user_summary_list

    return {
        "total_users": total_users,
        "high_risk_users": high_risk_cnt,
        "medium_risk_users": med_risk_cnt,
        "low_risk_users": low_risk_cnt,
        "returned_users": len(sliced_users),
        "results": sliced_users
    }
