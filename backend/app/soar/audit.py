import datetime
from typing import Optional
from sqlalchemy.orm import Session
from app.db.models import SOARAuditLog


def log_soar_audit(
    db: Session,
    action: str,
    target: str,
    result: str = "SUCCESS",
    incident_id: Optional[str] = None,
    actor: str = "SOAR_AUTOMATION_ENGINE",
    details: Optional[str] = None
) -> SOARAuditLog:
    """Writes an immutable SOAR audit log entry."""
    audit_entry = SOARAuditLog(
        incident_id=incident_id,
        action=action,
        actor=actor,
        target=target,
        result=result,
        timestamp=datetime.datetime.utcnow(),
        details=details
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(audit_entry)
    return audit_entry
