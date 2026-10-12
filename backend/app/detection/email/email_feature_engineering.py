import os
import re
import pandas as pd
import numpy as np
from typing import Dict, Tuple, Any, List

# Standard Internal Corporate Domain for CERT Insider Threat Dataset
DEFAULT_INTERNAL_DOMAINS = ["dpsi.com", "dpsi.gov", "company.com", "corporate.org"]

EMAIL_FEATURE_COLUMNS = [
    "external_recipient_count",
    "unique_recipient_count",
    "is_external_sender",
    "is_external_recipient",
    "email_size",
    "attachment_count",
    "is_after_hours",
    "is_weekend",
    "external_email_count",
    "total_emails_sent",
    "user_daily_external_emails",
    "user_avg_daily_external_emails",
    "external_email_volume_deviation",
    "user_after_hours_email_ratio",
    "after_hours_deviation",
    "user_avg_attachment_count",
    "attachment_count_deviation",
    "unusually_large_email"
]


def inspect_and_validate_email_csv(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Inspect columns, validate schema, detect missing values, and report statistics
    for an uploaded CERT email.csv file.
    """
    raw_columns = list(df.columns)
    col_map = {str(c).strip().lower(): c for c in raw_columns}

    detected = {
        "user": col_map.get("user") or col_map.get("employee") or col_map.get("user_id"),
        "date": col_map.get("date") or col_map.get("timestamp") or col_map.get("time"),
        "from": col_map.get("from") or col_map.get("sender"),
        "to": col_map.get("to") or col_map.get("recipient") or col_map.get("recipients"),
        "cc": col_map.get("cc"),
        "bcc": col_map.get("bcc"),
        "pc": col_map.get("pc") or col_map.get("computer"),
        "size": col_map.get("size") or col_map.get("email_size"),
        "attachments": col_map.get("attachments") or col_map.get("attachment_count"),
        "id": col_map.get("id") or col_map.get("email_id")
    }

    unavailable = [k for k, v in detected.items() if v is None and k in ["user", "date", "from", "to", "size", "attachments"]]

    total_rows = len(df)
    valid_rows = 0
    invalid_rows = 0

    # Validate timestamps and key fields
    if detected["date"]:
        dates_parsed = pd.to_datetime(df[detected["date"]], errors="coerce")
        invalid_mask = dates_parsed.isna()
        invalid_rows += int(invalid_mask.sum())

    if detected["user"]:
        invalid_user_mask = df[detected["user"]].isna() | (df[detected["user"]].astype(str).str.strip() == "")
        invalid_rows += int(invalid_user_mask.sum())

    valid_rows = max(0, total_rows - invalid_rows)

    return {
        "total_rows": total_rows,
        "valid_rows": valid_rows,
        "invalid_rows": invalid_rows,
        "detected_columns": {k: v for k, v in detected.items() if v is not None},
        "raw_columns": raw_columns,
        "unavailable_fields": unavailable,
    }


def parse_recipients(recipient_str: Any) -> List[str]:
    """Parse comma/semicolon separated email addresses."""
    if pd.isna(recipient_str) or not recipient_str:
        return []
    s = str(recipient_str)
    # split by comma, semicolon, space
    parts = re.split(r"[;, ]+", s)
    return [p.strip().lower() for p in parts if "@" in p]


def is_external_email(email_address: str, internal_domains: List[str] = DEFAULT_INTERNAL_DOMAINS) -> bool:
    """Check if an email address belongs to an external domain."""
    if not email_address or "@" not in email_address:
        return False
    domain = email_address.split("@")[-1].lower()
    return not any(domain == d or domain.endswith("." + d) for d in internal_domains)


def process_email_dataframe(df: pd.DataFrame, internal_domains: List[str] = DEFAULT_INTERNAL_DOMAINS) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """
    Cleans raw email dataset and extracts email features per record and per user-day.
    """
    df = df.copy()
    col_map = {str(c).strip().lower(): c for c in df.columns}

    user_col = col_map.get("user") or col_map.get("employee") or "user"
    date_col = col_map.get("date") or col_map.get("timestamp") or "date"
    from_col = col_map.get("from") or col_map.get("sender") or "from"
    to_col = col_map.get("to") or col_map.get("recipient") or "to"
    cc_col = col_map.get("cc")
    bcc_col = col_map.get("bcc")
    size_col = col_map.get("size")
    att_col = col_map.get("attachments")

    # Clean dates and user IDs
    df["timestamp"] = pd.to_datetime(df[date_col] if date_col in df.columns else pd.Series(), errors="coerce")
    df["date_str"] = df["timestamp"].dt.strftime("%Y-%m-%d")
    df["user_id"] = df[user_col].astype(str).str.strip() if user_col in df.columns else "UNKNOWN"

    df = df.dropna(subset=["timestamp", "user_id"]).copy()

    # Extract email specific attributes
    def get_all_recipients(row):
        recs = parse_recipients(row.get(to_col, ""))
        if cc_col and cc_col in row:
            recs.extend(parse_recipients(row.get(cc_col, "")))
        if bcc_col and bcc_col in row:
            recs.extend(parse_recipients(row.get(bcc_col, "")))
        return recs

    df["recipients_list"] = df.apply(get_all_recipients, axis=1)
    df["unique_recipient_count"] = df["recipients_list"].apply(len)

    df["sender_str"] = df[from_col].astype(str).str.strip().str.lower() if from_col in df.columns else ""
    df["is_external_sender"] = df["sender_str"].apply(lambda s: is_external_email(s, internal_domains)).astype(int)

    def count_external_recipients(rec_list):
        return sum(1 for r in rec_list if is_external_email(r, internal_domains))

    df["external_recipient_count"] = df["recipients_list"].apply(count_external_recipients)
    df["is_external_recipient"] = (df["external_recipient_count"] > 0).astype(int)

    # Size & Attachment features
    if size_col and size_col in df.columns:
        df["email_size"] = pd.to_numeric(df[size_col], errors="coerce").fillna(0)
    else:
        df["email_size"] = 0.0

    if att_col and att_col in df.columns:
        df["attachment_count"] = pd.to_numeric(df[att_col], errors="coerce").fillna(0)
    else:
        df["attachment_count"] = 0

    # Time features
    df["hour"] = df["timestamp"].dt.hour
    df["dayofweek"] = df["timestamp"].dt.dayofweek
    df["is_after_hours"] = ((df["hour"] < 7) | (df["hour"] >= 18)).astype(int)
    df["is_weekend"] = (df["dayofweek"] >= 5).astype(int)

    # Aggregations per User-Day for baseline anomaly calculation
    user_day_group = df.groupby(["user_id", "date_str"]).agg(
        total_emails_sent=("timestamp", "count"),
        external_email_count=("is_external_recipient", "sum"),
        external_recipient_total=("external_recipient_count", "sum"),
        after_hours_count=("is_after_hours", "sum"),
        weekend_count=("is_weekend", "sum"),
        total_email_size=("email_size", "sum"),
        total_attachments=("attachment_count", "sum")
    ).reset_index()

    # User Baselines (across all days for each user)
    user_baselines = user_day_group.groupby("user_id").agg(
        user_avg_daily_external_emails=("external_email_count", "mean"),
        user_avg_daily_emails=("total_emails_sent", "mean"),
        user_after_hours_ratio=("after_hours_count", lambda x: (x.sum() / max(1, len(x)))),
        user_avg_attachment_count=("total_attachments", "mean"),
        user_avg_email_size=("total_email_size", "mean")
    ).reset_index()

    # Merge baselines back to user-day dataset
    user_day_features = pd.merge(user_day_group, user_baselines, on="user_id", how="left")

    # Compute Anomaly & Deviation Features
    user_day_features["external_email_volume_deviation"] = (
        user_day_features["external_email_count"] - user_day_features["user_avg_daily_external_emails"]
    ).clip(lower=0)

    user_day_features["after_hours_deviation"] = (
        user_day_features["after_hours_count"] - user_day_features["user_after_hours_ratio"]
    ).clip(lower=0)

    user_day_features["attachment_count_deviation"] = (
        user_day_features["total_attachments"] - user_day_features["user_avg_attachment_count"]
    ).clip(lower=0)

    user_day_features["unusually_large_email"] = (
        user_day_features["total_email_size"] > (user_day_features["user_avg_email_size"] * 2.5 + 50000)
    ).astype(int)

    return df, user_day_features
