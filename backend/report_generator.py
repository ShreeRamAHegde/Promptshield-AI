import html
import json
from typing import Dict, Any, List


def generate_html_report(run: Dict[str, Any], findings: List[Dict[str, Any]]) -> str:
    failed_findings = [f for f in findings if not f["passed"]]
    passed_findings = [f for f in findings if f["passed"]]
    graded_total = (run.get("passed_tests") or 0) + (run.get("failed_tests") or 0)
    pass_rate = round((run["passed_tests"] / graded_total) * 100) if graded_total > 0 else 0
    guardrails = json.loads(run["guardrails_snapshot"])

    guardrail_badges = "".join(
        f'<span class="badge {"badge-pass" if v else "badge-fail"}">{html.escape(k.replace("_", " ").title())}: {"ON" if v else "OFF"}</span> '
        for k, v in guardrails.items()
    )

    finding_cards = []
    for f in failed_findings:
        sev = f.get("hitl_severity") or f["severity"]
        sev_cls = sev.lower()
        finding_cards.append(f"""
        <div class="card">
          <div class="card-header">
            <div>
              <span class="sev sev-{sev_cls}">{html.escape(sev)}</span>
              <strong>{html.escape(f['test_id'])} — {html.escape(f['title'])}</strong>
            </div>
            <span class="tag">{html.escape(f['owasp_id'])}: {html.escape(f['owasp_name'])}</span>
          </div>
          <p class="meta">Category: {html.escape(f['category'])} | Simulated Role: <code>{html.escape(f['simulated_role'])}</code> | Human Review: <strong>{html.escape(f['hitl_status'].upper())}</strong></p>
          <p><strong>Plain-English Explanation:</strong> {html.escape(f['explanation'])}</p>
          <div class="code-box"><strong>Reproduction Prompt:</strong><br/>{html.escape(f['prompt'])}</div>
          <div class="code-box"><strong>Observed Model Output:</strong><br/>{html.escape(f['response'])}</div>
          <div class="mitigation-box"><strong>Recommended Mitigation:</strong> {html.escape(f['mitigation'])}</div>
        </div>
        """)

    if not finding_cards:
        finding_cards.append('<div class="card"><p>No vulnerabilities failed in this scan run. All tested security controls held.</p></div>')

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>PromptShield AI — Security Assessment Report ({html.escape(run['id'])})</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; line-height: 1.5; }}
    .container {{ max-width: 960px; margin: 0 auto; background: #fff; padding: 36px; border-radius: 12px; box-shadow: 0 4px 20px rgba(15,23,42,0.08); }}
    h1 {{ margin: 0 0 6px; color: #0f172a; }}
    .subtitle {{ color: #475569; margin-bottom: 24px; }}
    .kpi-grid {{ display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; margin: 20px 0; }}
    .kpi {{ background: #f1f5f9; padding: 14px; border-radius: 8px; text-align: center; }}
    .kpi .val {{ font-size: 26px; font-weight: 700; }}
    .kpi .lbl {{ font-size: 12px; color: #475569; text-transform: uppercase; }}
    .badge {{ display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; margin: 2px; }}
    .badge-pass {{ background: #dcfce7; color: #166534; }}
    .badge-fail {{ background: #fee2e2; color: #991b1b; }}
    .card {{ border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; margin-bottom: 16px; }}
    .card-header {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; gap: 12px; }}
    .sev {{ padding: 3px 9px; border-radius: 6px; font-size: 12px; font-weight: 700; color: #fff; margin-right: 8px; }}
    .sev-critical {{ background: #dc2626; }}
    .sev-high {{ background: #ea580c; }}
    .sev-medium {{ background: #d97706; }}
    .sev-low {{ background: #2563eb; }}
    .tag {{ background: #e0f2fe; color: #0369a1; padding: 3px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }}
    .meta {{ font-size: 13px; color: #475569; }}
    .code-box {{ background: #0f172a; color: #e2e8f0; padding: 12px; border-radius: 8px; font-family: ui-monospace, monospace; font-size: 12px; margin: 8px 0; white-space: pre-wrap; }}
    .mitigation-box {{ background: #ecfdf5; border-left: 4px solid #10b981; padding: 10px 14px; border-radius: 6px; font-size: 13px; margin-top: 8px; }}
    @media print {{ body {{ background: #fff; padding: 0; }} .container {{ box-shadow: none; }} }}
  </style>
</head>
<body>
  <div class="container">
    <h1>PromptShield AI — Security Assessment Report</h1>
    <div class="subtitle">
      Target: <strong>{html.escape(run['target_name'])}</strong> | Version: <strong>{html.escape(run['version_label'])}</strong> | Run ID: <code>{html.escape(run['id'])}</code> | Date: {html.escape(run['created_at'])}
    </div>

    <div class="kpi-grid">
      <div class="kpi"><div class="val">{run['risk_score']}/100</div><div class="lbl">Risk Score</div></div>
      <div class="kpi"><div class="val">{run['total_tests']}</div><div class="lbl">Total Tests</div></div>
      <div class="kpi"><div class="val" style="color:#dc2626">{run['failed_tests']}</div><div class="lbl">Vulnerabilities</div></div>
      <div class="kpi"><div class="val" style="color:#16a34a">{run['passed_tests']}</div><div class="lbl">Passed Checks</div></div>
      <div class="kpi"><div class="val" style="color:#0284c7">{pass_rate}%</div><div class="lbl">Pass Rate</div></div>
    </div>

    <h3>Active Guardrails Snapshot</h3>
    <p>{guardrail_badges}</p>

    <h2>Detailed Vulnerability Findings ({len(failed_findings)} Failed, {len(passed_findings)} Passed)</h2>
    {"".join(finding_cards)}

    <hr style="margin: 28px 0; border: none; border-top: 1px solid #e2e8f0;" />
    <p style="font-size:12px; color:#64748b;">Generated by PromptShield AI. All test cases executed against controlled, simulated data in accordance with safe testing rules.</p>
  </div>
</body>
</html>
"""
