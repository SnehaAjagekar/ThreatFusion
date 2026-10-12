import os
import joblib
import pandas as pd
import numpy as np

from feature_engineering import (
    create_user_day_features,
    get_model_features
)


# ============================================================
# PATHS
# ============================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_DIR = os.path.join(
    BASE_DIR,
    "models_store"
)

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "xgboost_model.joblib"
)

THRESHOLD_PATH = os.path.join(
    MODEL_DIR,
    "xgboost_threshold.joblib"
)

FEATURE_COLUMNS_PATH = os.path.join(
    MODEL_DIR,
    "feature_columns.joblib"
)


# ============================================================
# CHECK MODEL FILES
# ============================================================

if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(
        f"XGBoost model not found: {MODEL_PATH}"
    )

if not os.path.exists(THRESHOLD_PATH):
    raise FileNotFoundError(
        f"Threshold file not found: {THRESHOLD_PATH}"
    )

if not os.path.exists(FEATURE_COLUMNS_PATH):
    raise FileNotFoundError(
        f"Feature columns file not found: {FEATURE_COLUMNS_PATH}"
    )


# ============================================================
# LOAD TRAINED MODEL
# ============================================================

model = joblib.load(MODEL_PATH)

threshold = joblib.load(
    THRESHOLD_PATH
)

feature_columns = joblib.load(
    FEATURE_COLUMNS_PATH
)


# ============================================================
# VALIDATE MODEL ARTIFACTS
# ============================================================

if not isinstance(feature_columns, list):
    feature_columns = list(feature_columns)

print("XGBoost model loaded successfully.")
print(f"Number of model features: {len(feature_columns)}")
print(f"Prediction threshold: {threshold}")


# ============================================================
# PREDICTION FUNCTION
# ============================================================

def predict_user_day(events_df: pd.DataFrame) -> pd.DataFrame:
    """
    Generate insider-threat predictions for user-day activity.

    Parameters
    ----------
    events_df : pd.DataFrame
        Combined and normalized activity events.

    Returns
    -------
    pd.DataFrame
        Prediction results containing:

        user
        date
        risk_probability
        risk_score
        prediction
        status
    """

    # --------------------------------------------------------
    # 1. Create user-day behavioral features
    # --------------------------------------------------------

    user_day = create_user_day_features(
        events_df
    )

    # --------------------------------------------------------
    # 2. Extract the 49 model features
    # --------------------------------------------------------

    X = get_model_features(
        user_day
    )

    # --------------------------------------------------------
    # 3. Check for missing model features
    # --------------------------------------------------------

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
    # 4. Arrange features in exact training order
    # --------------------------------------------------------

    X = X[
        feature_columns
    ]

    # --------------------------------------------------------
    # 5. Validate model input
    # --------------------------------------------------------

    if X.isna().sum().sum() > 0:
        raise ValueError(
            "Model input contains missing values."
        )

    if np.isinf(
        X.to_numpy()
    ).sum() > 0:
        raise ValueError(
            "Model input contains infinite values."
        )

    # --------------------------------------------------------
    # 6. Get threat probability
    # --------------------------------------------------------

    probabilities = model.predict_proba(
        X
    )[:, 1]

    # --------------------------------------------------------
    # 7. Apply trained threshold
    # --------------------------------------------------------

    predictions = (
        probabilities >= threshold
    ).astype(int)

    # --------------------------------------------------------
    # 8. Create prediction results
    # --------------------------------------------------------

    results = user_day[
        ["user", "date"]
    ].copy()

    results["risk_probability"] = probabilities

    results["risk_score"] = (
        probabilities * 100
    )

    results["prediction"] = predictions

    results["status"] = np.where(
        predictions == 1,
        "Threat",
        "Benign"
    )

    return results

