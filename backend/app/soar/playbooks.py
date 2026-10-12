from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.soar.incidents import create_soar_incident
from app.soar.actions import (
    action_suspend_user,
    action_revoke_user_sessions,
    action_quarantine_email,
    action_block_sender,
    action_block_domain,
    action_notify_admin
)


def insider_critical_playbook(
    db: Session,
    user_id: str,
    risk_score: float,
    reason: str = "Critical Behavioral Anomaly Detected"
) -> Dict[str, Any]:
    """
    Executes SOAR Playbook for Critical Insider Threat.
    """
    incident = create_soar_incident(
        db,
        threat_type="INSIDER",
        user_id=user_id,
        risk_score=risk_score,
        severity="CRITICAL",
        status="COMPLETED"
    )
    inc_id = incident.incident_id

    res_suspend = action_suspend_user(db, user_id=user_id, incident_id=inc_id, reason=reason)
    res_revoke = action_revoke_user_sessions(db, user_id=user_id, incident_id=inc_id)
    res_notify = action_notify_admin(db, incident_id=inc_id, message=f"CRITICAL INSIDER THREAT: User {user_id} suspended. Risk: {risk_score}")

    return {
        "playbook": "insider_critical_playbook",
        "incident_id": inc_id,
        "threat_type": "INSIDER",
        "user_id": user_id,
        "risk_score": risk_score,
        "actions_executed": [
            "CREATE_INCIDENT",
            "SUSPEND_USER",
            "REVOKE_USER_SESSIONS",
            "NOTIFY_ADMIN"
        ],
        "details": [res_suspend, res_revoke, res_notify]
    }


def external_email_critical_playbook(
    db: Session,
    email_id: str,
    sender: str,
    recipient: str,
    risk_score: float,
    reason: str = "Critical External Email Anomaly Detected"
) -> Dict[str, Any]:
    """
    Executes SOAR Playbook for Critical External Email Threat.
    """
    incident = create_soar_incident(
        db,
        threat_type="EXTERNAL_EMAIL",
        email_id=email_id,
        risk_score=risk_score,
        severity="CRITICAL",
        status="COMPLETED"
    )
    inc_id = incident.incident_id

    res_quarantine = action_quarantine_email(db, email_id=email_id, sender=sender, recipient=recipient, incident_id=inc_id, reason=reason)
    res_block_sender = action_block_sender(db, sender=sender, incident_id=inc_id)

    domain = sender.split("@")[-1] if "@" in sender else None
    res_block_domain = action_block_domain(db, domain=domain, incident_id=inc_id) if domain else None

    res_notify = action_notify_admin(db, incident_id=inc_id, message=f"CRITICAL EXTERNAL EMAIL: Email {email_id} from {sender} quarantined. Risk: {risk_score}")

    actions_list = ["CREATE_INCIDENT", "QUARANTINE_EMAIL", "BLOCK_SENDER", "NOTIFY_ADMIN"]
    if domain:
        actions_list.append("BLOCK_DOMAIN")

    return {
        "playbook": "external_email_critical_playbook",
        "incident_id": inc_id,
        "threat_type": "EXTERNAL_EMAIL",
        "email_id": email_id,
        "sender": sender,
        "risk_score": risk_score,
        "actions_executed": actions_list,
        "details": [res_quarantine, res_block_sender, res_notify]
    }


def internal_email_critical_playbook(
    db: Session,
    email_id: str,
    sender: str,
    recipient: str,
    risk_score: float,
    reason: str = "Critical Internal Email Threat Detected"
) -> Dict[str, Any]:
    """
    Executes SOAR Playbook for Critical Internal Email Threat.
    """
    incident = create_soar_incident(
        db,
        threat_type="INTERNAL_EMAIL",
        email_id=email_id,
        risk_score=risk_score,
        severity="CRITICAL",
        status="COMPLETED"
    )
    inc_id = incident.incident_id

    res_quarantine = action_quarantine_email(db, email_id=email_id, sender=sender, recipient=recipient, incident_id=inc_id, reason=reason)
    res_notify = action_notify_admin(db, incident_id=inc_id, message=f"CRITICAL INTERNAL EMAIL: Email {email_id} from internal user {sender} quarantined. Risk: {risk_score}")

    return {
        "playbook": "internal_email_critical_playbook",
        "incident_id": inc_id,
        "threat_type": "INTERNAL_EMAIL",
        "email_id": email_id,
        "sender": sender,
        "risk_score": risk_score,
        "actions_executed": ["CREATE_INCIDENT", "QUARANTINE_EMAIL", "NOTIFY_ADMIN"],
        "details": [res_quarantine, res_notify]
    }


def combined_critical_playbook(
    db: Session,
    user_id: str,
    email_id: str,
    sender: str,
    recipient: str,
    insider_risk: float,
    email_risk: float,
    unified_risk: float,
    reason: str = "Combined Insider and Email Critical Threat"
) -> Dict[str, Any]:
    """
    Executes SOAR Playbook for Correlated Combined Critical Threat (Insider + Email).
    """
    incident = create_soar_incident(
        db,
        threat_type="COMBINED",
        user_id=user_id,
        email_id=email_id,
        risk_score=unified_risk,
        severity="CRITICAL",
        status="COMPLETED"
    )
    inc_id = incident.incident_id

    res_suspend = action_suspend_user(db, user_id=user_id, incident_id=inc_id, reason=reason)
    res_revoke = action_revoke_user_sessions(db, user_id=user_id, incident_id=inc_id)
    res_quarantine = action_quarantine_email(db, email_id=email_id, sender=sender, recipient=recipient, incident_id=inc_id, reason=reason)
    res_block_sender = action_block_sender(db, sender=sender, incident_id=inc_id)
    res_notify = action_notify_admin(db, incident_id=inc_id, message=f"COMBINED CRITICAL THREAT: User {user_id} suspended & email {email_id} quarantined. Unified Risk: {unified_risk}")

    return {
        "playbook": "combined_critical_playbook",
        "incident_id": inc_id,
        "threat_type": "COMBINED",
        "user_id": user_id,
        "email_id": email_id,
        "unified_risk": unified_risk,
        "actions_executed": [
            "CREATE_INCIDENT",
            "SUSPEND_USER",
            "REVOKE_USER_SESSIONS",
            "QUARANTINE_EMAIL",
            "BLOCK_SENDER",
            "NOTIFY_ADMIN"
        ],
        "details": [res_suspend, res_revoke, res_quarantine, res_block_sender, res_notify]
    }
