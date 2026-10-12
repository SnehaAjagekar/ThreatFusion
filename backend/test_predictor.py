import os
import sys
import pandas as pd
import numpy as np


# ============================================================
# BACKEND PATH
# ============================================================

BACKEND_DIR = os.path.dirname(
    os.path.abspath(__file__)
)

sys.path.insert(
    0,
    BACKEND_DIR
)


# ============================================================
# IMPORT PROJECT FUNCTIONS
# ============================================================

from feature_engineering import (
    load_activity_data,
    create_user_day_features,
    get_model_features,
    FEATURE_COLUMNS
)

from predictor import (
    predict_user_day
)


# ============================================================
# DATASET PATH
# ============================================================

PROJECT_ROOT = os.path.dirname(
    BACKEND_DIR
)

BASE = os.path.join(
    PROJECT_ROOT,
    "insider-threat-data"
)

LOGON_PATH = os.path.join(
    BASE,
    "logon.csv"
)

DEVICE_PATH = os.path.join(
    BASE,
    "device.csv"
)

FILE_PATH = os.path.join(
    BASE,
    "file.csv"
)

EMAIL_PATH = os.path.join(
    BASE,
    "email.csv"
)


# ============================================================
# CHECK DATA FILES
# ============================================================

print("=" * 70)
print("CHECKING DATA FILES")
print("=" * 70)

paths = {
    "logon": LOGON_PATH,
    "device": DEVICE_PATH,
    "file": FILE_PATH,
    "email": EMAIL_PATH
}

for name, path in paths.items():

    if not os.path.exists(path):

        raise FileNotFoundError(
            f"{name}.csv not found:\n{path}"
        )

    print(
        f"{name:8s}: FOUND"
    )


# ============================================================
# CHECK MODEL FILES
# ============================================================

MODEL_DIR = os.path.join(
    BACKEND_DIR,
    "models_store"
)

MODEL_FILES = {
    "XGBoost model":
        os.path.join(
            MODEL_DIR,
            "xgboost_model.joblib"
        ),

    "Threshold":
        os.path.join(
            MODEL_DIR,
            "xgboost_threshold.joblib"
        ),

    "Feature columns":
        os.path.join(
            MODEL_DIR,
            "feature_columns.joblib"
        )
}


print("\n" + "=" * 70)
print("CHECKING MODEL FILES")
print("=" * 70)

for name, path in MODEL_FILES.items():

    if not os.path.exists(path):

        raise FileNotFoundError(
            f"{name} not found:\n{path}"
        )

    print(
        f"{name:18s}: FOUND"
    )


# ============================================================
# LOAD ACTIVITY DATA
# ============================================================

print("\n" + "=" * 70)
print("LOADING ACTIVITY DATA")
print("=" * 70)

print("\nLoading logon.csv...")
logon_df = pd.read_csv(LOGON_PATH)

print("Loading device.csv...")
device_df = pd.read_csv(DEVICE_PATH)

print("Loading file.csv...")
file_df = pd.read_csv(FILE_PATH)

print("Loading email.csv...")
email_df = pd.read_csv(EMAIL_PATH)

print("\nCombining activity data...")
events_df = load_activity_data(
    logon_df,
    device_df,
    file_df,
    email_df
)

print(
    "\nCombined events shape:"
)

print(
    events_df.shape
)


# ============================================================
# CHECK EVENT TYPES
# ============================================================

print("\n" + "=" * 70)
print("CHECKING EVENT TYPES")
print("=" * 70)

print("\nEvent types:")

print(
    events_df["event_type"]
    .value_counts(dropna=False)
)

print("\nUnique event types:")

print(
    events_df["event_type"]
    .unique()
)


# ============================================================
# VERIFY EVENT TYPES
# ============================================================

expected_event_types = {
    "logon": 854859,
    "device": 405380,
    "file": 445581,
    "email": 2629979
}

event_type_counts = (
    events_df["event_type"]
    .value_counts()
    .to_dict()
)

event_type_test_passed = True

print("\nEvent type counts:")

for event_type, expected_count in expected_event_types.items():

    actual_count = event_type_counts.get(
        event_type,
        0
    )

    print(
        f"{event_type:8s} | "
        f"Expected: {expected_count:,} | "
        f"Actual: {actual_count:,}"
    )

    if actual_count != expected_count:
        event_type_test_passed = False


# ============================================================
# CREATE USER-DAY FEATURES
# ============================================================

print("\n" + "=" * 70)
print("CREATING USER-DAY FEATURES")
print("=" * 70)

user_day = create_user_day_features(
    events_df
)

print(
    "\nUser-day shape:"
)

print(
    user_day.shape
)


# ============================================================
# CHECK USER-DAY DATA
# ============================================================

print("\nUser-day sample:")

print(
    user_day[
        [
            "user",
            "date",
            "total_events",
            "logon_count",
            "device_count",
            "file_count",
            "email_count"
        ]
    ]
    .head(10)
    .to_string(index=False)
)


# ============================================================
# GET MODEL FEATURES
# ============================================================

print("\n" + "=" * 70)
print("CHECKING MODEL FEATURES")
print("=" * 70)

X = get_model_features(
    user_day
)

print(
    "\nFeature matrix shape:"
)

print(
    X.shape
)

print(
    "\nNumber of features:"
)

print(
    len(FEATURE_COLUMNS)
)


# ============================================================
# CHECK FEATURES
# ============================================================

missing_features = [
    feature
    for feature in FEATURE_COLUMNS
    if feature not in user_day.columns
]

print("\nMissing features:")

print(
    missing_features
)


# ============================================================
# CHECK MISSING VALUES
# ============================================================

missing_values = (
    X.isna()
    .sum()
    .sum()
)

print("\nMissing values:")

print(
    missing_values
)


# ============================================================
# CHECK INFINITE VALUES
# ============================================================

infinite_values = np.isinf(
    X.to_numpy()
).sum()

print("\nInfinite values:")

print(
    infinite_values
)


# ============================================================
# FEATURE VALIDATION
# ============================================================

feature_count_test = (
    len(FEATURE_COLUMNS) == 49
)

missing_feature_test = (
    len(missing_features) == 0
)

missing_value_test = (
    missing_values == 0
)

infinite_value_test = (
    infinite_values == 0
)

feature_matrix_test = (
    X.shape[1] == 49
)


print("\nFeature validation:")

print(
    "Feature count test:",
    "PASSED"
    if feature_count_test
    else "FAILED"
)

print(
    "Missing feature test:",
    "PASSED"
    if missing_feature_test
    else "FAILED"
)

print(
    "Missing value test:",
    "PASSED"
    if missing_value_test
    else "FAILED"
)

print(
    "Infinite value test:",
    "PASSED"
    if infinite_value_test
    else "FAILED"
)

print(
    "Feature matrix test:",
    "PASSED"
    if feature_matrix_test
    else "FAILED"
)


# ============================================================
# RUN PREDICTOR
# ============================================================

print("\n" + "=" * 70)
print("RUNNING XGBOOST PREDICTOR")
print("=" * 70)

print(
    "\nGenerating predictions..."
)

results = predict_user_day(
    events_df
)

print(
    "\nPrediction completed."
)


# ============================================================
# RESULT INFORMATION
# ============================================================

print("\n" + "=" * 70)
print("PREDICTION RESULTS")
print("=" * 70)

print(
    "\nResult shape:"
)

print(
    results.shape
)

print(
    "\nExpected result shape:"
)

print(
    f"({len(user_day)}, 6)"
)


# ============================================================
# RESULT SAMPLE
# ============================================================

print("\nFirst 10 predictions:")

print(
    results
    .head(10)
    .to_string(index=False)
)


# ============================================================
# CHECK RESULT COLUMNS
# ============================================================

required_columns = {
    "user",
    "date",
    "risk_probability",
    "risk_score",
    "prediction",
    "status"
}

missing_result_columns = (
    required_columns
    - set(results.columns)
)

print("\nMissing result columns:")

print(
    missing_result_columns
)

result_columns_test = (
    len(missing_result_columns) == 0
)

print(
    "Result columns test:",
    "PASSED"
    if result_columns_test
    else "FAILED"
)


# ============================================================
# CHECK RISK PROBABILITY
# ============================================================

print("\n" + "=" * 70)
print("CHECKING RISK PROBABILITY")
print("=" * 70)

print(
    f"\nMinimum probability: "
    f"{results['risk_probability'].min():.6f}"
)

print(
    f"Maximum probability: "
    f"{results['risk_probability'].max():.6f}"
)

probability_test = (
    results["risk_probability"]
    .between(0, 1)
    .all()
)

print(
    "\nRisk probability test:",
    "PASSED"
    if probability_test
    else "FAILED"
)


# ============================================================
# CHECK RISK SCORE
# ============================================================

print("\n" + "=" * 70)
print("CHECKING RISK SCORE")
print("=" * 70)

print(
    f"\nMinimum risk score: "
    f"{results['risk_score'].min():.2f}"
)

print(
    f"Maximum risk score: "
    f"{results['risk_score'].max():.2f}"
)

risk_score_test = (
    results["risk_score"]
    .between(0, 100)
    .all()
)

print(
    "\nRisk score test:",
    "PASSED"
    if risk_score_test
    else "FAILED"
)


# ============================================================
# CHECK PREDICTION VALUES
# ============================================================

print("\n" + "=" * 70)
print("CHECKING PREDICTIONS")
print("=" * 70)

print("\nPrediction distribution:")

print(
    results["prediction"]
    .value_counts()
    .sort_index()
)

prediction_value_test = (
    set(
        results["prediction"]
        .unique()
    )
    .issubset({0, 1})
)

print(
    "\nPrediction value test:",
    "PASSED"
    if prediction_value_test
    else "FAILED"
)


# ============================================================
# CHECK STATUS
# ============================================================

print("\nStatus distribution:")

print(
    results["status"]
    .value_counts()
)

status_value_test = (
    set(
        results["status"]
        .unique()
    )
    .issubset(
        {
            "Threat",
            "Benign"
        }
    )
)

print(
    "\nStatus test:",
    "PASSED"
    if status_value_test
    else "FAILED"
)


# ============================================================
# CHECK RESULT ROW COUNT
# ============================================================

row_count_test = (
    len(results)
    == len(user_day)
)

print(
    "\nResult row count test:",
    "PASSED"
    if row_count_test
    else "FAILED"
)


# ============================================================
# OVERALL RESULT
# ============================================================

all_tests_passed = (
    event_type_test_passed
    and feature_count_test
    and missing_feature_test
    and missing_value_test
    and infinite_value_test
    and feature_matrix_test
    and result_columns_test
    and probability_test
    and risk_score_test
    and prediction_value_test
    and status_value_test
    and row_count_test
)


print("\n" + "=" * 70)

if all_tests_passed:

    print("ALL PREDICTOR TESTS PASSED")
    print("PREDICTOR IS READY")

else:

    print("PREDICTOR TESTS FAILED")
    print("DO NOT PROCEED TO FASTAPI")

print("=" * 70)

