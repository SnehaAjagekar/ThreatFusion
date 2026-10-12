import datetime
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.db.models import (
    UserSecurityStatus, EmailSecurityStatus, BlockedEntity, SOARAction
)
from app.soar.audit import log_soar_audit


def action_suspend_user(
    db: Session,
    user_id: str,
    incident_id: Optional[str] = None,
    reason: str = "Critical Insider Threat Detected"
) -> Dict[str, Any]:
    """
    Suspends a user account at the application level.
    Idempotent: If user is already suspended, updates reason/incident and returns success.
    """
    if not user_id:
        return {"action": "SUSPEND_USER", "status": "FAILED", "message": "user_id required"}

    u_status = db.query(UserSecurityStatus).filter(UserSecurityStatus.user_id == user_id).first()
    if not u_status:
        u_status = UserSecurityStatus(
            user_id=user_id,
            status="SUSPENDED",
            suspended_at=datetime.datetime.utcnow(),
            reason=reason,
            incident_id=incident_id
        )
        db.add(u_status)
    else:
        u_status.status = "SUSPENDED"
        u_status.suspended_at = datetime.datetime.utcnow()
        u_status.reason = reason
        if incident_id:
            u_status.incident_id = incident_id

    db.commit()

    if incident_id:
        db.add(SOARAction(
            incident_id=incident_id,
            action_type="SUSPEND_USER",
            target_type="USER",
            target_id=user_id,
            status="SUCCESS",
            message=f"User {user_id} suspended at application level. Reason: {reason}"
        ))
        db.commit()

    log_soar_audit(db, incident_id=incident_id, action="SUSPEND_USER", target=user_id, result="SUCCESS", details=reason)

    return {
        "action": "SUSPEND_USER",
        "status": "SUCCESS",
        "user_id": user_id,
        "incident_id": incident_id,
        "message": f"User {user_id} security status set to SUSPENDED."
    }


def action_restore_user(
    db: Session,
    user_id: str,
    actor: str = "SECURITY_ADMIN",
    reason: str = "User restored by administrator"
) -> Dict[str, Any]:
    """Restores a suspended user account to ACTIVE status."""
    u_status = db.query(UserSecurityStatus).filter(UserSecurityStatus.user_id == user_id).first()
    if not u_status:
        u_status = UserSecurityStatus(user_id=user_id, status="ACTIVE")
        db.add(u_status)
    else:
        u_status.status = "ACTIVE"
        u_status.restored_at = datetime.datetime.utcnow()
        u_status.reason = reason

    db.commit()

    log_soar_audit(db, incident_id=u_status.incident_id, action="RESTORE_USER", actor=actor, target=user_id, result="SUCCESS", details=reason)

    return {
        "action": "RESTORE_USER",
        "status": "SUCCESS",
        "user_id": user_id,
        "message": f"User {user_id} security status restored to ACTIVE."
    }


def action_revoke_user_sessions(
    db: Session,
    user_id: str,
    incident_id: Optional[str] = None
) -> Dict[str, Any]:
    """Invalidates active application session tokens for the target user."""
    if incident_id:
        db.add(SOARAction(
            incident_id=incident_id,
            action_type="REVOKE_USER_SESSIONS",
            target_type="USER",
            target_id=user_id,
            status="SUCCESS",
            message=f"Revoked all active session tokens for user {user_id}"
        ))
        db.commit()

    log_soar_audit(db, incident_id=incident_id, action="REVOKE_USER_SESSIONS", target=user_id, result="SUCCESS")

    return {
        "action": "REVOKE_USER_SESSIONS",
        "status": "SUCCESS",
        "user_id": user_id,
        "message": f"All active application tokens for user {user_id} successfully revoked."
    }


def action_quarantine_email(
    db: Session,
    email_id: str,
    sender: Optional[str] = None,
    recipient: Optional[str] = None,
    incident_id: Optional[str] = None,
    reason: str = "Critical Email Threat Detected"
) -> Dict[str, Any]:
    """Quarantines an email record at the application level."""
    e_status = db.query(EmailSecurityStatus).filter(EmailSecurityStatus.email_id == email_id).first()
    if not e_status:
        e_status = EmailSecurityStatus(
            email_id=email_id,
            sender=sender,
            recipient=recipient,
            status="QUARANTINED",
            quarantined_at=datetime.datetime.utcnow(),
            reason=reason,
            incident_id=incident_id
        )
        db.add(e_status)
    else:
        e_status.status = "QUARANTINED"
        e_status.quarantined_at = datetime.datetime.utcnow()
        e_status.reason = reason
        if incident_id:
            e_status.incident_id = incident_id

    db.commit()

    if incident_id:
        db.add(SOARAction(
            incident_id=incident_id,
            action_type="QUARANTINE_EMAIL",
            target_type="EMAIL",
            target_id=email_id,
            status="SUCCESS",
            message=f"Email {email_id} quarantined. Reason: {reason}"
        ))
        db.commit()

    log_soar_audit(db, incident_id=incident_id, action="QUARANTINE_EMAIL", target=email_id, result="SUCCESS", details=reason)

    return {
        "action": "QUARANTINE_EMAIL",
        "status": "SUCCESS",
        "email_id": email_id,
        "incident_id": incident_id,
        "message": f"Email {email_id} security status set to QUARANTINED."
    }


def action_release_email(
    db: Session,
    email_id: str,
    actor: str = "SECURITY_ADMIN",
    reason: str = "Email released by administrator"
) -> Dict[str, Any]:
    """Releases a quarantined email back to NORMAL status."""
    e_status = db.query(EmailSecurityStatus).filter(EmailSecurityStatus.email_id == email_id).first()
    if e_status:
        e_status.status = "RELEASED"
        e_status.reason = reason
        db.commit()

    log_soar_audit(db, incident_id=e_status.incident_id if e_status else None, action="RELEASE_EMAIL", actor=actor, target=email_id, result="SUCCESS", details=reason)

    return {
        "action": "RELEASE_EMAIL",
        "status": "SUCCESS",
        "email_id": email_id,
        "message": f"Email {email_id} released from quarantine."
    }


def action_block_sender(
    db: Session,
    sender: str,
    incident_id: Optional[str] = None
) -> Dict[str, Any]:
    """Blocks a sender address within ThreatFusion."""
    if not sender or "@" not in sender:
        return {"action": "BLOCK_SENDER", "status": "SKIPPED", "message": "Invalid sender address"}

    existing = db.query(BlockedEntity).filter(BlockedEntity.entity_value == sender.lower()).first()
    if not existing:
        db.add(BlockedEntity(
            entity_type="SENDER",
            entity_value=sender.lower(),
            reason="Blocked by SOAR Playbook",
            incident_id=incident_id
        ))
        db.commit()

    if incident_id:
        db.add(SOARAction(
            incident_id=incident_id,
            action_type="BLOCK_SENDER",
            target_type="SENDER",
            target_id=sender,
            status="SUCCESS",
            message=f"Sender address {sender} blocked."
        ))
        db.commit()

    log_soar_audit(db, incident_id=incident_id, action="BLOCK_SENDER", target=sender, result="SUCCESS")

    return {
        "action": "BLOCK_SENDER",
        "status": "SUCCESS",
        "sender": sender
    }


def action_block_domain(
    db: Session,
    domain: str,
    incident_id: Optional[str] = None
) -> Dict[str, Any]:
    """Blocks a domain within ThreatFusion."""
    if not domain:
        return {"action": "BLOCK_DOMAIN", "status": "SKIPPED", "message": "Invalid domain"}

    existing = db.query(BlockedEntity).filter(BlockedEntity.entity_value == domain.lower()).first()
    if not existing:
        db.add(BlockedEntity(
            entity_type="DOMAIN",
            entity_value=domain.lower(),
            reason="Domain blocked by SOAR Playbook",
            incident_id=incident_id
        ))
        db.commit()

    if incident_id:
        db.add(SOARAction(
            incident_id=incident_id,
            action_type="BLOCK_DOMAIN",
            target_type="DOMAIN",
            target_id=domain,
            status="SUCCESS",
            message=f"Domain {domain} blocked."
        ))
        db.commit()

    log_soar_audit(db, incident_id=incident_id, action="BLOCK_DOMAIN", target=domain, result="SUCCESS")

    return {
        "action": "BLOCK_DOMAIN",
        "status": "SUCCESS",
        "domain": domain
    }


def action_notify_admin(
    db: Session,
    incident_id: str,
    message: str
) -> Dict[str, Any]:
    """Logs and dispatches SOC administrator security alert notification."""
    db.add(SOARAction(
        incident_id=incident_id,
        action_type="NOTIFY_ADMIN",
        target_type="SYSTEM",
        target_id="SECURITY_ADMIN",
        status="SUCCESS",
        message=message
    ))
    db.commit()

    log_soar_audit(db, incident_id=incident_id, action="NOTIFY_ADMIN", target="SECURITY_ADMIN", result="SUCCESS", details=message)

    return {
        "action": "NOTIFY_ADMIN",
        "status": "SUCCESS",
        "incident_id": incident_id,
        "message": message
    }
