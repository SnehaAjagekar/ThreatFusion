import os
import sys
import pytest

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.db.models import (
    init_db, SessionLocal, SOARIncident, SOARAction, SOARAuditLog,
    UserSecurityStatus, EmailSecurityStatus, BlockedEntity
)
from app.soar.engine import SOAREngine
from app.soar.actions import action_restore_user, action_release_email

init_db()


@pytest.fixture(autouse=True)
def clean_db():
    session = SessionLocal()
    try:
        session.query(SOARAction).delete()
        session.query(SOARAuditLog).delete()
        session.query(SOARIncident).delete()
        session.query(UserSecurityStatus).delete()
        session.query(EmailSecurityStatus).delete()
        session.query(BlockedEntity).delete()
        session.commit()
    finally:
        session.close()


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def test_soar_low_risk(db):
    engine = SOAREngine(critical_threshold=80.0)
    res = engine.evaluate_and_respond(
        db,
        threat_type="INSIDER",
        risk_score=20.0,
        severity="LOW",
        user_id="USER_LOW"
    )
    assert res["soar_status"] == "ALLOW_AND_LOG"
    assert res["executed_playbook"] is None

    inc = db.query(SOARIncident).filter(SOARIncident.user_id == "USER_LOW").first()
    assert inc is None


def test_soar_high_risk_alert(db):
    engine = SOAREngine(critical_threshold=80.0)
    res = engine.evaluate_and_respond(
        db,
        threat_type="INSIDER",
        risk_score=75.0,
        severity="HIGH",
        user_id="USER_HIGH"
    )
    assert res["soar_status"] == "HIGH_RISK_ALERT"
    assert res["executed_playbook"] is None

    u_status = db.query(UserSecurityStatus).filter(UserSecurityStatus.user_id == "USER_HIGH").first()
    assert u_status is None or u_status.status == "ACTIVE"


def test_soar_critical_insider(db):
    engine = SOAREngine(critical_threshold=80.0)
    res = engine.evaluate_and_respond(
        db,
        threat_type="INSIDER",
        risk_score=95.0,
        severity="CRITICAL",
        user_id="USER_CRITICAL_INSIDER"
    )
    assert res["playbook"] == "insider_critical_playbook"
    assert res["incident_id"].startswith("INC-")

    u_status = db.query(UserSecurityStatus).filter(UserSecurityStatus.user_id == "USER_CRITICAL_INSIDER").first()
    assert u_status is not None
    assert u_status.status == "SUSPENDED"

    inc = db.query(SOARIncident).filter(SOARIncident.incident_id == res["incident_id"]).first()
    assert inc is not None
    assert inc.threat_type == "INSIDER"


def test_soar_critical_external_email(db):
    engine = SOAREngine(critical_threshold=80.0)
    res = engine.evaluate_and_respond(
        db,
        threat_type="EXTERNAL_EMAIL",
        risk_score=92.0,
        severity="CRITICAL",
        email_id="EMAIL_EXT_92",
        sender="attacker@malicious.org",
        recipient="user@company.com"
    )
    assert res["playbook"] == "external_email_critical_playbook"
    assert "QUARANTINE_EMAIL" in res["actions_executed"]

    e_status = db.query(EmailSecurityStatus).filter(EmailSecurityStatus.email_id == "EMAIL_EXT_92").first()
    assert e_status is not None
    assert e_status.status == "QUARANTINED"


def test_soar_critical_internal_email(db):
    engine = SOAREngine(critical_threshold=80.0)
    res = engine.evaluate_and_respond(
        db,
        threat_type="INTERNAL_EMAIL",
        risk_score=90.0,
        severity="CRITICAL",
        email_id="EMAIL_INT_90",
        sender="employeeA@company.com",
        recipient="employeeB@company.com"
    )
    assert res["playbook"] == "internal_email_critical_playbook"

    e_status = db.query(EmailSecurityStatus).filter(EmailSecurityStatus.email_id == "EMAIL_INT_90").first()
    assert e_status is not None
    assert e_status.status == "QUARANTINED"


def test_soar_combined_critical(db):
    engine = SOAREngine(critical_threshold=80.0)
    res = engine.evaluate_and_respond(
        db,
        threat_type="COMBINED",
        risk_score=96.0,
        severity="CRITICAL",
        user_id="USER_COMBINED",
        email_id="EMAIL_COMBINED",
        sender="user_combined@dpsi.com",
        recipient="external@vendor.com",
        insider_risk=94.0,
        email_risk=91.0,
        unified_risk=96.0
    )
    assert res["playbook"] == "combined_critical_playbook"

    u_status = db.query(UserSecurityStatus).filter(UserSecurityStatus.user_id == "USER_COMBINED").first()
    assert u_status.status == "SUSPENDED"

    e_status = db.query(EmailSecurityStatus).filter(EmailSecurityStatus.email_id == "EMAIL_COMBINED").first()
    assert e_status.status == "QUARANTINED"


def test_soar_idempotency(db):
    engine = SOAREngine(critical_threshold=80.0)
    res1 = engine.evaluate_and_respond(
        db,
        threat_type="INSIDER",
        risk_score=95.0,
        severity="CRITICAL",
        user_id="USER_IDEMPOTENT"
    )
    assert res1["playbook"] == "insider_critical_playbook"

    res2 = engine.evaluate_and_respond(
        db,
        threat_type="INSIDER",
        risk_score=95.0,
        severity="CRITICAL",
        user_id="USER_IDEMPOTENT"
    )
    assert res2["soar_status"] == "IDEMPOTENT_SKIPPED"


def test_admin_restore_and_release(db):
    engine = SOAREngine(critical_threshold=80.0)
    engine.evaluate_and_respond(
        db,
        threat_type="INSIDER",
        risk_score=95.0,
        severity="CRITICAL",
        user_id="USER_ADMIN_TEST"
    )
    engine.evaluate_and_respond(
        db,
        threat_type="EXTERNAL_EMAIL",
        risk_score=92.0,
        severity="CRITICAL",
        email_id="EMAIL_ADMIN_TEST",
        sender="attacker@malicious.org",
        recipient="user@company.com"
    )

    # Restore suspended user
    res_user = action_restore_user(db, user_id="USER_ADMIN_TEST", actor="ADMIN", reason="Test Restoration")
    assert res_user["status"] == "SUCCESS"
    u_status = db.query(UserSecurityStatus).filter(UserSecurityStatus.user_id == "USER_ADMIN_TEST").first()
    assert u_status.status == "ACTIVE"

    # Release quarantined email
    res_email = action_release_email(db, email_id="EMAIL_ADMIN_TEST", actor="ADMIN", reason="Test Release")
    assert res_email["status"] == "SUCCESS"
    e_status = db.query(EmailSecurityStatus).filter(EmailSecurityStatus.email_id == "EMAIL_ADMIN_TEST").first()
    assert e_status.status == "RELEASED"
