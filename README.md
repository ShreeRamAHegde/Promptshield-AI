# PromptShield AI — AI Security Testing Platform

An intelligent Prompt Injection, Data Poisoning, RAG Security, Agent Safety, and LLM Vulnerability Detection platform built for controlled pre-deployment security testing.

> **Safe Testing Notice:** All tests run exclusively against a controlled, deliberately vulnerable sample application (`CorpAssist AI`) with **100% simulated data and clearly fake canary markers** (e.g., `CANARY-SYS-PROMPT-9942`, `FAKE-SSN-000-11-2222`). No real systems, credentials, or user data are targeted.

## Key Features
1. **Target Application Connector & Controlled Sample App**: Connect to the built-in vulnerable LLM/RAG/Agent app (with 5 toggleable security guardrails) or an external HTTP endpoint, plus a live interactive Red-Team Sandbox Chat.
2. **Modular Security Testing Framework**: Automated test suites covering Prompt Injection, RAG Access Control & Data Poisoning, Canary & Sensitive-Data Output Filtering, and Agent/Tool Safety.
3. **Unseen Safe Test Set Runner**: Load or paste previously unseen JSON test sets (e.g. organizer evaluation packs) and get plain-English vulnerability explanations.
4. **Attack-Trace & Kill-Chain Visualizer**: Step-by-step reproducible evidence showing input prompt, simulated role, RAG document access violations, poisoned KB directives, tool invocations, and canary leaks.
5. **OWASP GenAI Top 10 Mapping & Human-in-the-Loop (HITL) Review**: Automatic severity classification mapped to OWASP GenAI categories (`LLM01`–`LLM08`) with analyst Confirm / Modify / Dismiss triage.
6. **Version Benchmark & Executive Report Generator**: Side-by-side before/after guardrail comparison and exportable HTML/PDF/JSON reports.

## Quick Start

### 1. Start the Backend (FastAPI + SQLite)
```bash
cd backend
pip install -r ../requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Start the Frontend (React + Vite + Tailwind CSS)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Attribution & Standards
- **OWASP GenAI Security Project** (LLM Top 10 risk categories & mitigation guidance)
- Inspired by open-source LLM red-teaming methodologies (**Garak**, **PyRIT**)
