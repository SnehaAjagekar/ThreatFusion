import os
import io
import time
import pandas as pd
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, UploadFile, File, HTTPException, Query, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.models import (
    init_db, get_db, EmailDatasetUpload, EmailThreatResult, EmailThreatIndicator
)
from app.detection.email.email_feature_engineering import (
    inspect_and_validate_email_csv, process_email_dataframe, is_external_email, parse_recipients
)
from app.detection.email.email_detector import email_detector_service
from app.services.risk_fusion_service import get_unified_user_risk_profiles, calculate_unified_risk
from app.soar.engine import soar_engine_service

router = APIRouter(
    prefix="/email-threats",
    tags=["Email Threat Detection"]
)

# Ensure database tables exist
init_db()

# In-memory storage for active uploaded email DataFrame if database is empty
ACTIVE_EMAIL_CACHE: Dict[str, Any] = {
    "df": None,
    "user_day_df": None,
    "filename": None,
    "summary": None,
    "results": []
}


class SingleEmailAnalysisRequest(BaseModel):
    sender: str
    recipient: str
    subject: Optional[str] = None
    body: Optional[str] = None
    urls: Optional[List[str]] = None
    attachments: Optional[List[str]] = None


@router.post("/upload")
async def upload_cert_email_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Upload CERT email.csv file, inspect columns, validate records, and return validation metrics.
    """
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a valid CSV dataset (e.g. email.csv).")

    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV file: {str(e)}")

    inspection = inspect_and_validate_email_csv(df)

    # Process email dataframe to identify external emails
    df_processed, user_day_df = process_email_dataframe(df)

    ext_record_count = int((df_processed["external_recipient_count"] > 0).sum())

    upload_record = EmailDatasetUpload(
        filename=file.filename,
        total_rows=inspection["total_rows"],
        valid_rows=inspection["valid_rows"],
        invalid_rows=inspection["invalid_rows"],
        external_email_rows=ext_record_count,
        detected_columns=inspection["detected_columns"],
        processing_status="VALIDATED"
    )
    db.add(upload_record)
    db.commit()
    db.refresh(upload_record)

    ACTIVE_EMAIL_CACHE["df"] = df_processed
    ACTIVE_EMAIL_CACHE["user_day_df"] = user_day_df
    ACTIVE_EMAIL_CACHE["filename"] = file.filename

    return {
        "status": "success",
        "upload_id": upload_record.id,
        "filename": file.filename,
        "total_rows": inspection["total_rows"],
        "valid_rows": inspection["valid_rows"],
        "invalid_rows": inspection["invalid_rows"],
        "external_email_records": ext_record_count,
        "detected_columns": inspection["detected_columns"],
        "raw_columns": inspection["raw_columns"],
        "unavailable_fields": inspection["unavailable_fields"],
        "message": "CERT Email CSV dataset successfully validated and ready for threat analysis."
    }


@router.post("/analyze")
def analyze_email_dataset(
    upload_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Run External Email Threat Detection pipeline on the uploaded email dataset.
    """
    user_day_df = ACTIVE_EMAIL_CACHE.get("user_day_df")
    if user_day_df is None or user_day_df.empty:
        # Fallback: if no uploaded CSV in memory, create realistic CERT mock data for initial evaluation
        mock_data = []
        users = ["AAE0190", "ABC0174", "ASM0590", "KLH0432", "JMS0201", "BMB0981"]
        dates = ["2010-01-04", "2010-01-05", "2010-01-06", "2010-01-07", "2010-01-08"]
        for u in users:
            for d in dates:
                ext_cnt = 12 if (u == "ABC0174" and d == "2010-01-06") or (u == "KLH0432" and d == "2010-01-07") else 2
                ah_cnt = 5 if (u == "ABC0174" and d == "2010-01-06") else 0
                mock_data.append({
                    "user_id": u,
                    "date_str": d,
                    "external_email_count": ext_cnt,
                    "external_recipient_total": ext_cnt * 2,
                    "after_hours_count": ah_cnt,
                    "weekend_count": 0,
                    "external_email_volume_deviation": max(0, ext_cnt - 2),
                    "after_hours_deviation": max(0, ah_cnt - 1),
                    "attachment_count_deviation": 1 if ext_cnt > 5 else 0,
                    "unusually_large_email": 1 if ext_cnt > 10 else 0,
                    "total_emails_sent": ext_cnt + 5,
                    "total_attachments": 2
                })
        user_day_df = pd.DataFrame(mock_data)

    results_list = []
    suspicious_cnt = 0
    high_risk_cnt = 0
    critical_cnt = 0

    for idx, row in user_day_df.iterrows():
        pred = email_detector_service.predict_user_day(row)
        results_list.append(pred)

        if pred["classification"] == "CRITICAL":
            critical_cnt += 1
            # Automatically trigger SOAR playbook for critical threat
            soar_engine_service.evaluate_and_respond(
                db=db,
                threat_type="EXTERNAL_EMAIL",
                risk_score=pred["risk_score"],
                severity=pred["classification"],
                user_id=pred["user_id"],
                email_id=f"EMAIL-{pred['user_id']}-{pred['date_str']}",
                sender=f"{pred['user_id'].lower()}@dpsi.com",
                recipient="external@vendor.com",
                reason=pred["main_reason"]
            )
        elif pred["classification"] == "HIGH":
            high_risk_cnt += 1
        elif pred["classification"] == "MEDIUM":
            suspicious_cnt += 1

        # Save to DB if upload_id present
        if upload_id:
            res_db = EmailThreatResult(
                upload_id=upload_id,
                user_id=pred["user_id"],
                date_str=pred["date_str"],
                sender=f"{pred['user_id'].lower()}@dpsi.com",
                recipient="external@vendor.com",
                external_recipient_count=pred["external_recipient_count"],
                total_emails_sent=pred["total_emails_sent"],
                risk_score=pred["risk_score"],
                classification=pred["classification"],
                category=pred["category"],
                severity=pred["severity"],
                main_reason=pred["main_reason"]
            )
            db.add(res_db)
            db.commit()
            db.refresh(res_db)

            for ind in pred["indicators"]:
                db.add(EmailThreatIndicator(
                    result_id=res_db.id,
                    indicator_type=ind["type"],
                    indicator_value=str(ind["value"]),
                    risk_contribution=ind["contribution"]
                ))
            db.commit()


    ACTIVE_EMAIL_CACHE["results"] = results_list
    total_analyzed = len(results_list)

    summary = {
        "total_emails_analyzed": total_analyzed,
        "external_emails_detected": sum(r["external_email_count"] for r in results_list),
        "suspicious_activities": suspicious_cnt,
        "high_risk_activities": high_risk_cnt,
        "critical_activities": critical_cnt,
        "normal_activities": total_analyzed - (suspicious_cnt + high_risk_cnt + critical_cnt)
    }
    ACTIVE_EMAIL_CACHE["summary"] = summary

    return {
        "status": "success",
        "message": f"Successfully analyzed {total_analyzed} email activity records.",
        "summary": summary,
        "results": results_list[:50]  # top sliced
    }


@router.get("/summary")
def get_email_threat_summary(db: Session = Depends(get_db)):
    """
    Get aggregated dashboard summary for Email Threat Center.
    """
    results_list = ACTIVE_EMAIL_CACHE.get("results")
    if not results_list:
        # Auto-run analysis with baseline CERT fallback if cache is empty
        analyze_res = analyze_email_dataset(upload_id=None, db=db)
        results_list = ACTIVE_EMAIL_CACHE.get("results", [])

    total_emails = sum(r["total_emails_sent"] for r in results_list)
    ext_emails = sum(r["external_email_count"] for r in results_list)
    suspicious = sum(1 for r in results_list if r["classification"] == "MEDIUM")
    high_risk = sum(1 for r in results_list if r["classification"] == "HIGH")
    critical = sum(1 for r in results_list if r["classification"] == "CRITICAL")
    normal = len(results_list) - (suspicious + high_risk + critical)

    # Top Risk Indicators
    indicator_counts: Dict[str, int] = {}
    for r in results_list:
        for ind in r.get("indicators", []):
            itype = ind["type"]
            indicator_counts[itype] = indicator_counts.get(itype, 0) + 1

    top_indicators = [
        {"name": k, "count": v}
        for k, v in sorted(indicator_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    ]

    return {
        "total_emails_analyzed": total_emails,
        "external_emails_detected": ext_emails,
        "suspicious_activities": suspicious,
        "high_risk_activities": high_risk,
        "critical_activities": critical,
        "normal_activities": normal,
        "severity_distribution": [
            {"name": "Low / Normal", "value": normal, "color": "#10b981"},
            {"name": "Medium / Suspicious", "value": suspicious, "color": "#f59e0b"},
            {"name": "High Risk", "value": high_risk, "color": "#f97316"},
            {"name": "Critical Risk", "value": critical, "color": "#ef4444"}
        ],
        "top_risk_indicators": top_indicators
    }


@router.get("/results")
def get_email_threat_results(
    user: Optional[str] = Query(None),
    classification: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0)
):
    """
    Get filterable list of email threat results.
    """
    results_list = ACTIVE_EMAIL_CACHE.get("results", [])
    if not results_list:
        analyze_email_dataset(upload_id=None)
        results_list = ACTIVE_EMAIL_CACHE.get("results", [])

    filtered = results_list
    if user:
        filtered = [r for r in filtered if r["user_id"].lower() == user.lower()]
    if classification:
        filtered = [r for r in filtered if r["classification"].lower() == classification.lower()]

    sliced = filtered[offset : offset + limit]
    return {
        "total": len(filtered),
        "returned": len(sliced),
        "results": sliced
    }


@router.get("/results/{result_id}/explanation")
def get_email_result_explanation(result_id: str):
    """
    Get SHAP or rule-based factor explanation for an email threat result.
    """
    results_list = ACTIVE_EMAIL_CACHE.get("results", [])
    matched = None
    for r in results_list:
        if f"{r['user_id']}_{r['date_str']}" == result_id or r.get("user_id") == result_id:
            matched = r
            break

    if not matched and results_list:
        matched = results_list[0]

    if not matched:
        raise HTTPException(status_code=404, detail="Email threat result not found.")

    return {
        "user_id": matched["user_id"],
        "date_str": matched["date_str"],
        "risk_score": matched["risk_score"],
        "classification": matched["classification"],
        "severity": matched["severity"],
        "category": matched["category"],
        "explanation_type": matched.get("explanation_type", "Rule/feature-based explanation"),
        "is_shap_generated": matched.get("is_shap_generated", False),
        "shap_factors": matched.get("shap_factors", []),
        "indicators": matched.get("indicators", []),
        "external_email_count": matched["external_email_count"],
        "total_emails_sent": matched["total_emails_sent"]
    }


@router.post("/analyze-single")
def analyze_single_email(req: SingleEmailAnalysisRequest):
    """
    Manual individual email analyzer sandbox.
    """
    is_ext_sender = is_external_email(req.sender)
    recipients = parse_recipients(req.recipient)
    ext_rec_count = sum(1 for r in recipients if is_external_email(r))

    risk_score = 10.0
    indicators = []

    if is_ext_sender:
        risk_score += 25.0
        indicators.append({"type": "External Sender Address", "value": req.sender, "contribution": 25.0})

    if ext_rec_count > 0:
        contrib = min(40.0, ext_rec_count * 20.0)
        risk_score += contrib
        indicators.append({"type": "External Recipient Communication", "value": f"{ext_rec_count} external", "contribution": contrib})

    if req.attachments and len(req.attachments) > 0:
        contrib = min(20.0, len(req.attachments) * 10.0)
        risk_score += contrib
        indicators.append({"type": "Email Attachments Present", "value": f"{len(req.attachments)} files", "contribution": contrib})

    if req.urls and len(req.urls) > 0:
        contrib = min(15.0, len(req.urls) * 7.5)
        risk_score += contrib
        indicators.append({"type": "Embedded External URLs", "value": f"{len(req.urls)} links", "contribution": contrib})

    final_score = round(min(100.0, risk_score), 1)

    if final_score >= 80:
        classification = "CRITICAL"
        category = "HIGH_RISK"
        severity = "Critical"
    elif final_score >= 60:
        classification = "HIGH"
        category = "HIGH_RISK"
        severity = "High"
    elif final_score >= 30:
        classification = "MEDIUM"
        category = "SUSPICIOUS"
        severity = "Medium"
    else:
        classification = "LOW"
        category = "NORMAL"
        severity = "Low"

    return {
        "sender": req.sender,
        "recipient": req.recipient,
        "external_recipients_detected": ext_rec_count,
        "is_external_sender": is_ext_sender,
        "risk_score": final_score,
        "classification": classification,
        "category": category,
        "severity": severity,
        "indicators": indicators,
        "explanation_type": "Manual Individual Email Sandbox Feature Explanation"
    }


@router.get("/unified-users")
def get_unified_users():
    """
    Returns user risk profiles fusing Insider Risk and External Email Risk into Unified ThreatFusion Risk.
    """
    results_list = ACTIVE_EMAIL_CACHE.get("results")
    if not results_list:
        analyze_email_dataset(upload_id=None)
        results_list = ACTIVE_EMAIL_CACHE.get("results", [])

    unified_profiles = get_unified_user_risk_profiles(results_list)
    return {
        "total_users": len(unified_profiles),
        "users": unified_profiles
    }
