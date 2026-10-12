import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException, Query, Depends, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.models import (
    get_db, SOARIncident, SOARAction, SOARAuditLog, UserSecurityStatus, EmailSecurityStatus, BlockedEntity
)
from app.soar.engine import soar_engine_service, CRITICAL_THRESHOLD
from app.soar.actions import (
    action_suspend_user, action_restore_user, action_quarantine_email, action_release_email
)

router = APIRouter(
    prefix="/soar",
    tags=["SOAR Security Automation"]
)


class TriggerSOARRequest(BaseModel):
    threat_type: str  # INSIDER, EXTERNAL_EMAIL, INTERNAL_EMAIL, COMBINED
    risk_score: float
    severity: str
    user_id: Optional[str] = None
    email_id: Optional[str] = None
    sender: Optional[str] = None
    recipient: Optional[str] = None
    insider_risk: Optional[float] = None
    email_risk: Optional[float] = None
    unified_risk: Optional[float] = None
    reason: Optional[str] = None


class UserStatusCheckRequest(BaseModel):
    user_id: str


@router.post("/trigger")
def trigger_soar_event(
    req: TriggerSOARRequest,
    db: Session = Depends(get_db)
):
    """
    Evaluates a threat event. IF severity == CRITICAL and risk_score >= threshold,
    triggers automated SOAR playbook execution.
    """
    result = soar_engine_service.evaluate_and_respond(
        db,
        threat_type=req.threat_type,
        risk_score=req.risk_score,
        severity=req.severity,
        user_id=req.user_id,
        email_id=req.email_id,
        sender=req.sender,
        recipient=req.recipient,
        insider_risk=req.insider_risk,
        email_risk=req.email_risk,
        unified_risk=req.unified_risk,
        reason=req.reason
    )
    return result


@router.get("/summary")
def get_soar_summary(db: Session = Depends(get_db)):
    """
    Get aggregated KPIs for SOAR Security Center.
    """
    total_incidents = db.query(SOARIncident).count()
    critical_incidents = db.query(SOARIncident).filter(SOARIncident.severity == "CRITICAL").count()
    suspended_users = db.query(UserSecurityStatus).filter(UserSecurityStatus.status == "SUSPENDED").count()
    quarantined_emails = db.query(EmailSecurityStatus).filter(EmailSecurityStatus.status == "QUARANTINED").count()
    blocked_senders = db.query(BlockedEntity).filter(BlockedEntity.entity_type == "SENDER").count()
    total_actions = db.query(SOARAction).count()

    return {
        "critical_incidents": critical_incidents,
        "total_incidents": total_incidents,
        "suspended_users": suspended_users,
        "quarantined_emails": quarantined_emails,
        "blocked_senders": blocked_senders,
        "total_soar_actions": total_actions,
        "critical_threshold": CRITICAL_THRESHOLD
    }


@router.get("/incidents")
def get_soar_incidents(
    user_id: Optional[str] = Query(None),
    threat_type: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """
    List all security incidents created by SOAR.
    """
    query = db.query(SOARIncident)
    if user_id:
        query = query.filter(SOARIncident.user_id == user_id)
    if threat_type:
        query = query.filter(SOARIncident.threat_type == threat_type)

    total = query.count()
    incidents = query.order_by(SOARIncident.created_at.desc()).offset(offset).limit(limit).all()

    res = []
    for inc in incidents:
        res.append({
            "id": inc.id,
            "incident_id": inc.incident_id,
            "threat_type": inc.threat_type,
            "user_id": inc.user_id,
            "email_id": inc.email_id,
            "risk_score": inc.risk_score,
            "severity": inc.severity,
            "status": inc.status,
            "created_at": inc.created_at.strftime("%Y-%m-%d %H:%M:%S") if inc.created_at else None,
            "action_count": len(inc.actions)
        })

    return {"total": total, "incidents": res}


@router.get("/incidents/{incident_id}")
def get_incident_details(
    incident_id: str,
    db: Session = Depends(get_db)
):
    """
    Get complete details of a specific security incident including actions and audit log.
    """
    inc = db.query(SOARIncident).filter(SOARIncident.incident_id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")

    actions_res = []
    for act in inc.actions:
        actions_res.append({
            "action_type": act.action_type,
            "target_type": act.target_type,
            "target_id": act.target_id,
            "status": act.status,
            "message": act.message,
            "executed_at": act.executed_at.strftime("%Y-%m-%d %H:%M:%S") if act.executed_at else None
        })

    audit_res = []
    for aud in inc.audit_logs:
        audit_res.append({
            "action": aud.action,
            "actor": aud.actor,
            "target": aud.target,
            "result": aud.result,
            "timestamp": aud.timestamp.strftime("%Y-%m-%d %H:%M:%S") if aud.timestamp else None,
            "details": aud.details
        })

    return {
        "incident_id": inc.incident_id,
        "threat_type": inc.threat_type,
        "user_id": inc.user_id,
        "email_id": inc.email_id,
        "risk_score": inc.risk_score,
        "severity": inc.severity,
        "status": inc.status,
        "created_at": inc.created_at.strftime("%Y-%m-%d %H:%M:%S") if inc.created_at else None,
        "actions": actions_res,
        "audit_logs": audit_res
    }


@router.get("/actions")
def get_soar_actions(
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db)
):
    """
    List all executed SOAR actions.
    """
    actions = db.query(SOARAction).order_by(SOARAction.executed_at.desc()).limit(limit).all()
    res = []
    for act in actions:
        res.append({
            "id": act.id,
            "incident_id": act.incident_id,
            "action_type": act.action_type,
            "target_type": act.target_type,
            "target_id": act.target_id,
            "status": act.status,
            "message": act.message,
            "executed_at": act.executed_at.strftime("%Y-%m-%d %H:%M:%S") if act.executed_at else None
        })
    return {"total": len(res), "actions": res}


@router.get("/audit")
def get_soar_audit_logs(
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db)
):
    """
    Retrieve chronological SOAR audit history.
    """
    logs = db.query(SOARAuditLog).order_by(SOARAuditLog.timestamp.desc()).limit(limit).all()
    res = []
    for log in logs:
        res.append({
            "id": log.id,
            "incident_id": log.incident_id,
            "action": log.action,
            "actor": log.actor,
            "target": log.target,
            "result": log.result,
            "timestamp": log.timestamp.strftime("%Y-%m-%d %H:%M:%S") if log.timestamp else None,
            "details": log.details
        })
    return {"total": len(res), "logs": res}


@router.get("/emails/quarantine")
def get_quarantined_emails(db: Session = Depends(get_db)):
    """
    List emails currently in quarantine.
    """
    quarantined = db.query(EmailSecurityStatus).filter(EmailSecurityStatus.status == "QUARANTINED").all()
    res = []
    for q in quarantined:
        res.append({
            "email_id": q.email_id,
            "sender": q.sender,
            "recipient": q.recipient,
            "status": q.status,
            "reason": q.reason,
            "incident_id": q.incident_id,
            "quarantined_at": q.quarantined_at.strftime("%Y-%m-%d %H:%M:%S") if q.quarantined_at else None
        })
    return {"total": len(res), "quarantined_emails": res}


@router.get("/users/suspended")
def get_suspended_users(db: Session = Depends(get_db)):
    """
    List users currently suspended by SOAR.
    """
    suspended = db.query(UserSecurityStatus).filter(UserSecurityStatus.status == "SUSPENDED").all()
    res = []
    for s in suspended:
        res.append({
            "user_id": s.user_id,
            "status": s.status,
            "reason": s.reason,
            "incident_id": s.incident_id,
            "suspended_at": s.suspended_at.strftime("%Y-%m-%d %H:%M:%S") if s.suspended_at else None
        })
    return {"total": len(res), "suspended_users": res}


@router.post("/users/{user_id}/suspend")
def manual_suspend_user(
    user_id: str,
    reason: str = Query("Manual security suspension by SOC Administrator"),
    db: Session = Depends(get_db)
):
    """
    Admin endpoint to manually suspend a user account.
    """
    res = action_suspend_user(db, user_id=user_id, incident_id=None, reason=reason)
    return res


@router.post("/users/{user_id}/restore")
def manual_restore_user(
    user_id: str,
    reason: str = Query("User account restored by SOC Administrator"),
    db: Session = Depends(get_db)
):
    """
    Admin endpoint to restore a suspended user account.
    """
    res = action_restore_user(db, user_id=user_id, actor="SECURITY_ADMIN", reason=reason)
    return res


@router.post("/emails/{email_id}/quarantine")
def manual_quarantine_email(
    email_id: str,
    reason: str = Query("Manual email quarantine by SOC Administrator"),
    db: Session = Depends(get_db)
):
    """
    Admin endpoint to manually quarantine an email.
    """
    res = action_quarantine_email(db, email_id=email_id, incident_id=None, reason=reason)
    return res


@router.post("/emails/{email_id}/release")
def manual_release_email(
    email_id: str,
    reason: str = Query("Email released by SOC Administrator"),
    db: Session = Depends(get_db)
):
    """
    Admin endpoint to release an email from quarantine.
    """
    res = action_release_email(db, email_id=email_id, actor="SECURITY_ADMIN", reason=reason)
    return res


@router.post("/auth/check-status")
def check_user_security_status(
    req: UserStatusCheckRequest,
    db: Session = Depends(get_db)
):
    """
    Auth status verification middleware endpoint. Rejects login/requests if user is SUSPENDED.
    """
    u_status = db.query(UserSecurityStatus).filter(UserSecurityStatus.user_id == req.user_id).first()
    if u_status and u_status.status == "SUSPENDED":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account temporarily suspended due to a security incident."
        )

    return {
        "status": "ALLOWED",
        "user_id": req.user_id,
        "security_status": u_status.status if u_status else "ACTIVE"
    }
