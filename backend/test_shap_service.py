import os
import sys

BACKEND_DIR = os.path.dirname(
    os.path.abspath(__file__)
)

sys.path.insert(
    0,
    BACKEND_DIR
)

from app.services.explanation_service import (
    get_user_day_explanation
)


# ------------------------------------------------------------
# CHANGE THESE AFTER CHECKING YOUR DATA
# ------------------------------------------------------------

USER = "AAE0190"
DATE = "2010-01-04"


print("\nGenerating SHAP explanation...\n")


result = get_user_day_explanation(
    user=USER,
    date=DATE
)


print("User:")
print(result["user"])

print("\nDate:")
print(result["date"])

print("\nRisk probability:")
print(result["risk_probability"])

print("\nRisk score:")
print(result["risk_score"])

print("\nPrediction:")
print(result["prediction"])

print("\nStatus:")
print(result["status"])


print("\nTop contributing features:")

for index, feature in enumerate(
    result["top_features"],
    start=1
):

    print(
        f"{index}. "
        f"{feature['feature']} | "
        f"SHAP={feature['shap_value']:.6f} | "
        f"{feature['impact']}"
    )