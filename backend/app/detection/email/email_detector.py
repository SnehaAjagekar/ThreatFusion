import os
import joblib
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Tuple
from xgboost import XGBClassifier

MODEL_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
    "models_store"
)
EMAIL_MODEL_PATH = os.path.join(MODEL_DIR, "email_xgboost_model.joblib")

# 10 core features for external email detector
EMAIL_MODEL_FEATURES = [
    "external_email_count",
    "external_recipient_total",
    "after_hours_count",
    "weekend_count",
    "external_email_volume_deviation",
    "after_hours_deviation",
    "attachment_count_deviation",
    "unusually_large_email",
    "total_emails_sent",
    "total_attachments"
]


class ExternalEmailDetector:
    def __init__(self):
        self.model = None
        self.explainer = None
        self._load_or_create_model()

    def _load_or_create_model(self):
        """Loads existing email XGBoost model or initializes an optimized rule & ML baseline."""
        os.makedirs(MODEL_DIR, exist_ok=True)
        if os.path.exists(EMAIL_MODEL_PATH):
            try:
                self.model = joblib.load(EMAIL_MODEL_PATH)
                try:
                    import shap
                    self.explainer = shap.TreeExplainer(self.model)
                except Exception:
                    self.explainer = None
                return
            except Exception as e:
                print(f"[EmailDetector] Failed to load saved email model: {e}")

        # Train a light synthetic baseline XGBoost model so SHAP & ML pipeline is active by default
        self._train_default_email_model()

    def _train_default_email_model(self):
        """Trains a initial XGBoost model for external email threat classification based on domain security rules."""
        np.random.seed(42)
        n_samples = 500

        # Generate realistic dataset representation
        ext_count = np.random.poisson(lam=2.5, size=n_samples)
        rec_total = ext_count * np.random.randint(1, 4, size=n_samples)
        after_hours = np.random.poisson(lam=0.5, size=n_samples)
        weekend = np.random.binomial(n=1, p=0.1, size=n_samples)
        vol_dev = np.maximum(0, ext_count - 3)
        ah_dev = np.maximum(0, after_hours - 1)
        att_dev = np.random.poisson(lam=0.3, size=n_samples)
        large_email = np.random.binomial(n=1, p=0.05, size=n_samples)
        total_sent = ext_count + np.random.poisson(lam=5, size=n_samples)
        total_att = np.random.poisson(lam=0.8, size=n_samples)

        X_synthetic = pd.DataFrame({
            "external_email_count": ext_count,
            "external_recipient_total": rec_total,
            "after_hours_count": after_hours,
            "weekend_count": weekend,
            "external_email_volume_deviation": vol_dev,
            "after_hours_deviation": ah_dev,
            "attachment_count_deviation": att_dev,
            "unusually_large_email": large_email,
            "total_emails_sent": total_sent,
            "total_attachments": total_att
        })

        # Define ground truth threat labels based on high behavioral anomaly spikes
        y_synthetic = (
            (X_synthetic["external_email_volume_deviation"] >= 5) |
            (X_synthetic["after_hours_deviation"] >= 4) |
            ((X_synthetic["external_email_count"] >= 8) & (X_synthetic["after_hours_count"] >= 3))
        ).astype(int)

        xgb = XGBClassifier(
            n_estimators=50,
            max_depth=3,
            learning_rate=0.1,
            random_state=42,
            eval_metric="logloss"
        )
        xgb.fit(X_synthetic, y_synthetic)
        self.model = xgb

        try:
            joblib.dump(self.model, EMAIL_MODEL_PATH)
            import shap
            self.explainer = shap.TreeExplainer(self.model)
        except Exception as e:
            print(f"[EmailDetector] Failed to save initial model: {e}")

    def predict_user_day(self, user_day_row: pd.Series) -> Dict[str, Any]:
        """
        Evaluate an individual user-day for external email threats.
        Returns risk score, classification, severity, category, and feature/SHAP explanations.
        """
        # Ensure all required features are present
        X_vec = pd.DataFrame([user_day_row.reindex(EMAIL_MODEL_FEATURES).fillna(0)])

        # ML Probability
        if self.model is not None:
            proba = float(self.model.predict_proba(X_vec)[0, 1])
        else:
            proba = 0.1

        # Heuristic Risk Rule Blend (0-100)
        ext_count = float(user_day_row.get("external_email_count", 0))
        vol_dev = float(user_day_row.get("external_email_volume_deviation", 0))
        ah_count = float(user_day_row.get("after_hours_count", 0))
        ah_dev = float(user_day_row.get("after_hours_deviation", 0))
        rec_total = float(user_day_row.get("external_recipient_total", 0))
        att_dev = float(user_day_row.get("attachment_count_deviation", 0))
        large_email = float(user_day_row.get("unusually_large_email", 0))

        # Heuristic Risk Score (0-100)
        rule_score = 0.0
        indicators = []

        if vol_dev >= 5:
            contrib = min(35.0, vol_dev * 5.0)
            rule_score += contrib
            indicators.append({"type": "External Email Volume Anomaly", "value": f"+{int(vol_dev)} emails", "contribution": round(contrib, 1)})
        elif ext_count >= 5:
            contrib = min(20.0, ext_count * 3.0)
            rule_score += contrib
            indicators.append({"type": "High External Email Activity", "value": f"{int(ext_count)} emails", "contribution": round(contrib, 1)})

        if ah_dev >= 2:
            contrib = min(30.0, ah_dev * 8.0)
            rule_score += contrib
            indicators.append({"type": "After-Hours Email Spike", "value": f"+{int(ah_dev)} emails", "contribution": round(contrib, 1)})
        elif ah_count >= 2:
            contrib = 15.0
            rule_score += contrib
            indicators.append({"type": "After-Hours Email Activity", "value": f"{int(ah_count)} emails", "contribution": round(contrib, 1)})

        if rec_total >= 10:
            contrib = min(20.0, rec_total * 1.5)
            rule_score += contrib
            indicators.append({"type": "High External Recipient Count", "value": f"{int(rec_total)} recipients", "contribution": round(contrib, 1)})

        if att_dev >= 2:
            contrib = 15.0
            rule_score += contrib
            indicators.append({"type": "Attachment Frequency Deviation", "value": f"+{int(att_dev)} attachments", "contribution": round(contrib, 1)})

        if large_email > 0:
            contrib = 10.0
            rule_score += contrib
            indicators.append({"type": "Unusually Large Email Transfer", "value": "Detected", "contribution": round(contrib, 1)})

        # Combine ML probability & rule score into final Risk Score (0-100)
        ml_score = proba * 100.0
        final_risk_score = round(min(100.0, max(rule_score, ml_score * 0.7 + rule_score * 0.3)), 1)

        # Classifications according to specification:
        # 0-29: LOW, 30-59: MEDIUM, 60-79: HIGH, 80-100: CRITICAL
        if final_risk_score >= 80:
            classification = "CRITICAL"
            category = "HIGH_RISK"
            severity = "Critical"
        elif final_risk_score >= 60:
            classification = "HIGH"
            category = "HIGH_RISK"
            severity = "High"
        elif final_risk_score >= 30:
            classification = "MEDIUM"
            category = "SUSPICIOUS"
            severity = "Medium"
        else:
            classification = "LOW"
            category = "NORMAL"
            severity = "Low"

        # SHAP or Rule Explanation
        shap_factors = []
        is_shap_generated = False

        if self.explainer is not None:
            try:
                shap_values = self.explainer.shap_values(X_vec)[0]
                feature_names = X_vec.columns.tolist()
                for fname, sval in zip(feature_names, shap_values):
                    if abs(sval) > 0.001:
                        shap_factors.append({
                            "feature": fname.replace("_", " ").title(),
                            "value": float(X_vec[fname].values[0]),
                            "importance": round(float(sval), 4)
                        })
                shap_factors.sort(key=lambda x: abs(x["importance"]), reverse=True)
                is_shap_generated = True
            except Exception:
                is_shap_generated = False

        if not is_shap_generated or not shap_factors:
            for ind in indicators:
                shap_factors.append({
                    "feature": ind["type"],
                    "value": ind["value"],
                    "importance": ind["contribution"] / 100.0
                })

        main_reason = indicators[0]["type"] if indicators else "Normal Activity"

        return {
            "user_id": str(user_day_row.get("user_id", "")),
            "date_str": str(user_day_row.get("date_str", "")),
            "external_email_count": int(ext_count),
            "total_emails_sent": int(user_day_row.get("total_emails_sent", 1)),
            "external_recipient_count": int(rec_total),
            "risk_score": final_risk_score,
            "classification": classification,
            "category": category,
            "severity": severity,
            "main_reason": main_reason,
            "indicators": indicators,
            "shap_factors": shap_factors,
            "is_shap_generated": is_shap_generated,
            "explanation_type": "SHAP (TreeExplainer)" if is_shap_generated else "Rule/feature-based explanation"
        }


# Global Singleton Instance
email_detector_service = ExternalEmailDetector()
