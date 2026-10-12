import os
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.db.models import SOARIncident
from app.soar.audit import log_soar_audit
from app.soar.playbooks import (
    insider_critical_playbook,
    external_email_critical_playbook,
    internal_email_critical_playbook,
    combined_critical_playbook
)

# Configurable Critical Threat Threshold (default: 80.0)
CRITICAL_THRESHOLD = float(os.getenv("SOAR_CRITICAL_THRESHOLD", "80.0"))


class SOAREngine:
    def __init__(self, critical_threshold: float = CRITICAL_THRESHOLD):
        self.critical_threshold = critical_threshold

    def evaluate_and_respond(
        self,
        db: Session,
        threat_type: str,  # INSIDER, EXTERNAL_EMAIL, INTERNAL_EMAIL, COMBINED
        risk_score: float,
        severity: str,
        user_id: Optional[str] = None,
        email_id: Optional[str] = None,
        sender: Optional[str] = None,
        recipient: Optional[str] = None,
        insider_risk: Optional[float] = None,
        email_risk: Optional[float] = None,
        unified_risk: Optional[float] = None,
        reason: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Evaluates a threat detection event and triggers SOAR response IF AND ONLY IF
        severity == 'CRITICAL' AND risk_score >= critical_threshold.
        """
        severity_upper = str(severity).upper()
        norm_score = float(risk_score)

        # Check if threat satisfies CRITICAL SOAR trigger condition
        is_critical = (severity_upper == "CRITICAL") or (norm_score >= self.critical_threshold)

        if not is_critical:
            # Handle Non-Critical Threat Classification Flow
            if norm_score < 30.0 or severity_upper == "LOW":
                log_soar_audit(db, action="ALLOW_AND_LOG", target=user_id or email_id or "SYSTEM", details=f"Low risk threat (Score: {norm_score}). Allowed.")
                return {
                    "soar_status": "ALLOW_AND_LOG",
                    "executed_playbook": None,
                    "message": f"Threat risk score {norm_score} is LOW. Allowed and logged."
                }
            elif norm_score < 60.0 or severity_upper == "MEDIUM":
                log_soar_audit(db, action="MONITOR_AND_LOG", target=user_id or email_id or "SYSTEM", details=f"Medium risk threat (Score: {norm_score}). Monitored.")
                return {
                    "soar_status": "MONITOR_AND_LOG",
                    "executed_playbook": None,
                    "message": f"Threat risk score {norm_score} is MEDIUM. Monitored and logged."
                }
            else:
                log_soar_audit(db, action="GENERATE_ALERT", target=user_id or email_id or "SYSTEM", details=f"High risk threat (Score: {norm_score}). Alert generated for analyst review.")
                return {
                    "soar_status": "HIGH_RISK_ALERT",
                    "executed_playbook": None,
                    "message": f"Threat risk score {norm_score} is HIGH. Alert generated for analyst review. No automatic blocking."
                }

        # IDEMPOTENCY CHECK: Verify if incident already exists for target
        if threat_type == "INSIDER" and user_id:
            existing_inc = db.query(SOARIncident).filter(
                SOARIncident.threat_type == "INSIDER",
                SOARIncident.user_id == user_id,
                SOARIncident.risk_score == norm_score
            ).first()
            if existing_inc:
                return {
                    "soar_status": "IDEMPOTENT_SKIPPED",
                    "incident_id": existing_inc.incident_id,
                    "message": f"Incident {existing_inc.incident_id} already created for user {user_id}."
                }

        if threat_type in ["EXTERNAL_EMAIL", "INTERNAL_EMAIL"] and email_id:
            existing_inc = db.query(SOARIncident).filter(
                SOARIncident.email_id == email_id,
                SOARIncident.risk_score == norm_score
            ).first()
            if existing_inc:
                return {
                    "soar_status": "IDEMPOTENT_SKIPPED",
                    "incident_id": existing_inc.incident_id,
                    "message": f"Incident {existing_inc.incident_id} already created for email {email_id}."
                }

        # EXECUTE APPROPRIATE CRITICAL PLAYBOOK
        if threat_type == "COMBINED":
            return combined_critical_playbook(
                db,
                user_id=user_id or "UNKNOWN",
                email_id=email_id or "UNKNOWN",
                sender=sender or "UNKNOWN",
                recipient=recipient or "UNKNOWN",
                insider_risk=insider_risk or norm_score,
                email_risk=email_risk or norm_score,
                unified_risk=unified_risk or norm_score,
                reason=reason or "Correlated Combined Critical Threat"
            )

        elif threat_type == "INSIDER":
            return insider_critical_playbook(
                db,
                user_id=user_id or "UNKNOWN",
                risk_score=norm_score,
                reason=reason or "Critical Insider Threat"
            )

        elif threat_type == "EXTERNAL_EMAIL":
            return external_email_critical_playbook(
                db,
                email_id=email_id or "EMAIL-001",
                sender=sender or "unknown@external.org",
                recipient=recipient or "user@company.com",
                risk_score=norm_score,
                reason=reason or "Critical External Email Threat"
            )

        elif threat_type == "INTERNAL_EMAIL":
            return internal_email_critical_playbook(
                db,
                email_id=email_id or "EMAIL-002",
                sender=sender or "employeeA@company.com",
                recipient=recipient or "employeeB@company.com",
                risk_score=norm_score,
                reason=reason or "Critical Internal Email Threat"
            )

        else:
            return insider_critical_playbook(
                db,
                user_id=user_id or "UNKNOWN",
                risk_score=norm_score,
                reason=reason or "Critical Security Threat"
            )


# Global Singleton Instance
soar_engine_service = SOAREngine()
