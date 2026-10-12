import pandas as pd
import numpy as np

from feature_engineering import (
    load_activity_data,
    create_user_day_features,
    get_model_features,
    FEATURE_COLUMNS
)


# ============================================================
# DATASET PATH
# ============================================================

BASE = r"C:\Users\SnehaAj\OneDrive\Desktop\InsiderThreatNew\insider-threat-data"

LOGON_PATH = BASE + r"\logon.csv"
DEVICE_PATH = BASE + r"\device.csv"
FILE_PATH = BASE + r"\file.csv"
EMAIL_PATH = BASE + r"\email.csv"


# ============================================================
# LOAD CSV FILES
# ============================================================

print("=" * 70)
print("LOADING DATA")
print("=" * 70)

print("\nLoading logon.csv...")
logon_df = pd.read_csv(LOGON_PATH)

print("Loading device.csv...")
device_df = pd.read_csv(DEVICE_PATH)

print("Loading file.csv...")
file_df = pd.read_csv(FILE_PATH)

print("Loading email.csv...")
email_df = pd.read_csv(EMAIL_PATH)


# ============================================================
# RAW DATA INFORMATION
# ============================================================

print("\nRAW DATA SHAPES")
print("-" * 70)

print("Logon :", logon_df.shape)
print("Device:", device_df.shape)
print("File  :", file_df.shape)
print("Email :", email_df.shape)


# ============================================================
# COMBINE ACTIVITY DATA
# ============================================================

print("\n" + "=" * 70)
print("COMBINING ACTIVITY DATA")
print("=" * 70)

events_df = load_activity_data(
    logon_df,
    device_df,
    file_df,
    email_df
)

print("\nCombined events shape:")
print(events_df.shape)


# ============================================================
# CHECK EVENT TYPES
# ============================================================

print("\nEvent types:")
print(events_df["event_type"].value_counts(dropna=False))

print("\nEvent type unique values:")
print(events_df["event_type"].unique())

print("\nFirst 10 event types:")
print(
    events_df["event_type"]
    .head(10)
    .tolist()
)


# ============================================================
# VERIFY EVENT TYPE COUNTS
# ============================================================

print("\n" + "=" * 70)
print("VERIFYING EVENT TYPE COUNTS")
print("=" * 70)

expected_event_types = {
    "logon": len(logon_df),
    "device": len(device_df),
    "file": len(file_df),
    "email": len(email_df)
}

event_type_counts = (
    events_df["event_type"]
    .value_counts()
    .to_dict()
)

event_type_test_passed = True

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

print("\nUser-day shape:")
print(user_day.shape)


# ============================================================
# USER-DAY FEATURE SAMPLE
# ============================================================

print("\nUser-day feature sample:")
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
# GET FINAL 49 MODEL FEATURES
# ============================================================

print("\n" + "=" * 70)
print("CHECKING 49 MODEL FEATURES")
print("=" * 70)

X = get_model_features(
    user_day
)

print("\nFeature matrix shape:")
print(X.shape)

print("\nNumber of features:")
print(len(FEATURE_COLUMNS))


# ============================================================
# CHECK MISSING FEATURES
# ============================================================

missing_features = [
    feature
    for feature in FEATURE_COLUMNS
    if feature not in user_day.columns
]

print("\nMissing features:")
print(missing_features)


# ============================================================
# CHECK MISSING VALUES
# ============================================================

missing_values = (
    X.isna()
    .sum()
    .sum()
)

print("\nMissing values:")
print(missing_values)


# ============================================================
# CHECK INFINITE VALUES
# ============================================================

infinite_values = np.isinf(
    X.to_numpy()
).sum()

print("\nInfinite values:")
print(infinite_values)


# ============================================================
# CHECK FEATURE ORDER
# ============================================================

print("\n" + "=" * 70)
print("FEATURE ORDER")
print("=" * 70)

for i, feature in enumerate(
    FEATURE_COLUMNS,
    start=1
):
    print(
        f"{i:02d}. {feature}"
    )


# ============================================================
# CHECK FEATURE DATATYPES
# ============================================================

print("\n" + "=" * 70)
print("FEATURE DATATYPES")
print("=" * 70)

print(
    X.dtypes.value_counts()
)


# ============================================================
# FINAL VALIDATION
# ============================================================

print("\n" + "=" * 70)
print("FINAL VALIDATION")
print("=" * 70)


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


print(
    "\nEvent type test:",
    "PASSED" if event_type_test_passed else "FAILED"
)

print(
    "Feature count test:",
    "PASSED" if feature_count_test else "FAILED"
)

print(
    "Missing feature test:",
    "PASSED" if missing_feature_test else "FAILED"
)

print(
    "Missing value test:",
    "PASSED" if missing_value_test else "FAILED"
)

print(
    "Infinite value test:",
    "PASSED" if infinite_value_test else "FAILED"
)

print(
    "Feature matrix test:",
    "PASSED" if feature_matrix_test else "FAILED"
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
)


print("\n" + "=" * 70)

if all_tests_passed:

    print("ALL TESTS PASSED")
    print("FEATURE ENGINEERING IS READY")

else:

    print("TESTS FAILED")
    print("DO NOT PROCEED TO PREDICTOR YET")

print("=" * 70)

