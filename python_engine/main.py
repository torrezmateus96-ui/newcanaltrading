#!/usr/bin/env python3
import argparse
from dotenv import load_dotenv

from cobre_squad.graph import build_cobre_langgraph
from cobre_squad.state import ProductionRequest, SquadGraphState


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Motor Multi-Agentes LangGraph 100% Python — Identidade Fixa Laboratório Cobre (Z-Space Z0-Z4)"
    )
    parser.add_argument("--tema", required=True, help="Tema técnico do reel (~35s)")
    parser.add_argument(
        "--pilar",
        default="microestrutura_execucao",
        choices=[
            "microestrutura_execucao",
            "ia_aplicada_processo",
            "dados_backtests_contraexemplos",
            "ferramentas_recursos",
            "psicologia_processo",
        ],
        help="Pilar editorial oficial do canal",
    )
    parser.add_argument("--marca", default="COBRE.LAB", help="Wordmark exibido no HUD superior")
    parser.add_argument("--ativo", default="ES · 1M", help="Rótulo em pílula cobre do gráfico")
    parser.add_argument(
        "--selo",
        default="SIMULADO",
        choices=["REAL", "SIMULADO", "BACKTEST", "ILUSTRATIVO"],
        help="Selo obrigatório no HUD superior direito",
    )
    parser.add_argument(
        "--alcas",
        default="four_squares_cobre",
        choices=["four_squares_cobre", "two_diagonal_circles"],
        help="Geometria das alças do seletor cobre",
    )
    parser.add_argument(
        "--voz",
        default="Charon",
        choices=["Charon", "Kore", "Fenrir", "Zephyr"],
        help="Voz dry do modelo gemini-3.8-flash-lite-tts",
    )
    parser.add_argument("--cta-palavra", default="FILA", help="Palavra digitada no fechamento diegético")
    parser.add_argument(
        "--cta-recurso",
        default="Ficha Técnica de Fila FIFO & Execução Limite",
        help="Material exibido no Card de Prévia da DM",
    )
    parser.add_argument("--output-dir", default="output", help="Pasta de saída")
    parser.add_argument(
        "--simular-falha",
        default="none",
        choices=["none", "copywriter_agent", "visual_director_agent"],
        help="Testa o circuito condicional Quality Gate -> Error Handler",
    )
    return parser.parse_args()


def main() -> None:
    load_dotenv()
    args = parse_args()

    req = ProductionRequest(
        theme=args.tema,
        brand_name=args.marca,
        asset_label=args.ativo,
        pillar_id=args.pilar,
        credibility_stamp=args.selo,
        handle_style=args.alcas,
        voice_name=args.voz,
        cta_keyword=args.cta_palavra.upper(),
        cta_resource=args.cta_recurso,
        output_dir=args.output_dir,
        simulate_fault_on_node=args.simular_falha,
    )

    initial_state: SquadGraphState = {
        "request": req,
        "run_dir": "",
        "master_plan": None,
        "sub_plans": [],
        "synthesized_agents": [],
        "copy_drafts": [],
        "scenes": [],
        "sfx_cues": [],
        "narration": None,
        "final_video_path": None,
        "production_kit_json_path": None,
        "validation_issues": [],
        "repair_directive": "",
        "retry_count": 0,
        "simulated_fault_triggered": False,
        "error_incidents": [],
        "trace_logs": [],
    }

    print("=" * 76)
    print(f"LABORATÓRIO COBRE · Z-SPACE 60FPS PYTHON ENGINE | Marca: {req.brand_name}")
    print(f"Tema: {req.theme}")
    print("=" * 76)

    graph = build_cobre_langgraph()

    for update in graph.stream(initial_state, stream_mode="updates"):
        for node_name, patch in update.items():
            for entry in patch.get("trace_logs", []):
                print(
                    f"[{entry.status.upper():9s}] {node_name:24s} "
                    f"({entry.duration_ms:4d} ms) -> {entry.summary}"
                )
            if patch.get("production_kit_json_path"):
                print("-" * 76)
                print(f"Kit Z-Space JSON : {patch['production_kit_json_path']}")
            if patch.get("final_video_path"):
                print(f"Master 60fps MP4 : {patch['final_video_path']}")


if __name__ == "__main__":
    main()
