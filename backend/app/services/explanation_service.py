
import os
import sys
from functools import lru_cache

import numpy as np
import pandas as pd
import shap
import joblib


# ============================================================
# PATH SETUP
# ============================================================

BACKEND_DIR = os.path.dirname(
    os.path.dirname(
        os.path.dirname(
            os.path.abspath(__file__)
        )
    )
)

if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


# ============================================================
# EXISTING PROJECT IMPORTS
# ============================================================

from feature_engineering import (
    load_activity_data,
    create_user_day_features,
    get_model_features
)

from predictor import (
    model,
    threshold,
    feature_columns
)


# ============================================================
# DATA PATHS
# ============================================================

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

FEATURES_CACHE_PATH = os.path.join(
    PROCESSED_DIR,
    "user_day_features.joblib"
)

LOGON_PATH = os.path.join(
    DATA_DIR,
    "logon.csv"
)

DEVICE_PATH = os.path.join(
    DATA_DIR,
    "device.csv"
)

FILE_PATH = os.path.join(
    DATA_DIR,
    "file.csv"
)

EMAIL_PATH = os.path.join(
    DATA_DIR,
    "email.csv"
)


# ============================================================
# SHAP EXPLAINER
# ============================================================

explainer = shap.TreeExplainer(model)


# ============================================================
# LOAD AND ENGINEER USER-DAY DATA
# ============================================================

@lru_cache(maxsize=1)
def get_user_day_dataset():
    """
    Load pre-computed user-day features from processed cache
    if available, otherwise generate and cache from raw CSVs.
    """

    os.makedirs(PROCESSED_DIR, exist_ok=True)

    # --------------------------------------------------------
    # 1. Fast path: Load from serialized cache (~0.3s)
    # --------------------------------------------------------
    if os.path.exists(FEATURES_CACHE_PATH):
        try:
            return joblib.load(FEATURES_CACHE_PATH)
        except Exception:
            pass

    # --------------------------------------------------------
    # 2. Slow fallback: Load raw datasets and recompute
    # --------------------------------------------------------
    logon_df = pd.read_csv(LOGON_PATH)
    device_df = pd.read_csv(DEVICE_PATH)
    file_df = pd.read_csv(FILE_PATH)
    email_df = pd.read_csv(EMAIL_PATH)

    events_df = load_activity_data(
        logon_df,
        device_df,
        file_df,
        email_df
    )

    user_day = create_user_day_features(
        events_df
    )

    try:
        joblib.dump(user_day, FEATURES_CACHE_PATH, compress=3)
    except Exception:
        pass

    return user_day


# ============================================================
# GET MODEL INPUT
# ============================================================

def get_user_day_features(
    user: str,
    date: str
):
    """
    Find the exact user-day and prepare
    the same model features used during prediction.
    """

    # --------------------------------------------------------
    # Get engineered user-day dataset
    # --------------------------------------------------------

    user_day = get_user_day_dataset()

    # --------------------------------------------------------
    # Convert requested date
    # --------------------------------------------------------

    try:
        requested_date = pd.to_datetime(
            date
        ).normalize()

    except Exception:
        raise ValueError(
            f"Invalid date format: {date}"
        )

    # --------------------------------------------------------
    # Make a copy before modifying
    # --------------------------------------------------------

    user_day = user_day.copy()

    user_day["date"] = pd.to_datetime(
        user_day["date"]
    ).dt.normalize()

    # --------------------------------------------------------
    # Check whether user exists
    # --------------------------------------------------------

    if not (
        user_day["user"] == user
    ).any():

        raise ValueError(
            f"User '{user}' does not exist."
        )

    # --------------------------------------------------------
    # Find exact user-day
    # --------------------------------------------------------

    matching_rows = user_day[
        (user_day["user"] == user)
        &
        (user_day["date"] == requested_date)
    ]

    if matching_rows.empty:
        raise ValueError(
            f"No user-day found for user '{user}' "
            f"and date '{date}'."
        )

    # --------------------------------------------------------
    # There should be only one row
    # --------------------------------------------------------

    user_day_row = matching_rows.iloc[
        [0]
    ].copy()

    # --------------------------------------------------------
    # Create model features
    # --------------------------------------------------------

    X = get_model_features(
        user_day_row
    )

    # ========================================================
    # FEATURE VALIDATION
    # ========================================================

    missing_features = [
        feature
        for feature in feature_columns
        if feature not in X.columns
    ]

    if missing_features:
        raise ValueError(
            f"Missing model features: {missing_features}"
        )

    # --------------------------------------------------------
    # Use EXACT trained feature order
    # --------------------------------------------------------

    X = X[
        feature_columns
    ].copy()

    # --------------------------------------------------------
    # Validate feature count
    # --------------------------------------------------------

    if X.shape[1] != 49:
        raise ValueError(
            f"Expected 49 features, "
            f"but received {X.shape[1]}."
        )

    # --------------------------------------------------------
    # Check missing values
    # --------------------------------------------------------

    if X.isna().sum().sum() > 0:
        raise ValueError(
            "Model input contains missing values."
        )

    # --------------------------------------------------------
    # Check infinite values
    # --------------------------------------------------------

    if np.isinf(
        X.to_numpy()
    ).sum() > 0:

        raise ValueError(
            "Model input contains infinite values."
        )

    return (
        user_day_row,
        X
    )


# ============================================================
# SHAP EXPLANATION
# ============================================================

def get_user_day_explanation(
    user: str,
    date: str,
    top_n: int = 10
):
    """
    Generate a SHAP explanation for one user-day.

    Returns:
    - risk probability
    - risk score
    - prediction
    - threat/benign status
    - top feature contributions
    """

    # --------------------------------------------------------
    # Get exact user-day and model features
    # --------------------------------------------------------

    user_day_row, X = get_user_day_features(
        user=user,
        date=date
    )

    # --------------------------------------------------------
    # XGBoost prediction
    # --------------------------------------------------------

    probability = float(
        model.predict_proba(X)[0, 1]
    )

    prediction = int(
        probability >= threshold
    )

    risk_score = float(
        probability * 100
    )

    status = (
        "Threat"
        if prediction == 1
        else "Benign"
    )

    # --------------------------------------------------------
    # Calculate SHAP values
    # --------------------------------------------------------

    shap_output = explainer.shap_values(
        X
    )

    # --------------------------------------------------------
    # Handle different SHAP output formats
    # --------------------------------------------------------

    if isinstance(
        shap_output,
        list
    ):

        if len(shap_output) == 2:
            shap_values = np.asarray(
                shap_output[1]
            )
        else:
            shap_values = np.asarray(
                shap_output[0]
            )

    else:

        shap_values = np.asarray(
            shap_output
        )

    # --------------------------------------------------------
    # Ensure 2D shape
    # --------------------------------------------------------

    if shap_values.ndim == 1:
        shap_values = shap_values.reshape(
            1,
            -1
        )

    # --------------------------------------------------------
    # Validate SHAP feature count
    # --------------------------------------------------------

    if shap_values.shape[1] != 49:
        raise ValueError(
            f"Expected SHAP values for 49 features, "
            f"but received {shap_values.shape[1]}."
        )

    # ========================================================
    # CREATE FEATURE CONTRIBUTIONS
    # ========================================================

    feature_impacts = []

    for feature, shap_value in zip(
        feature_columns,
        shap_values[0]
    ):

        shap_value = float(
            shap_value
        )

        # Positive SHAP = increases threat risk
        if shap_value > 0:
            impact = "increases_risk"

        # Negative SHAP = decreases threat risk
        elif shap_value < 0:
            impact = "decreases_risk"

        # Zero = no meaningful contribution
        else:
            impact = "no_impact"

        feature_impacts.append(
            {
                "feature": feature,
                "shap_value": shap_value,
                "impact": impact
            }
        )

    # --------------------------------------------------------
    # Sort by strongest contribution
    # --------------------------------------------------------

    feature_impacts.sort(
        key=lambda item: abs(
            item["shap_value"]
        ),
        reverse=True
    )

    # --------------------------------------------------------
    # Return top features
    # --------------------------------------------------------

    top_features = feature_impacts[
        :top_n
    ]

    # ========================================================
    # FINAL RESPONSE
    # ========================================================

    return {
        "user": str(user),

        "date": str(
            user_day_row.iloc[0]["date"].date()
        ),

        "risk_probability": probability,

        "risk_score": risk_score,

        "prediction": prediction,

        "status": status,

        "top_features": top_features
    }

