import time
from datetime import datetime
from pathlib import Path
from typing import Any, Dict

from .gemini_service import generate_structured
from .identities import EDITORIAL_PILLARS
from .state import (
    AgentFactoryResponse,
    MasterPlan,
    SquadGraphState,
    SubPlanItem,
    SubPlanListResponse,
    SynthesizedAgentSpec,
    TraceLogEntry,
)


def orchestrator_init_node(state: SquadGraphState) -> Dict[str, Any]:
    """Inicializa diretório da run e carrega Design Tokens 90/8/2 + Zonas 1080x1920."""
    t0 = time.perf_counter()
    req = state["request"]
    if not req.theme.strip():
        raise ValueError("O tema técnico não pode estar vazio.")

    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    run_dir = Path(req.output_dir) / f"cobre_zspace_{stamp}"
    run_dir.mkdir(parents=True, exist_ok=True)

    pillar_label = EDITORIAL_PILLARS.get(req.pillar_id, "01. Microestrutura")
    elapsed_ms = max(5, int((time.perf_counter() - t0) * 1000))

    return {
        "run_dir": str(run_dir),
        "trace_logs": [
            TraceLogEntry(
                node_id="orchestrator_init",
                status="completed",
                duration_ms=elapsed_ms,
                summary=f"Tokens 90/8/2 e Z-Space Z0-Z4 inicializados ({pillar_label} · [{req.credibility_stamp}]).",
            )
        ],
    }


def master_planner_node(state: SquadGraphState) -> Dict[str, Any]:
    """Meta-Agente 01: Define Tese, Objeto-Âncora Z3 persistente e 3 Tópicos da DM."""
    t0 = time.perf_counter()
    req = state["request"]

    plan = generate_structured(
        prompt=(
            f"Tema: {req.theme}\n"
            f"Marca: {req.brand_name} | Ativo: {req.asset_label} | Selo: [{req.credibility_stamp}]\n"
            f"CTA: comentar '{req.cta_keyword}' para receber '{req.cta_resource}'.\n"
            "Elabore o Plano Mestre incluindo anchor_title (Objeto-Âncora Z3 sempre nítido) "
            "e exatamente 3 itens em dm_preview_topics."
        ),
        system_instruction=(
            f"Você é o Arquiteto de Plano Mestre da marca {req.brand_name}, identidade fixa 'Laboratório Cobre' "
            "(90% escuros #090B0D/#1A1D21, 8% off-white #F2F2ED, 2% cobre #C4956A, zero verde/vermelho). "
            "Tom de operador sistemático, condições de validade explícitas e zero promessa financeira."
        ),
        schema_cls=MasterPlan,
    )
    plan.target_duration_sec = 35
    plan.dm_preview_topics = (plan.dm_preview_topics or ["01. Checklist", "02. Regras", "03. Script"])[:3]
    elapsed_ms = int((time.perf_counter() - t0) * 1000)

    return {
        "master_plan": plan,
        "trace_logs": [
            TraceLogEntry(
                node_id="master_planner",
                status="completed",
                duration_ms=elapsed_ms,
                summary=f"Plano Mestre + Objeto-Âncora Z3 ({plan.anchor_title}) concluídos.",
            )
        ],
    }


def subplan_decomposer_node(state: SquadGraphState) -> Dict[str, Any]:
    """Meta-Agente 02: Divide o Plano Mestre em 6 Subplanos de engenharia Z-Space."""
    t0 = time.perf_counter()
    master_plan = state["master_plan"]
    assert master_plan is not None

    resp = generate_structured(
        prompt=(
            f"Plano Mestre:\n{master_plan.model_dump_json(indent=2)}\n"
            "Divida em exatamente 6 subplanos: "
            "01 Copy Karaokê 4-Estados & CTA Diegético, "
            "02 Palco Institucional #F2F2ED/#383D47 & Âncora Z3, "
            "03 Coreografia Z-Space (Z0-Z4, Lens Blur 40px & Regra 1.3s), "
            "04 Foley & UI SFX Seco, "
            "05 Locução Dry & Breath Cuts 0.20s, "
            "06 Masterização NLE 1080x1920 60fps."
        ),
        system_instruction=(
            "Você é o Decompositor de Subplanos LangGraph. "
            "Especifique objetivos, entradas, entregáveis e critérios verificáveis."
        ),
        schema_cls=SubPlanListResponse,
    )

    target_nodes = [
        "copywriter_agent",
        "visual_director_agent",
        "motion_compositor_agent",
        "sfx_specialist_agent",
        "narrator_agent",
        "editor_agent",
    ]

    normalized: list[SubPlanItem] = []
    for idx, node_id in enumerate(target_nodes):
        raw_item = resp.sub_plans[idx] if idx < len(resp.sub_plans) else resp.sub_plans[-1]
        normalized.append(
            SubPlanItem(
                index_label=f"0{idx + 1}",
                title=raw_item.title,
                assigned_node=node_id,
                objective=raw_item.objective,
                inputs_required=raw_item.inputs_required[:3],
                expected_deliverables=raw_item.expected_deliverables[:3],
                validation_rule=raw_item.validation_rule,
            )
        )

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "sub_plans": normalized,
        "trace_logs": [
            TraceLogEntry(
                node_id="subplan_decomposer",
                status="completed",
                duration_ms=elapsed_ms,
                summary=f"Plano Mestre dividido em {len(normalized)} subplanos Z-Space.",
            )
        ],
    }


def agent_factory_node(state: SquadGraphState) -> Dict[str, Any]:
    """Meta-Agente 03: Instancia os prompts e contratos dos 6 especialistas."""
    t0 = time.perf_counter()
    req = state["request"]
    sub_plans_json = [sp.model_dump() for sp in state["sub_plans"]]

    resp = generate_structured(
        prompt=f"Subplanos: {sub_plans_json}\nTema: {req.theme}",
        system_instruction=(
            "Você é a Fábrica de Agentes (Meta-Agente). "
            "Instancie as 6 especificações especialistas para o pipeline Laboratório Cobre."
        ),
        schema_cls=AgentFactoryResponse,
    )

    target_nodes = [
        "copywriter_agent",
        "visual_director_agent",
        "motion_compositor_agent",
        "sfx_specialist_agent",
        "narrator_agent",
        "editor_agent",
    ]

    specialists: list[SynthesizedAgentSpec] = []
    for idx, node_id in enumerate(target_nodes):
        item = resp.agents[idx] if idx < len(resp.agents) else resp.agents[-1]
        specialists.append(
            SynthesizedAgentSpec(
                node_id=node_id,
                name=item.name,
                squad_layer="audiovisual",
                specialty=item.specialty,
                system_directive=item.system_directive,
                input_contract=item.input_contract,
                output_contract=item.output_contract,
                error_fallback_policy=item.error_fallback_policy,
                spoken_role_summary=item.spoken_role_summary,
            )
        )

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "synthesized_agents": specialists,
        "trace_logs": [
            TraceLogEntry(
                node_id="agent_factory",
                status="completed",
                duration_ms=elapsed_ms,
                summary=f"{len(specialists)} agentes especialistas instanciados.",
            )
        ],
    }
