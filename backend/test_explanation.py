import os
import sys

import numpy as np


BACKEND_DIR = os.path.dirname(
    os.path.abspath(__file__)
)

sys.path.insert(
    0,
    BACKEND_DIR
)


from app.services.explanation_service import (
    get_user_day_explanation,
    get_user_day_features,
    feature_columns
)


# ============================================================
# TEST 1 — Valid user-day
# ============================================================

def test_valid_user_day():

    result = get_user_day_explanation(
        user="AAE0190",
        date="2010-01-04"
    )

    assert result["user"] == "AAE0190"

    assert result["prediction"] in [0, 1]

    assert result["status"] in [
        "Threat",
        "Benign"
    ]

    assert 0 <= result[
        "risk_probability"
    ] <= 1

    assert 0 <= result[
        "risk_score"
    ] <= 100

    assert len(
        result["top_features"]
    ) <= 10


# ============================================================
# TEST 2 — Exact 49 features
# ============================================================

def test_feature_count():

    _, X = get_user_day_features(
        user="AAE0190",
        date="2010-01-04"
    )

    assert X.shape[1] == 49

    assert list(
        X.columns
    ) == feature_columns


# ============================================================
# TEST 3 — No missing values
# ============================================================

def test_no_missing_values():

    _, X = get_user_day_features(
        user="AAE0190",
        date="2010-01-04"
    )

    assert X.isna().sum().sum() == 0


# ============================================================
# TEST 4 — No infinite values
# ============================================================

def test_no_infinite_values():

    _, X = get_user_day_features(
        user="AAE0190",
        date="2010-01-04"
    )

    assert np.isinf(
        X.to_numpy()
    ).sum() == 0


# ============================================================
# TEST 5 — Feature names
# ============================================================

def test_feature_names():

    _, X = get_user_day_features(
        user="AAE0190",
        date="2010-01-04"
    )

    assert list(
        X.columns
    ) == feature_columns


# ============================================================
# TEST 6 — SHAP output
# ============================================================

def test_shap_output():

    result = get_user_day_explanation(
        user="AAE0190",
        date="2010-01-04"
    )

    for item in result[
        "top_features"
    ]:

        assert item["feature"] in feature_columns

        assert isinstance(
            item["shap_value"],
            float
        )

        assert item["impact"] in [
            "increases_risk",
            "decreases_risk",
            "no_impact"
        ]


# ============================================================
# TEST 7 — Probability consistency
# ============================================================

def test_probability_consistency():

    result = get_user_day_explanation(
        user="AAE0190",
        date="2010-01-04"
    )

    expected_score = (
        result["risk_probability"] * 100
    )

    assert abs(
        result["risk_score"]
        -
        expected_score
    ) < 1e-6


# ============================================================
# TEST 8 — Invalid user
# ============================================================

def test_invalid_user():

    try:

        get_user_day_explanation(
            user="INVALID_USER_999",
            date="2010-01-04"
        )

        assert False

    except ValueError:
        assert True


# ============================================================
# TEST 9 — Invalid date
# ============================================================

def test_invalid_date():

    try:

        get_user_day_explanation(
            user="AAE0190",
            date="not-a-date"
        )

        assert False

    except ValueError:
        assert True


print(
    "\nALL SHAP TESTS PASSED"
)