from langgraph.graph import END, START, StateGraph

from .audiovisual_squad import (
    copywriter_agent_node,
    editor_agent_node,
    motion_compositor_agent_node,
    narrator_agent_node,
    sfx_specialist_agent_node,
    visual_director_agent_node,
)
from .error_handler import (
    error_handler_node,
    quality_gate_node,
    route_after_quality_gate,
)
from .meta_agents import (
    agent_factory_node,
    master_planner_node,
    orchestrator_init_node,
    subplan_decomposer_node,
)
from .state import SquadGraphState


def build_cobre_langgraph():
    """Compila o StateGraph oficial de 12 nós (Laboratório Cobre + Z-Space Z0-Z4)."""
    builder = StateGraph(SquadGraphState)

    # Camada 1: Orquestrador & Meta-Agentes
    builder.add_node("orchestrator_init", orchestrator_init_node)
    builder.add_node("master_planner", master_planner_node)
    builder.add_node("subplan_decomposer", subplan_decomposer_node)
    builder.add_node("agent_factory", agent_factory_node)

    # Camada 2: Squad Audiovisual, Motion Z-Space & Resiliência
    builder.add_node("copywriter_agent", copywriter_agent_node)
    builder.add_node("quality_gate", quality_gate_node)
    builder.add_node("error_handler", error_handler_node)
    builder.add_node("visual_director_agent", visual_director_agent_node)
    builder.add_node("motion_compositor_agent", motion_compositor_agent_node)
    builder.add_node("sfx_specialist_agent", sfx_specialist_agent_node)
    builder.add_node("narrator_agent", narrator_agent_node)
    builder.add_node("editor_agent", editor_agent_node)

    builder.add_edge(START, "orchestrator_init")
    builder.add_edge("orchestrator_init", "master_planner")
    builder.add_edge("master_planner", "subplan_decomposer")
    builder.add_edge("subplan_decomposer", "agent_factory")
    builder.add_edge("agent_factory", "copywriter_agent")
    builder.add_edge("copywriter_agent", "quality_gate")

    builder.add_conditional_edges(
        "quality_gate",
        route_after_quality_gate,
        {
            "repair": "error_handler",
            "proceed": "visual_director_agent",
        },
    )
    builder.add_edge("error_handler", "copywriter_agent")

    builder.add_edge("visual_director_agent", "motion_compositor_agent")
    builder.add_edge("motion_compositor_agent", "sfx_specialist_agent")
    builder.add_edge("sfx_specialist_agent", "narrator_agent")
    builder.add_edge("narrator_agent", "editor_agent")
    builder.add_edge("editor_agent", END)

    return builder.compile()
