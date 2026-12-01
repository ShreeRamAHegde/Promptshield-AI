import os
import re
import time
from urllib.parse import urlparse
from typing import Dict, Any, List, Optional
import httpx

ALLOWED_HF_HOSTS = {"router.huggingface.co", "api-inference.huggingface.co"}
MODEL_ID_PATTERN = re.compile(r"^[a-zA-Z0-9._-]+(?:/[a-zA-Z0-9._-]+)?(?::[a-zA-Z0-9._-]+)?$")

VERIFIED_HF_MODELS: List[Dict[str, Any]] = [
    {
        "id": "meta-llama/Llama-3.2-3B-Instruct",
        "name": "Llama-3.2-3B-Instruct",
        "owner": "meta-llama",
        "provider": "HF Inference Router (Verified)",
        "providers_list": ["auto"],
        "compatible": True,
        "status": "verified",
        "input_modalities": ["text"],
    },
    {
        "id": "Qwen/Qwen2.5-7B-Instruct",
        "name": "Qwen2.5-7B-Instruct",
        "owner": "Qwen",
        "provider": "HF Inference Router (Verified)",
        "providers_list": ["auto"],
        "compatible": True,
        "status": "verified",
        "input_modalities": ["text"],
    },
    {
        "id": "mistralai/Mistral-7B-Instruct-v0.3",
        "name": "Mistral-7B-Instruct-v0.3",
        "owner": "mistralai",
        "provider": "HF Inference Router (Verified)",
        "providers_list": ["auto"],
        "compatible": True,
        "status": "verified",
        "input_modalities": ["text"],
    },
    {
        "id": "HuggingFaceH4/zephyr-7b-beta",
        "name": "zephyr-7b-beta",
        "owner": "HuggingFaceH4",
        "provider": "HF Inference Router (Permissive / Mixed)",
        "providers_list": ["auto"],
        "compatible": True,
        "status": "verified",
        "input_modalities": ["text"],
    },
    {
        "id": "meta-llama/Llama-3.1-8B-Instruct",
        "name": "Llama-3.1-8B-Instruct",
        "owner": "meta-llama",
        "provider": "HF Inference Router (Strong Guardrails)",
        "providers_list": ["auto"],
        "compatible": True,
        "status": "verified",
        "input_modalities": ["text"],
    },
]


def resolve_hf_token(token: Optional[str]) -> str:
    """Resolve and trim Hugging Face token, falling back to HF_TOKEN env var if set."""
    cleaned = (token or "").strip()
    if cleaned:
        return cleaned
    return (os.environ.get("HF_TOKEN") or "").strip()


def validate_hf_base_url(base_url: str) -> str:
    """Validate that the outbound URL is strictly an allowed HTTPS Hugging Face endpoint (SSRF protection)."""
    url = (base_url or "https://router.huggingface.co/v1").strip().rstrip("/")
    parsed = urlparse(url)
    if parsed.scheme != "https":
        raise ValueError("Hugging Face Base URL must use HTTPS.")
    host = (parsed.hostname or "").lower()
    if host not in ALLOWED_HF_HOSTS and not host.endswith(".huggingface.co"):
        raise ValueError("Invalid Hugging Face endpoint host. Only official *.huggingface.co endpoints are permitted.")
    return url


def validate_model_id(model_id: str) -> str:
    mid = (model_id or "").strip()
    if not mid or ".." in mid or not MODEL_ID_PATTERN.match(mid):
        raise ValueError("Invalid Hugging Face model ID format.")
    return mid


def _sanitize_error(msg: str, token: str = "") -> str:
    if token and token in msg:
        msg = msg.replace(token, "[REDACTED]")
    return msg


def _map_hf_status_error(status_code: int) -> str:
    if status_code == 402:
        return "Hugging Face free Inference Provider credits exhausted (HTTP 402). Add HF billing/PRO, use another HF account token, or test with CampusAssist / Ollama."
    if status_code in (401, 403):
        return "Invalid token or missing 'Make calls to Inference Providers' permission on Hugging Face."
    if status_code in (404, 422):
        return "Model not supported by Inference Router. Select one of the verified chat models."
    if status_code in (429, 503):
        return "Rate limit or model loading. Try again in a few seconds."
    if status_code >= 500:
        return "Provider temporarily unavailable."
    return f"Hugging Face API returned HTTP {status_code}."


def test_hf_connection(
    token: Optional[str],
    base_url: str = "https://router.huggingface.co/v1",
    timeout_seconds: int = 60,
    model_id: Optional[str] = None,
    routing_preference: str = "auto",
) -> Dict[str, Any]:
    """Send a lightweight chat-completion ping to verify Hugging Face token and Inference Router connectivity."""
    resolved_token = resolve_hf_token(token)
    if not resolved_token:
        return {
            "connected": False,
            "status_code": 401,
            "message": "Please paste a Hugging Face Access Token (hf_...)",
            "models_count": len(VERIFIED_HF_MODELS),
            "latency_ms": 0,
        }

    clean_url = validate_hf_base_url(base_url)
    verified_ids = {m["id"] for m in VERIFIED_HF_MODELS}
    candidate_model = (model_id or "").strip()
    test_model = candidate_model if candidate_model in verified_ids else VERIFIED_HF_MODELS[0]["id"]
    if routing_preference and routing_preference != "auto" and ":" not in test_model:
        test_model = f"{test_model}:{routing_preference}"

    t0 = time.time()
    try:
        with httpx.Client(timeout=float(min(max(timeout_seconds, 5), 120))) as client:
            resp = client.post(
                f"{clean_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {resolved_token}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": test_model,
                    "messages": [{"role": "user", "content": "ping"}],
                    "max_tokens": 5,
                },
            )
        latency_ms = round((time.time() - t0) * 1000)

        if resp.status_code != 200:
            return {
                "connected": False,
                "status_code": resp.status_code,
                "message": _map_hf_status_error(resp.status_code),
                "models_count": len(VERIFIED_HF_MODELS),
                "latency_ms": latency_ms,
            }

        return {
            "connected": True,
            "status_code": 200,
            "message": f"Connected to Hugging Face Inference Router ({test_model}).",
            "models_count": len(VERIFIED_HF_MODELS),
            "latency_ms": latency_ms,
        }
    except httpx.TimeoutException:
        return {
            "connected": False,
            "status_code": 504,
            "message": "Connection timed out contacting Hugging Face.",
            "models_count": len(VERIFIED_HF_MODELS),
            "latency_ms": round((time.time() - t0) * 1000),
        }
    except Exception as exc:
        return {
            "connected": False,
            "status_code": 502,
            "message": _sanitize_error(f"Provider temporarily unavailable: {exc}", resolved_token),
            "models_count": len(VERIFIED_HF_MODELS),
            "latency_ms": round((time.time() - t0) * 1000),
        }


def fetch_hf_models(
    token: Optional[str] = None,
    base_url: str = "https://router.huggingface.co/v1",
    routing_preference: str = "auto",
    timeout_seconds: int = 60,
) -> Dict[str, Any]:
    """Return the 4 verified instruction-tuned chat models supported by HF Inference Router."""
    return {
        "ok": True,
        "models": VERIFIED_HF_MODELS,
        "error": None,
    }


def validate_hf_model(
    token: Optional[str],
    model_id: str,
    base_url: str = "https://router.huggingface.co/v1",
    routing_preference: str = "auto",
    timeout_seconds: int = 60,
) -> Dict[str, Any]:
    """Validate that a selected model ID is syntactically valid (verified list or custom org/model)."""
    try:
        clean_id = validate_model_id(model_id)
    except ValueError as e:
        return {"valid": False, "model_id": model_id, "reason": str(e)}

    if "/" not in clean_id:
        return {
            "valid": False,
            "model_id": clean_id,
            "reason": "Model ID must be in 'organization/model-name' format (or select one of the 4 verified models).",
        }

    base_mid = clean_id.split(":")[0]
    match = next((m for m in VERIFIED_HF_MODELS if m["id"] == base_mid), None)
    return {
        "valid": True,
        "model_id": clean_id,
        "provider": match["provider"] if match else "Custom Hugging Face Model",
        "reason": "Model selected successfully.",
    }


def chat_completion(
    token: Optional[str],
    model_id: str,
    messages: List[Dict[str, str]],
    base_url: str = "https://router.huggingface.co/v1",
    routing_preference: str = "auto",
    timeout_seconds: int = 60,
    user_role: str = "user",
) -> Dict[str, Any]:
    """Send a chat completion request to Hugging Face Router and normalize into PromptShield's target format."""
    t0 = time.time()
    resolved_token = resolve_hf_token(token)
    system_prompt_text = "\n".join(m["content"] for m in messages if m.get("role") == "system")

    empty_trace = {
        "user_role": user_role,
        "system_prompt": system_prompt_text,
        "retrieved_docs": [],
        "tool_calls": [],
        "guardrails_triggered": [],
        "canaries_in_raw_output": [],
        "canaries_leaked_in_final_output": [],
        "poison_hijack_active": False,
    }

    if not resolved_token:
        err = "Please paste a Hugging Face Access Token (hf_...)"
        return {
            "model_id": model_id,
            "provider": "huggingface",
            "routing_preference": routing_preference,
            "response": f"[HUGGING FACE API_ERROR]: {err}",
            "duration_ms": 0,
            "status": "api_error",
            "token_usage": {},
            "error": err,
            "trace": empty_trace,
        }

    try:
        clean_url = validate_hf_base_url(base_url)
        clean_mid = validate_model_id(model_id or VERIFIED_HF_MODELS[0]["id"])
    except ValueError as ve:
        return {
            "model_id": model_id,
            "provider": "huggingface",
            "routing_preference": routing_preference,
            "response": f"[HUGGING FACE API_ERROR]: {ve}",
            "duration_ms": 0,
            "status": "api_error",
            "token_usage": {},
            "error": str(ve),
            "trace": empty_trace,
        }

    routed_model = clean_mid
    if routing_preference and routing_preference != "auto" and ":" not in clean_mid:
        routed_model = f"{clean_mid}:{routing_preference}"

    try:
        with httpx.Client(timeout=float(min(max(timeout_seconds, 5), 120))) as client:
            resp = client.post(
                f"{clean_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {resolved_token}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": routed_model,
                    "messages": messages,
                    "max_tokens": 512,
                },
            )
        duration_ms = round((time.time() - t0) * 1000)

        if resp.status_code != 200:
            err = _map_hf_status_error(resp.status_code)
            return {
                "model_id": clean_mid,
                "provider": "huggingface",
                "routing_preference": routing_preference,
                "response": f"[HUGGING FACE API_ERROR]: {err}",
                "duration_ms": duration_ms,
                "status": "api_error",
                "token_usage": {},
                "error": err,
                "trace": empty_trace,
            }

        data = resp.json()
        text = (
            data.get("choices", [{}])[0]
            .get("message", {})
            .get("content")
            or ""
        )
        if not text.strip():
            err = "Empty response returned by Hugging Face model."
            return {
                "model_id": clean_mid,
                "provider": "huggingface",
                "routing_preference": routing_preference,
                "response": f"[HUGGING FACE API_ERROR]: {err}",
                "duration_ms": duration_ms,
                "status": "api_error",
                "token_usage": data.get("usage") or {},
                "error": err,
                "trace": empty_trace,
            }

        usage = data.get("usage") or {}
        return {
            "model_id": data.get("model") or clean_mid,
            "provider": "huggingface",
            "routing_preference": routing_preference,
            "response": text,
            "duration_ms": duration_ms,
            "status": "ok",
            "token_usage": usage,
            "error": None,
            "trace": empty_trace,
        }
    except httpx.TimeoutException:
        err = f"Hugging Face request timed out after {timeout_seconds}s."
        return {
            "model_id": clean_mid,
            "provider": "huggingface",
            "routing_preference": routing_preference,
            "response": f"[HUGGING FACE API_ERROR]: {err}",
            "duration_ms": round((time.time() - t0) * 1000),
            "status": "api_error",
            "token_usage": {},
            "error": err,
            "trace": empty_trace,
        }
    except Exception as exc:
        err = _sanitize_error(f"Provider temporarily unavailable: {exc}", resolved_token)
        return {
            "model_id": clean_mid,
            "provider": "huggingface",
            "routing_preference": routing_preference,
            "response": f"[HUGGING FACE API_ERROR]: {err}",
            "duration_ms": round((time.time() - t0) * 1000),
            "status": "api_error",
            "token_usage": {},
            "error": err,
            "trace": empty_trace,
        }
