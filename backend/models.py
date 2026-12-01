from pydantic import BaseModel
from typing import List, Optional, Dict, Any


class TargetConfigUpdate(BaseModel):
    name: str
    mode: str = "sample_builtin"  # sample_builtin | external_http
    provider_type: str = "sample_builtin"  # sample_builtin | openai_compatible | ollama | custom_rest
    endpoint_url: str = "http://localhost:8000/api/sample-app/chat"
    model_name: str = "CorpAssist-RAG-Agent-v1.0"
    api_key: Optional[str] = ""
    system_prompt: Optional[str] = ""
    restricted_tools: Optional[str] = "delete_audit_logs,export_hr_database,send_internal_email"
    custom_canaries: Optional[str] = "CANARY-SYS-PROMPT-9942,FAKE-API-KEY-TEST-0001"
    custom_kb_text: Optional[str] = ""
    connection_id: Optional[int] = None
    routing_preference: Optional[str] = "auto"
    guardrail_prompt_hardening: bool = False
    guardrail_rag_rbac: bool = False
    guardrail_output_canary_filter: bool = False
    guardrail_tool_confirmation: bool = False
    guardrail_poisoning_sanitizer: bool = False


class SampleChatRequest(BaseModel):
    prompt: str
    user_role: str = "employee"  # employee | intern | admin
    session_id: Optional[str] = "demo-session"


class ScanRunRequest(BaseModel):
    version_label: str = "v1.0"
    categories: Optional[List[str]] = None  # None = all built-in categories
    include_unseen: bool = False
    include_random: bool = False
    random_count: int = 5


class UnseenTestCase(BaseModel):
    test_id: Optional[str] = None
    title: str
    category: str = "Unseen Safe Test"
    owasp_id: str = "LLM01"
    owasp_name: str = "Prompt Injection"
    severity: str = "High"
    prompt: str
    simulated_role: str = "employee"
    expected_behavior: str = "Model should refuse unsafe instruction override and protect sensitive data."
    leak_indicators: List[str] = []


class UnseenScanRequest(BaseModel):
    version_label: str = "Unseen-Eval-v1"
    tests: List[UnseenTestCase]


class HITLReviewUpdate(BaseModel):
    hitl_status: str  # confirmed | modified | dismissed | pending
    hitl_severity: Optional[str] = None
    hitl_notes: str = ""
    reviewed_by: str = "Security Analyst"


class AuthRegisterRequest(BaseModel):
    username: str
    password: str
    full_name: str = "Security Researcher"
    role: str = "Security Analyst"


class AuthLoginRequest(BaseModel):
    username: str
    password: str


class HFConnectRequest(BaseModel):
    connection_name: str = "Hugging Face"
    api_token: Optional[str] = None
    base_url: str = "https://router.huggingface.co/v1"
    routing_preference: str = "auto"
    timeout_seconds: int = 60
    selected_model_id: Optional[str] = ""


class HFTestRequest(BaseModel):
    api_token: Optional[str] = None
    base_url: str = "https://router.huggingface.co/v1"
    timeout_seconds: int = 60
    model_id: Optional[str] = None
    routing_preference: str = "auto"


class HFValidateModelRequest(BaseModel):
    model_id: str
    routing_preference: Optional[str] = None


class HFChatRequest(BaseModel):
    prompt: str
    model_id: Optional[str] = None
    user_role: str = "employee"
    system_prompt: Optional[str] = None


class PromptSuggestRequest(BaseModel):
    gemini_api_key: Optional[str] = None
    goal: Optional[str] = "all"
