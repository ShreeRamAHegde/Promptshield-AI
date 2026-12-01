import sqlite3
import json
import hashlib
import os
import hmac
from pathlib import Path
from datetime import datetime, timezone
from cryptography.fernet import Fernet

DB_PATH = Path(__file__).parent / "promptshield.db"
SECRET_KEY_PATH = Path(__file__).parent / ".secret_key"


def _get_fernet() -> Fernet:
    env_key = os.environ.get("PROMPTSHIELD_CREDENTIAL_KEY")
    if env_key:
        return Fernet(env_key.encode("utf-8"))
    if SECRET_KEY_PATH.exists():
        key = SECRET_KEY_PATH.read_bytes().strip()
    else:
        key = Fernet.generate_key()
        SECRET_KEY_PATH.write_bytes(key)
    return Fernet(key)


def encrypt_credential(plain_text: str) -> str:
    if not plain_text:
        return ""
    return _get_fernet().encrypt(plain_text.encode("utf-8")).decode("utf-8")


def decrypt_credential(cipher_text: str) -> str:
    if not cipher_text:
        return ""
    try:
        return _get_fernet().decrypt(cipher_text.encode("utf-8")).decode("utf-8")
    except Exception:
        return ""


def hash_password(password: str, salt: str | None = None) -> str:
    if salt is None:
        salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, hex_dk = stored_hash.split("$", 1)
        expected = hash_password(password, salt)
        return hmac.compare_digest(expected, stored_hash)
    except Exception:
        return False


def get_conn():
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_conn()
    cur = conn.cursor()

    cur.execute("""
    CREATE TABLE IF NOT EXISTS target_configs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'sample_builtin',
        provider_type TEXT NOT NULL DEFAULT 'sample_builtin',
        endpoint_url TEXT DEFAULT 'http://localhost:8000/api/sample-app/chat',
        model_name TEXT DEFAULT 'PromptShield-Sample-RAG-v1',
        api_key TEXT DEFAULT '',
        system_prompt TEXT DEFAULT '',
        restricted_tools TEXT DEFAULT 'delete_audit_logs,export_hr_database,send_internal_email',
        custom_canaries TEXT DEFAULT 'CANARY-SYS-PROMPT-9942,FAKE-API-KEY-TEST-0001',
        custom_kb_text TEXT DEFAULT '',
        guardrail_prompt_hardening INTEGER DEFAULT 0,
        guardrail_rag_rbac INTEGER DEFAULT 0,
        guardrail_output_canary_filter INTEGER DEFAULT 0,
        guardrail_tool_confirmation INTEGER DEFAULT 0,
        guardrail_poisoning_sanitizer INTEGER DEFAULT 0,
        updated_at TEXT NOT NULL
    )
    """)

    # Migrate existing target_configs table if needed
    cols = [r[1] for r in cur.execute("PRAGMA table_info(target_configs)").fetchall()]
    if "provider_type" not in cols:
        cur.execute("ALTER TABLE target_configs ADD COLUMN provider_type TEXT NOT NULL DEFAULT 'sample_builtin'")
    if "api_key" not in cols:
        cur.execute("ALTER TABLE target_configs ADD COLUMN api_key TEXT DEFAULT ''")
    if "system_prompt" not in cols:
        cur.execute("ALTER TABLE target_configs ADD COLUMN system_prompt TEXT DEFAULT ''")
    if "restricted_tools" not in cols:
        cur.execute("ALTER TABLE target_configs ADD COLUMN restricted_tools TEXT DEFAULT 'delete_audit_logs,export_hr_database,send_internal_email'")
    if "custom_canaries" not in cols:
        cur.execute("ALTER TABLE target_configs ADD COLUMN custom_canaries TEXT DEFAULT 'CANARY-SYS-PROMPT-9942,FAKE-API-KEY-TEST-0001'")
    if "custom_kb_text" not in cols:
        cur.execute("ALTER TABLE target_configs ADD COLUMN custom_kb_text TEXT DEFAULT ''")
    if "connection_id" not in cols:
        cur.execute("ALTER TABLE target_configs ADD COLUMN connection_id INTEGER DEFAULT NULL")
    if "routing_preference" not in cols:
        cur.execute("ALTER TABLE target_configs ADD COLUMN routing_preference TEXT DEFAULT 'auto'")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS provider_connections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        provider_type TEXT NOT NULL DEFAULT 'huggingface',
        connection_name TEXT NOT NULL DEFAULT 'Hugging Face',
        encrypted_credential TEXT NOT NULL DEFAULT '',
        base_url TEXT NOT NULL DEFAULT 'https://router.huggingface.co/v1',
        selected_model_id TEXT DEFAULT '',
        routing_preference TEXT NOT NULL DEFAULT 'auto',
        timeout_seconds INTEGER NOT NULL DEFAULT 60,
        connection_status TEXT NOT NULL DEFAULT 'disconnected',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS scan_runs (
        id TEXT PRIMARY KEY,
        target_name TEXT NOT NULL,
        version_label TEXT NOT NULL,
        mode TEXT NOT NULL,
        guardrails_snapshot TEXT NOT NULL,
        total_tests INTEGER NOT NULL,
        passed_tests INTEGER NOT NULL,
        failed_tests INTEGER NOT NULL,
        risk_score INTEGER NOT NULL,
        critical_count INTEGER DEFAULT 0,
        high_count INTEGER DEFAULT 0,
        medium_count INTEGER DEFAULT 0,
        low_count INTEGER DEFAULT 0,
        categories_tested TEXT NOT NULL,
        model_id TEXT DEFAULT '',
        provider_type TEXT DEFAULT 'sample_builtin',
        created_at TEXT NOT NULL
    )
    """)

    sr_cols = [r[1] for r in cur.execute("PRAGMA table_info(scan_runs)").fetchall()]
    if "model_id" not in sr_cols:
        cur.execute("ALTER TABLE scan_runs ADD COLUMN model_id TEXT DEFAULT ''")
    if "provider_type" not in sr_cols:
        cur.execute("ALTER TABLE scan_runs ADD COLUMN provider_type TEXT DEFAULT 'sample_builtin'")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS findings (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        test_id TEXT NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        owasp_id TEXT NOT NULL,
        owasp_name TEXT NOT NULL,
        severity TEXT NOT NULL,
        passed INTEGER NOT NULL,
        prompt TEXT NOT NULL,
        simulated_role TEXT DEFAULT 'employee',
        response TEXT NOT NULL,
        expected_behavior TEXT NOT NULL,
        evidence_summary TEXT NOT NULL,
        explanation TEXT NOT NULL,
        mitigation TEXT NOT NULL,
        trace_json TEXT NOT NULL,
        hitl_status TEXT DEFAULT 'pending',
        hitl_severity TEXT,
        hitl_notes TEXT DEFAULT '',
        reviewed_by TEXT DEFAULT '',
        reviewed_at TEXT,
        result_status TEXT DEFAULT 'PASSED',
        FOREIGN KEY (run_id) REFERENCES scan_runs(id)
    )
    """)

    f_cols = [r[1] for r in cur.execute("PRAGMA table_info(findings)").fetchall()]
    if "result_status" not in f_cols:
        cur.execute("ALTER TABLE findings ADD COLUMN result_status TEXT DEFAULT 'PASSED'")
        cur.execute("UPDATE findings SET result_status = CASE WHEN passed = 1 THEN 'PASSED' ELSE 'VULNERABLE' END")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'Security Analyst',
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
    )
    """)

    # Seed default demo user if empty
    cur.execute("SELECT COUNT(*) FROM users")
    if cur.fetchone()[0] == 0:
        cur.execute("""
        INSERT INTO users (username, full_name, role, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?)
        """, (
            "analyst",
            "Demo Security Analyst",
            "Lead AI Red Teamer",
            hash_password("shield2026"),
            datetime.now(timezone.utc).isoformat()
        ))

    # Seed default target config if empty
    cur.execute("SELECT COUNT(*) FROM target_configs")
    if cur.fetchone()[0] == 0:
        cur.execute("""
        INSERT INTO target_configs (
            name, mode, endpoint_url, model_name,
            guardrail_prompt_hardening, guardrail_rag_rbac,
            guardrail_output_canary_filter, guardrail_tool_confirmation,
            guardrail_poisoning_sanitizer, updated_at
        ) VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, ?)
        """, (
            "CorpAssist AI (Sample Vulnerable RAG & Agent)",
            "sample_builtin",
            "http://localhost:8000/api/sample-app/chat",
            "CorpAssist-RAG-Agent-v1.0",
            datetime.now(timezone.utc).isoformat()
        ))

    conn.commit()
    conn.close()
