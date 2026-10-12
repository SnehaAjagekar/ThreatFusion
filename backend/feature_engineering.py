import pandas as pd
import numpy as np


# ============================================================
# 49 FEATURES USED BY THE FINAL XGBOOST MODEL
# ============================================================

FEATURE_COLUMNS = [
    "total_events",
    "logon_count",
    "device_count",
    "file_count",
    "email_count",
    "unique_pc_count",
    "after_hours_events",
    "after_hours_ratio",
    "email_size_sum",
    "email_size_mean",
    "email_attachment_total",
    "first_activity_hour",
    "last_activity_hour",
    "active_hours",
    "weekend_events",
    "late_night_events",
    "working_hours_events",
    "late_night_ratio",
    "weekend_ratio",
    "working_hours_ratio",
    "total_events_historical_mean",
    "email_count_historical_mean",
    "file_count_historical_mean",
    "logon_count_historical_mean",
    "device_count_historical_mean",
    "after_hours_events_historical_mean",
    "unique_pc_count_historical_mean",
    "total_events_deviation",
    "email_count_deviation",
    "file_count_deviation",
    "logon_count_deviation",
    "device_count_deviation",
    "after_hours_events_deviation",
    "unique_pc_count_deviation",
    "weekend_historical_mean",
    "weekend_deviation",
    "late_night_historical_mean",
    "late_night_deviation",
    "unique_recipients",
    "unique_senders",
    "emails_with_attachments",
    "large_emails",
    "recipient_diversity",
    "attachment_ratio",
    "large_email_ratio",
    "computers_used",
    "computer_switching",
    "computers_used_historical_mean",
    "computers_used_deviation"
]


# ============================================================
# NORMALIZE ONE ACTIVITY FILE
# ============================================================

def normalize_activity_file(df, event_type):

    df = df.copy()

    # Normalize column names
    df.columns = [
        str(column).strip().lower()
        for column in df.columns
    ]

    normalized = pd.DataFrame(
        index=df.index
    )

    # IMPORTANT:
    # Assign the event type explicitly.
    # This must be a real value, not NaN.
    normalized["event_type"] = event_type

    # Event ID
    if "id" in df.columns:
        normalized["event_id"] = df["id"].values
    else:
        normalized["event_id"] = np.arange(len(df))

    # Timestamp
    if "date" in df.columns:
        normalized["timestamp"] = pd.to_datetime(
            df["date"],
            errors="coerce"
        ).values
    else:
        normalized["timestamp"] = pd.NaT

    # User
    if "user" in df.columns:
        normalized["user"] = (
            df["user"]
            .astype(str)
            .str.strip()
            .values
        )
    else:
        normalized["user"] = None

    # Computer
    if "pc" in df.columns:
        normalized["computer"] = (
            df["pc"]
            .astype(str)
            .str.strip()
            .values
        )
    else:
        normalized["computer"] = None

    # Activity
    if "activity" in df.columns:
        normalized["action"] = (
            df["activity"]
            .astype(str)
            .str.strip()
            .values
        )
    else:
        normalized["action"] = None

    # File name
    if "filename" in df.columns:
        normalized["file_name"] = df["filename"].values
    else:
        normalized["file_name"] = None

    # Sender
    if "from" in df.columns:
        normalized["sender"] = df["from"].values
    else:
        normalized["sender"] = None

    # Recipient
    if "to" in df.columns:
        normalized["recipient"] = df["to"].values
    else:
        normalized["recipient"] = None

    # Email size
    if "size" in df.columns:
        normalized["email_size"] = pd.to_numeric(
            df["size"],
            errors="coerce"
        ).values
    else:
        normalized["email_size"] = np.nan

    # Email attachments
    if "attachments" in df.columns:
        normalized["email_attachment_count"] = (
            pd.to_numeric(
                df["attachments"],
                errors="coerce"
            )
            .fillna(0)
            .values
        )
    else:
        normalized["email_attachment_count"] = 0

    return normalized



# ============================================================
# BUILD COMBINED EVENT DATASET
# ============================================================

def load_activity_data(
    logon_df,
    device_df,
    file_df,
    email_df
):

    logon = normalize_activity_file(
        logon_df,
        "logon"
    )

    device = normalize_activity_file(
        device_df,
        "device"
    )

    file = normalize_activity_file(
        file_df,
        "file"
    )

    email = normalize_activity_file(
        email_df,
        "email"
    )

    events_df = pd.concat(
        [
            logon,
            device,
            file,
            email
        ],
        ignore_index=True
    )

    events_df["timestamp"] = pd.to_datetime(
        events_df["timestamp"],
        errors="coerce"
    )

    events_df = events_df.dropna(
        subset=["timestamp", "user"]
    ).copy()

    events_df["date"] = (
        events_df["timestamp"].dt.floor("D")
    )

    return events_df


# ============================================================
# CREATE USER-DAY FEATURES
# ============================================================

def create_user_day_features(events_df):

    events_df = events_df.copy()

    # --------------------------------------------------------
    # TIME FEATURES
    # --------------------------------------------------------

    events_df["hour"] = (
        events_df["timestamp"].dt.hour
    )

    events_df["weekday"] = (
        events_df["timestamp"].dt.dayofweek
    )

    events_df["is_weekend"] = (
        events_df["weekday"] >= 5
    ).astype("int8")

    events_df["is_late_night"] = (
        events_df["hour"] < 8
    ).astype("int8")

    events_df["is_working_hours"] = (
        (events_df["hour"] >= 8) &
        (events_df["hour"] < 18)
    ).astype("int8")

    # After-hours
    events_df["is_after_hours"] = (
        (events_df["hour"] < 8) |
        (events_df["hour"] >= 18)
    ).astype("int8")

    # --------------------------------------------------------
    # BASIC USER-DAY FEATURES
    # --------------------------------------------------------

    user_day = (
        events_df
        .groupby(["user", "date"])
        .agg(
            total_events=(
                "event_id",
                "count"
            ),

            logon_count=(
                "event_type",
                lambda x: (x == "logon").sum()
            ),

            device_count=(
                "event_type",
                lambda x: (x == "device").sum()
            ),

            file_count=(
                "event_type",
                lambda x: (x == "file").sum()
            ),

            email_count=(
                "event_type",
                lambda x: (x == "email").sum()
            ),

            unique_pc_count=(
                "computer",
                "nunique"
            ),

            after_hours_events=(
                "is_after_hours",
                "sum"
            )
        )
        .reset_index()
    )

    # --------------------------------------------------------
    # TIME FEATURES
    # --------------------------------------------------------

    time_features = (
        events_df
        .groupby(["user", "date"])
        .agg(
            first_activity_hour=(
                "hour",
                "min"
            ),

            last_activity_hour=(
                "hour",
                "max"
            ),

            active_hours=(
                "hour",
                "nunique"
            ),

            weekend_events=(
                "is_weekend",
                "sum"
            ),

            late_night_events=(
                "is_late_night",
                "sum"
            ),

            working_hours_events=(
                "is_working_hours",
                "sum"
            )
        )
        .reset_index()
    )

    user_day = user_day.merge(
        time_features,
        on=["user", "date"],
        how="left"
    )

    # Ratios
    user_day["after_hours_ratio"] = (
        user_day["after_hours_events"]
        /
        user_day["total_events"].clip(lower=1)
    )

    user_day["late_night_ratio"] = (
        user_day["late_night_events"]
        /
        user_day["total_events"].clip(lower=1)
    )

    user_day["weekend_ratio"] = (
        user_day["weekend_events"]
        /
        user_day["total_events"].clip(lower=1)
    )

    user_day["working_hours_ratio"] = (
        user_day["working_hours_events"]
        /
        user_day["total_events"].clip(lower=1)
    )

    # --------------------------------------------------------
    # EMAIL FEATURES
    # --------------------------------------------------------

    email_events = events_df[
        events_df["event_type"] == "email"
    ].copy()

    email_features = (
        email_events
        .groupby(["user", "date"])
        .agg(
            email_size_sum=(
                "email_size",
                "sum"
            ),

            email_size_mean=(
                "email_size",
                "mean"
            ),

            email_attachment_total=(
                "email_attachment_count",
                "sum"
            ),

            unique_recipients=(
                "recipient",
                "nunique"
            ),

            unique_senders=(
                "sender",
                "nunique"
            ),

            emails_with_attachments=(
                "email_attachment_count",
                lambda x: (x > 0).sum()
            ),

            large_emails=(
                "email_size",
                lambda x: (x > 1_000_000).sum()
            )
        )
        .reset_index()
    )

    user_day = user_day.merge(
        email_features,
        on=["user", "date"],
        how="left"
    )

    email_columns = [
        "email_size_sum",
        "email_size_mean",
        "email_attachment_total",
        "unique_recipients",
        "unique_senders",
        "emails_with_attachments",
        "large_emails"
    ]

    user_day[email_columns] = (
        user_day[email_columns]
        .fillna(0)
    )

    # Email ratios
    user_day["recipient_diversity"] = (
        user_day["unique_recipients"]
        /
        user_day["email_count"].clip(lower=1)
    )

    user_day["attachment_ratio"] = (
        user_day["emails_with_attachments"]
        /
        user_day["email_count"].clip(lower=1)
    )

    user_day["large_email_ratio"] = (
        user_day["large_emails"]
        /
        user_day["email_count"].clip(lower=1)
    )

    # --------------------------------------------------------
    # COMPUTER FEATURES
    # --------------------------------------------------------

    computer_features = (
        events_df
        .groupby(["user", "date"])
        .agg(
            computers_used=(
                "computer",
                "nunique"
            )
        )
        .reset_index()
    )

    user_day = user_day.merge(
        computer_features,
        on=["user", "date"],
        how="left"
    )

    user_day["computers_used"] = (
        user_day["computers_used"]
        .fillna(0)
    )

    user_day["computer_switching"] = (
        user_day["computers_used"]
        /
        user_day["total_events"].clip(lower=1)
    )

    # --------------------------------------------------------
    # HISTORICAL BASELINES
    # --------------------------------------------------------

    user_day = user_day.sort_values(
        ["user", "date"]
    ).reset_index(drop=True)

    baseline_features = [
        "total_events",
        "email_count",
        "file_count",
        "logon_count",
        "device_count",
        "after_hours_events",
        "unique_pc_count"
    ]

    for feature in baseline_features:

        baseline_column = (
            f"{feature}_historical_mean"
        )

        user_day[baseline_column] = (
            user_day
            .groupby("user")[feature]
            .transform(
                lambda x:
                x.shift(1)
                .expanding()
                .mean()
            )
        )

        user_day[baseline_column] = (
            user_day[baseline_column]
            .fillna(
                user_day[feature].mean()
            )
        )

        deviation_column = (
            f"{feature}_deviation"
        )

        user_day[deviation_column] = (
            user_day[feature]
            /
            user_day[baseline_column]
            .clip(lower=1)
        )

    # --------------------------------------------------------
    # WEEKEND HISTORICAL FEATURES
    # --------------------------------------------------------

    user_day["weekend_historical_mean"] = (
        user_day
        .groupby("user")["weekend_events"]
        .transform(
            lambda x:
            x.shift(1)
            .expanding()
            .mean()
        )
    )

    user_day["weekend_historical_mean"] = (
        user_day["weekend_historical_mean"]
        .fillna(
            user_day["weekend_events"].mean()
        )
    )

    user_day["weekend_deviation"] = (
        user_day["weekend_events"]
        /
        user_day["weekend_historical_mean"]
        .clip(lower=1)
    )

    # --------------------------------------------------------
    # LATE-NIGHT HISTORICAL FEATURES
    # --------------------------------------------------------

    user_day["late_night_historical_mean"] = (
        user_day
        .groupby("user")["late_night_events"]
        .transform(
            lambda x:
            x.shift(1)
            .expanding()
            .mean()
        )
    )

    user_day["late_night_historical_mean"] = (
        user_day["late_night_historical_mean"]
        .fillna(
            user_day["late_night_events"].mean()
        )
    )

    user_day["late_night_deviation"] = (
        user_day["late_night_events"]
        /
        user_day["late_night_historical_mean"]
        .clip(lower=1)
    )

    # --------------------------------------------------------
    # COMPUTER HISTORICAL FEATURES
    # --------------------------------------------------------

    user_day["computers_used_historical_mean"] = (
        user_day
        .groupby("user")["computers_used"]
        .transform(
            lambda x:
            x.shift(1)
            .expanding()
            .mean()
        )
    )

    user_day["computers_used_historical_mean"] = (
        user_day["computers_used_historical_mean"]
        .fillna(
            user_day["computers_used"].mean()
        )
    )

    user_day["computers_used_deviation"] = (
        user_day["computers_used"]
        /
        user_day[
            "computers_used_historical_mean"
        ].clip(lower=1)
    )

    # --------------------------------------------------------
    # FINAL CLEANUP
    # --------------------------------------------------------

    # Replace infinite values
    user_day = user_day.replace(
        [np.inf, -np.inf],
        0
    )

    # Fill missing values
    user_day = user_day.fillna(0)

    return user_day


# ============================================================
# GET MODEL FEATURES
# ============================================================

def get_model_features(user_day):

    missing_features = [
        feature
        for feature in FEATURE_COLUMNS
        if feature not in user_day.columns
    ]

    if missing_features:

        raise ValueError(
            "Missing required features: "
            + str(missing_features)
        )

    X = user_day[
        FEATURE_COLUMNS
    ].copy()

    X = X.replace(
        [np.inf, -np.inf],
        0
    )

    X = X.fillna(0)

    return X