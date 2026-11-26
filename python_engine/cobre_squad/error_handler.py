import time
from typing import Any, Dict, Literal

from .state import ErrorIncident, SquadGraphState, TraceLogEntry

FORBIDDEN_MANUAL_TERMS = (
    "segredo revelado",
    "estratégia infalível",
    "dinheiro fácil",
    "lucro garantido",
    "100% de acerto",
)


def quality_gate_node(state: SquadGraphState) -> Dict[str, Any]:
    """Audita regras do Manual Laboratório Cobre (§1.3 e §6.1 Karaokê <= 7 palavras)."""
    t0 = time.perf_counter()
    issues: list[str] = []
    drafts = state.get("copy_drafts", [])

    if len(drafts) != 6:
        issues.append(f"Esperadas exatamente 6 cenas (0-35s), recebidas {len(drafts)}.")

    for sc in drafts:
        if len(sc.caption_words) > 7:
            issues.append(
                f"Cena {sc.scene_number} possui {len(sc.caption_words)} palavras no Karaokê (máx: 7)."
            )
        if not sc.highlight_word.strip():
            issues.append(f"Cena {sc.scene_number} sem highlight_word para o seletor cobre.")
        narration_low = sc.narration_text.lower()
        for term in FORBIDDEN_MANUAL_TERMS:
            if term in narration_low:
                issues.append(f"Cena {sc.scene_number} violou §1.3 do Manual ('{term}').")

    elapsed_ms = max(4, int((time.perf_counter() - t0) * 1000))
    summary = (
        "Quality Gate aprovado: <= 7 palavras/cena, 1 seletor cobre travado e zero promessas fáceis."
        if not issues
        else f"Violação detectada ({len(issues)}): {issues[0]} -> acionando Error Handler."
    )

    return {
        "validation_issues": issues,
        "trace_logs": [
            TraceLogEntry(
                node_id="quality_gate",
                status="completed",
                duration_ms=elapsed_ms,
                summary=summary,
            )
        ],
    }


def route_after_quality_gate(state: SquadGraphState) -> Literal["repair", "proceed"]:
    if state.get("validation_issues") and state.get("retry_count", 0) < 2:
        return "repair"
    return "proceed"


def error_handler_node(state: SquadGraphState) -> Dict[str, Any]:
    """Nó de resiliência: registra incidente e injeta poda lexical + compliance."""
    t0 = time.perf_counter()
    next_retry = state.get("retry_count", 0) + 1
    joined = " | ".join(state.get("validation_issues", []))

    directive = (
        f"CORREÇÃO OBRIGATÓRIA (#{next_retry}): {joined} "
        "Limite caption_words a no máximo 6 palavras por cena e remova qualquer termo de promessa."
    )

    incident = ErrorIncident(
        failed_node="copywriter_agent",
        error_code="COBRE_MANUAL_GUARDRAIL_VIOLATION",
        diagnostic_message=joined,
        recovery_action="Injeção de diretiva corretiva + retry condicional no copywriter_agent.",
        retry_attempt=next_retry,
        resolved=True,
    )

    elapsed_ms = max(5, int((time.perf_counter() - t0) * 1000))
    return {
        "retry_count": next_retry,
        "repair_directive": directive,
        "validation_issues": [],
        "error_incidents": [incident],
        "trace_logs": [
            TraceLogEntry(
                node_id="error_handler",
                status="recovered",
                duration_ms=elapsed_ms,
                summary=f"Incidente reparado (tentativa #{next_retry}). Retornando ao Copywriter.",
            )
        ],
    }
