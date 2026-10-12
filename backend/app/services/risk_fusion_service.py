import pandas as pd
from typing import Dict, Any, List, Optional
from app.services.prediction_service import get_cached_predictions


def calculate_unified_risk(insider_risk: float, email_risk: float) -> float:
    """
    Computes non-linear Unified ThreatFusion Risk Score combining independent
    Insider Threat Risk Score and External Email Risk Score.
    """
    insider_norm = max(0.0, min(100.0, float(insider_risk)))
    email_norm = max(0.0, min(100.0, float(email_risk)))

    # Non-linear probabilistic risk combination: 1 - (1 - R1)*(1 - R2)
    p1 = insider_norm / 100.0
    p2 = email_norm / 100.0
    combined_prob = 1.0 - (1.0 - p1) * (1.0 - p2)

    # Weighted blend with max risk boost
    max_component = max(insider_norm, email_norm)
    unified = (combined_prob * 100.0) * 0.5 + max_component * 0.5

    return round(min(100.0, max(0.0, unified)), 1)


def get_unified_user_risk_profiles(email_results_list: Optional[List[Dict[str, Any]]] = None) -> List[Dict[str, Any]]:
    """
    Fuses user profiles from Insider Threat predictions cache and External Email Threat results.
    """
    # 1. Load Insider Threat Predictions
    insider_users = {}
    try:
        insider_df = get_cached_predictions()
        score_col = "risk_probability" if "risk_probability" in insider_df.columns else "risk_score"
        for user_id, group in insider_df.groupby("user"):
            max_score = float(group[score_col].max())
            # Convert 0.0-1.0 probability to 0-100 scale if needed
            if score_col == "risk_probability":
                max_score = round(max_score * 100.0, 1)
            else:
                max_score = round(max_score, 1)

            threat_days = int((group["prediction"] == 1).sum())
            insider_users[str(user_id)] = {
                "user": str(user_id),
                "insider_risk_score": max_score,
                "insider_threat_days": threat_days,
                "total_active_days": len(group)
            }
    except Exception as e:
        print(f"[RiskFusion] Insider threat cache lookup error: {e}")

    # 2. Map Email Threat Results per user
    email_users = {}
    if email_results_list:
        for res in email_results_list:
            u_id = str(res.get("user_id", ""))
            if not u_id:
                continue
            r_score = float(res.get("risk_score", 0.0))

            if u_id not in email_users:
                email_users[u_id] = {
                    "max_email_risk": r_score,
                    "high_risk_email_count": 1 if r_score >= 60 else 0,
                    "total_email_records": 1,
                    "latest_severity": res.get("severity", "Low")
                }
            else:
                email_users[u_id]["max_email_risk"] = max(email_users[u_id]["max_email_risk"], r_score)
                if r_score >= 60:
                    email_users[u_id]["high_risk_email_count"] += 1
                email_users[u_id]["total_email_records"] += 1

    # 3. Fuse User Risk Records
    all_user_ids = sorted(list(set(insider_users.keys()) | set(email_users.keys())))
    unified_profiles = []

    for u_id in all_user_ids:
        insider_info = insider_users.get(u_id, {
            "user": u_id,
            "insider_risk_score": 0.0,
            "insider_threat_days": 0,
            "total_active_days": 0
        })

        email_info = email_users.get(u_id, {
            "max_email_risk": 0.0,
            "high_risk_email_count": 0,
            "total_email_records": 0,
            "latest_severity": "Low"
        })

        insider_risk = insider_info["insider_risk_score"]
        email_risk = email_info["max_email_risk"]

        unified_risk = calculate_unified_risk(insider_risk, email_risk)

        if unified_risk >= 80:
            category = "Critical Risk"
            status = "CRITICAL THREAT"
        elif unified_risk >= 60:
            category = "High Risk"
            status = "HIGH THREAT"
        elif unified_risk >= 30:
            category = "Medium Risk"
            status = "SUSPICIOUS"
        else:
            category = "Low Risk"
            status = "BENIGN"

        unified_profiles.append({
            "user": u_id,
            "insider_risk_score": insider_risk,
            "external_email_risk_score": email_risk,
            "unified_threatfusion_risk": unified_risk,
            "risk_category": category,
            "status": status,
            "insider_threat_days": insider_info["insider_threat_days"],
            "high_risk_email_activities": email_info["high_risk_email_count"],
            "total_active_days": insider_info["total_active_days"],
            "label": "Unified ThreatFusion Risk"
        })

    # Sort descending by Unified ThreatFusion Risk
    unified_profiles.sort(key=lambda x: x["unified_threatfusion_risk"], reverse=True)
    return unified_profiles
