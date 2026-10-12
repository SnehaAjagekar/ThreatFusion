import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.db.models import SOARIncident


def generate_next_incident_id(db: Session) -> str:
    """Generates sequential incident IDs e.g. INC-1001, INC-1002."""
    last_inc = db.query(SOARIncident).order_by(SOARIncident.id.desc()).first()
    if not last_inc:
        return "INC-1001"
    try:
        num = int(last_inc.incident_id.replace("INC-", ""))
        return f"INC-{num + 1}"
    except Exception:
        return f"INC-{1000 + last_inc.id + 1}"


def create_soar_incident(
    db: Session,
    threat_type: str,
    risk_score: float,
    user_id: Optional[str] = None,
    email_id: Optional[str] = None,
    severity: str = "CRITICAL",
    status: str = "COMPLETED"
) -> SOARIncident:
    """Creates a SOAR security incident record."""
    inc_id = generate_next_incident_id(db)
    incident = SOARIncident(
        incident_id=inc_id,
        threat_type=threat_type,
        user_id=user_id,
        email_id=email_id,
        risk_score=risk_score,
        severity=severity,
        status=status,
        created_at=datetime.datetime.utcnow()
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)
    return incident
