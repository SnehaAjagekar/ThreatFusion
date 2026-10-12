import os
import sys
import io
import pandas as pd
import pytest

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.detection.email.email_feature_engineering import (
    inspect_and_validate_email_csv, process_email_dataframe, is_external_email, parse_recipients
)
from app.detection.email.email_detector import ExternalEmailDetector
from app.services.risk_fusion_service import calculate_unified_risk, get_unified_user_risk_profiles


def test_is_external_email():
    assert is_external_email("john.doe@dpsi.com") == False
    assert is_external_email("attacker@external.org") == True
    assert is_external_email("test@dpsi.gov") == False


def test_parse_recipients():
    recs = parse_recipients("user1@dpsi.com; user2@external.com, user3@gmail.com")
    assert len(recs) == 3
    assert "user2@external.com" in recs


def test_email_csv_validation():
    mock_csv = pd.DataFrame({
        "id": ["1", "2"],
        "date": ["2010-01-04 08:30:00", "2010-01-04 19:15:00"],
        "user": ["AAE0190", "ABC0174"],
        "pc": ["PC-100", "PC-200"],
        "to": ["user2@dpsi.com", "external@vendor.com; partner@other.com"],
        "from": ["aae0190@dpsi.com", "abc0174@dpsi.com"],
        "size": [1024, 50000],
        "attachments": [0, 2]
    })

    inspection = inspect_and_validate_email_csv(mock_csv)
    assert inspection["total_rows"] == 2
    assert inspection["valid_rows"] == 2
    assert inspection["invalid_rows"] == 0
    assert "user" in inspection["detected_columns"]

    df_proc, user_day_df = process_email_dataframe(mock_csv)
    assert len(df_proc) == 2
    assert "external_recipient_count" in df_proc.columns
    assert user_day_df["external_email_count"].iloc[1] == 1


def test_external_email_detector():
    detector = ExternalEmailDetector()
    sample_user_day = pd.Series({
        "user_id": "ABC0174",
        "date_str": "2010-01-06",
        "external_email_count": 10,
        "external_recipient_total": 15,
        "after_hours_count": 5,
        "weekend_count": 0,
        "external_email_volume_deviation": 7,
        "after_hours_deviation": 4,
        "attachment_count_deviation": 2,
        "unusually_large_email": 1,
        "total_emails_sent": 15,
        "total_attachments": 3
    })

    res = detector.predict_user_day(sample_user_day)
    assert res["user_id"] == "ABC0174"
    assert res["risk_score"] > 60.0
    assert res["classification"] in ["HIGH", "CRITICAL"]
    assert res["severity"] in ["High", "Critical"]
    assert len(res["indicators"]) > 0


def test_risk_fusion_calculation():
    score1 = calculate_unified_risk(insider_risk=80.0, email_risk=75.0)
    score2 = calculate_unified_risk(insider_risk=10.0, email_risk=20.0)

    assert score1 >= 80.0
    assert score2 < 30.0

    unified_profiles = get_unified_user_risk_profiles([
        {"user_id": "ABC0174", "risk_score": 85.0, "severity": "Critical"}
    ])
    assert len(unified_profiles) > 0
    assert "unified_threatfusion_risk" in unified_profiles[0]
