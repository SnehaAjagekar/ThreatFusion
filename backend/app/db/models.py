import os
import datetime
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import declarative_base, sessionmaker, relationship

DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "data",
    "threatfusion.db"
)

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DB_PATH}")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class EmailDatasetUpload(Base):
    __tablename__ = "email_dataset_uploads"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    upload_time = Column(DateTime, default=datetime.datetime.utcnow)
    total_rows = Column(Integer, default=0)
    valid_rows = Column(Integer, default=0)
    invalid_rows = Column(Integer, default=0)
    external_email_rows = Column(Integer, default=0)
    detected_columns = Column(JSON, nullable=True)
    processing_status = Column(String(50), default="COMPLETED")

    results = relationship("EmailThreatResult", back_populates="upload", cascade="all, delete-orphan")


class EmailThreatResult(Base):
    __tablename__ = "email_threat_results"

    id = Column(Integer, primary_key=True, index=True)
    upload_id = Column(Integer, ForeignKey("email_dataset_uploads.id"), nullable=True)
    user_id = Column(String(100), index=True, nullable=True)
    date_str = Column(String(50), index=True, nullable=True)
    sender = Column(String(255), nullable=True)
    recipient = Column(String(255), nullable=True)
    external_recipient_count = Column(Integer, default=0)
    total_emails_sent = Column(Integer, default=1)
    risk_score = Column(Float, nullable=False)
    classification = Column(String(50), nullable=False)  # LOW, MEDIUM, HIGH, CRITICAL
    category = Column(String(50), nullable=False)       # NORMAL, SUSPICIOUS, HIGH_RISK
    severity = Column(String(50), nullable=False)
    main_reason = Column(String(255), nullable=True)
    model_version = Column(String(50), default="XGBoost_Email_v1.0")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    upload = relationship("EmailDatasetUpload", back_populates="results")
    indicators = relationship("EmailThreatIndicator", back_populates="result", cascade="all, delete-orphan")


class EmailThreatIndicator(Base):
    __tablename__ = "email_threat_indicators"

    id = Column(Integer, primary_key=True, index=True)
    result_id = Column(Integer, ForeignKey("email_threat_results.id"), nullable=False)
    indicator_type = Column(String(100), nullable=False)
    indicator_value = Column(String(255), nullable=True)
    risk_contribution = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    result = relationship("EmailThreatResult", back_populates="indicators")


# ============================================================
# SOAR DATABASE MODELS
# ============================================================

class SOARIncident(Base):
    __tablename__ = "soar_incidents"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(String(50), unique=True, index=True, nullable=False)
    threat_type = Column(String(50), nullable=False)  # INSIDER, EXTERNAL_EMAIL, INTERNAL_EMAIL, COMBINED
    user_id = Column(String(100), index=True, nullable=True)
    email_id = Column(String(100), index=True, nullable=True)
    risk_score = Column(Float, nullable=False)
    severity = Column(String(50), nullable=False, default="CRITICAL")
    status = Column(String(50), nullable=False, default="OPEN")  # OPEN, IN_PROGRESS, RESOLVED, COMPLETED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

    actions = relationship("SOARAction", back_populates="incident", cascade="all, delete-orphan")
    audit_logs = relationship("SOARAuditLog", back_populates="incident", cascade="all, delete-orphan")


class SOARAction(Base):
    __tablename__ = "soar_actions"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(String(50), ForeignKey("soar_incidents.incident_id"), nullable=False)
    action_type = Column(String(100), nullable=False)  # SUSPEND_USER, QUARANTINE_EMAIL, etc.
    target_type = Column(String(50), nullable=False)  # USER, EMAIL, SENDER, DOMAIN, SYSTEM
    target_id = Column(String(255), nullable=False)
    status = Column(String(50), nullable=False, default="SUCCESS")  # SUCCESS, FAILED, SKIPPED
    message = Column(Text, nullable=True)
    executed_at = Column(DateTime, default=datetime.datetime.utcnow)

    incident = relationship("SOARIncident", back_populates="actions")


class SOARAuditLog(Base):
    __tablename__ = "soar_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(String(50), ForeignKey("soar_incidents.incident_id"), nullable=True)
    action = Column(String(100), nullable=False)
    actor = Column(String(100), default="SOAR_AUTOMATION_ENGINE")
    target = Column(String(255), nullable=False)
    result = Column(String(50), default="SUCCESS")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    details = Column(Text, nullable=True)

    incident = relationship("SOARIncident", back_populates="audit_logs")


class UserSecurityStatus(Base):
    __tablename__ = "user_security_status"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(100), unique=True, index=True, nullable=False)
    status = Column(String(50), nullable=False, default="ACTIVE")  # ACTIVE, SUSPENDED
    suspended_at = Column(DateTime, nullable=True)
    restored_at = Column(DateTime, nullable=True)
    reason = Column(String(255), nullable=True)
    incident_id = Column(String(50), nullable=True)


class EmailSecurityStatus(Base):
    __tablename__ = "email_security_status"

    id = Column(Integer, primary_key=True, index=True)
    email_id = Column(String(100), unique=True, index=True, nullable=False)
    status = Column(String(50), nullable=False, default="NORMAL")  # NORMAL, FLAGGED, QUARANTINED, BLOCKED, RELEASED
    sender = Column(String(255), nullable=True)
    recipient = Column(String(255), nullable=True)
    quarantined_at = Column(DateTime, nullable=True)
    reason = Column(String(255), nullable=True)
    incident_id = Column(String(50), nullable=True)


class BlockedEntity(Base):
    __tablename__ = "blocked_entities"

    id = Column(Integer, primary_key=True, index=True)
    entity_type = Column(String(50), nullable=False)  # SENDER, DOMAIN, URL
    entity_value = Column(String(255), unique=True, index=True, nullable=False)
    blocked_at = Column(DateTime, default=datetime.datetime.utcnow)
    reason = Column(String(255), nullable=True)
    incident_id = Column(String(50), nullable=True)


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
