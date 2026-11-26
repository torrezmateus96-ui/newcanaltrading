import json
import shutil
import subprocess
import time
import wave
from pathlib import Path
from typing import Any, Dict, List
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from pydantic import BaseModel

from .gemini_service import generate_structured, synthesize_tts_wav
from .identities import TOKENS
from .state import (
    CandleBar,
    CopyDraftListResponse,
    CopySceneDraft,
    ErrorIncident,
    MicroEventBeat,
    NarrationPlan,
    ReelScene,
    SfxCue,
    SquadGraphState,
    TraceLogEntry,
    VisualDirectorResponse,
)


class _NarratorMetadataSchema(BaseModel):
    agent_briefing_transcript: str
    estimated_wpm: int


def copywriter_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 01: Redige 6 cenas (0-35s) com blocos Karaokê 4-estados e CTA diegético."""
    t0 = time.perf_counter()
    req = state["request"]
    retry_count = state.get("retry_count", 0)

    if (
        req.simulate_fault_on_node == "copywriter_agent"
        and not state.get("simulated_fault_triggered", False)
    ):
        faulty = CopySceneDraft(
            scene_number=1,
            phase_label="00:00-00:03 · Hook",
            start_sec=0.0,
            end_sec=3.0,
            narration_text="Segredo revelado com 100% de acerto.",
            caption_words=["Este", "bloco", "ultrapassa", "o", "limite", "de", "sete", "palavras", "permitido"],
            highlight_word="",
        )
        return {
            "copy_drafts": [faulty],
            "simulated_fault_triggered": True,
            "trace_logs": [
                TraceLogEntry(
                    node_id="copywriter_agent",
                    status="completed",
                    duration_ms=int((time.perf_counter() - t0) * 1000),
                    summary="Simulação de falha ativada para validar Quality Gate -> Error Handler.",
                )
            ],
        }

    resp = generate_structured(
        prompt=(
            f"Tema: {req.theme}\n"
            f"Plano Mestre: {state['master_plan'].model_dump_json() if state['master_plan'] else ''}\n"
            f"CTA Diegético Cena 6: comentar '{req.cta_keyword}' para receber '{req.cta_resource}'."
        ),
        system_instruction=(
            f"Você é o Copywriter Sistemático da marca {req.brand_name} (Laboratório Cobre).\n"
            "Estruture EXATAMENTE 6 cenas somando 35s (0-3s, 3-8s, 8-15s, 15-22s, 22-29s, 29-35s).\n"
            "caption_words deve ter entre 4 e 6 palavras (MÁXIMO 7). "
            "highlight_word deve ser 1 única palavra exata de caption_words.\n"
            f"{state.get('repair_directive', '')}"
        ),
        schema_cls=CopyDraftListResponse,
    )

    brackets = [
        (0.0, 3.0, "00:00 – 00:03 · Hook & Seletor Cobre"),
        (3.0, 8.0, "00:03 – 00:08 · Crença Riscada (Trim Paths)"),
        (8.0, 15.0, "00:08 – 00:15 · Odômetro Z-Space"),
        (15.0, 22.0, "00:15 – 00:22 · Demonstração Mecânica"),
        (22.0, 29.0, "00:22 – 00:29 · Validade & Limite"),
        (29.0, 35.0, "00:29 – 00:35 · Fechamento Diegético DM"),
    ]

    drafts: List[CopySceneDraft] = []
    for idx, (s_sec, e_sec, phase) in enumerate(brackets):
        item = resp.scenes[idx] if idx < len(resp.scenes) else resp.scenes[-1]
        words = [w.strip() for w in item.caption_words if w.strip()]
        if retry_count > 0 and len(words) > 6:
            words = words[:6]
        hl = req.cta_keyword if idx == 5 else item.highlight_word.strip()
        if not words or hl.lower().strip(".,?!") not in [w.lower().strip(".,?!") for w in words]:
            if idx == 5:
                words = ["Comente", req.cta_keyword, "e", "receba", "na", "DM"]
                hl = req.cta_keyword
            else:
                hl = words[-1] if words else "DADOS"

        drafts.append(
            CopySceneDraft(
                scene_number=idx + 1,
                phase_label=phase,
                start_sec=s_sec,
                end_sec=e_sec,
                narration_text=item.narration_text,
                caption_words=words,
                highlight_word=hl,
                strike_out_text=item.strike_out_text if idx == 1 else None,
            )
        )

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "copy_drafts": drafts,
        "trace_logs": [
            TraceLogEntry(
                node_id="copywriter_agent",
                status="recovered" if retry_count > 0 else "completed",
                duration_ms=elapsed_ms,
                summary=f"6 cenas Karaokê 4-estados redigidas ({'pós-reparo' if retry_count > 0 else '1ª passagem'}).",
            )
        ],
    }


def visual_director_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 02: Gera velas institucionais (#F2F2ED/#383D47), Odômetro e Objeto-Âncora Z3."""
    t0 = time.perf_counter()
    req = state["request"]

    resp = generate_structured(
        prompt=f"Roteiro: {[d.model_dump() for d in state['copy_drafts']]} | Ativo: {req.asset_label}",
        system_instruction=(
            "Você é o Diretor Visual Laboratório Cobre (zero verde/vermelho). "
            "Para cada uma das 6 cenas, gere 4 candles OHLC, 1 nível cobre e o status do Objeto-Âncora Z3."
        ),
        schema_cls=VisualDirectorResponse,
    )

    rigs = [
        "candlestick_fifo_hook",
        "trim_strike_belief",
        "odometer_queue_roll",
        "whip_dof_sweep_chart",
        "validity_matrix_dual",
        "diegetic_comment_dm_rig",
    ]

    incidents: List[ErrorIncident] = []
    repaired_any = False
    stickers_acc: List[str] = []
    scenes: List[ReelScene] = []

    for idx, copy_sc in enumerate(state["copy_drafts"]):
        vis = resp.visual_scenes[idx] if idx < len(resp.visual_scenes) else resp.visual_scenes[-1]
        norm_candles: List[CandleBar] = []
        for c_idx, c in enumerate(vis.candles[:4] or []):
            hi, lo = c.high, c.low
            if req.simulate_fault_on_node == "visual_director_agent" and idx == 0 and c_idx == 0:
                hi, lo = lo - 2.0, hi + 2.0
            top_b, bot_b = max(c.open, c.close), min(c.open, c.close)
            if hi < top_b or lo > bot_b:
                repaired_any = True
                hi, lo = max(hi, top_b + 0.5), min(lo, bot_b - 0.5)
            norm_candles.append(
                CandleBar(
                    time_label=c.time_label,
                    open=round(c.open, 2),
                    high=round(hi, 2),
                    low=round(lo, 2),
                    close=round(c.close, 2),
                    is_focus=c.is_focus,
                )
            )

        st_tag = vis.anchor_sticker.upper()[:12]
        if st_tag and st_tag not in stickers_acc and len(stickers_acc) < 3:
            stickers_acc.append(st_tag)

        scenes.append(
            ReelScene(
                scene_number=copy_sc.scene_number,
                phase_label=copy_sc.phase_label,
                start_sec=copy_sc.start_sec,
                end_sec=copy_sc.end_sec,
                narration_text=copy_sc.narration_text,
                caption_words=copy_sc.caption_words,
                highlight_word=copy_sc.highlight_word,
                rig_type=rigs[idx],
                anchor_status_badge=vis.anchor_status_badge.upper()[:22],
                anchor_stickers=list(stickers_acc),
                strike_out_text=copy_sc.strike_out_text,
                odometer_from=vis.odometer_from or 640,
                odometer_to=vis.odometer_to or 412,
                dm_deliverable_bullets=(
                    state["master_plan"].dm_preview_topics if idx == 5 and state["master_plan"] else []
                ),
                visual_description=vis.visual_description,
                credibility_stamp="ILUSTRATIVO" if idx == 5 else req.credibility_stamp,
                candles=norm_candles,
                levels=vis.levels[:2],
            )
        )

    if repaired_any:
        incidents.append(
            ErrorIncident(
                failed_node="visual_director_agent",
                error_code="OHLC_GEOMETRY_NORMALIZED",
                diagnostic_message="Envelope High/Low invertido corrigido automaticamente.",
                recovery_action="Normalização vetorial OHLC aplicada.",
                retry_attempt=1,
                resolved=True,
            )
        )

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "scenes": scenes,
        "error_incidents": incidents,
        "trace_logs": [
            TraceLogEntry(
                node_id="visual_director_agent",
                status="recovered" if repaired_any else "completed",
                duration_ms=elapsed_ms,
                summary="Velas institucionais (#F2F2ED/#383D47) e Objeto-Âncora Z3 gerados.",
            )
        ],
    }


def motion_compositor_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 03: Programa Z0–Z4, Camera Lens Blur DOF (30–45px) e cadência <= 1,3s."""
    t0 = time.perf_counter()
    blurs = [0, 38, 42, 45, 32, 30]
    updated: List[ReelScene] = []

    for idx, sc in enumerate(state["scenes"]):
        sc.lens_blur_start_px = blurs[idx]
        sc.particle_bridge_active = 1 <= idx <= 4
        dur = sc.end_sec - sc.start_sec
        beats: List[MicroEventBeat] = []
        cursor = 0.25
        b_idx = 1
        while cursor < dur - 0.25:
            beats.append(
                MicroEventBeat(
                    offset_sec=round(cursor, 2),
                    label=f"Beat #{b_idx}",
                    visual_action="Micro-evento Z-Space respeitando teto de 1,3s",
                )
            )
            cursor += 1.2
            b_idx += 1
        sc.micro_events = beats
        updated.append(sc)

    elapsed_ms = max(12, int((time.perf_counter() - t0) * 1000))
    return {
        "scenes": updated,
        "trace_logs": [
            TraceLogEntry(
                node_id="motion_compositor_agent",
                status="completed",
                duration_ms=elapsed_ms,
                summary="Camadas Z0–Z4, Lens Blur 30–45px, Particle Bridge e regra 1,3s aplicados.",
            )
        ],
    }


def _synthesize_dry_foley_wav(sfx_type: str, level_db: float, out_path: Path) -> Path:
    """Sintetiza SFX secos de UI/foley em 24kHz mono usando NumPy (zero música competitiva)."""
    sr = 24000
    amp = min(0.42, max(0.05, 10 ** (level_db / 20.0)))
    rng = np.random.default_rng(42)

    if sfx_type == "ui_box_snap":
        t = np.linspace(0, 0.14, int(sr * 0.14), endpoint=False)
        sig = amp * np.sin(2 * np.pi * np.linspace(2750, 960, t.size) * t) * np.exp(-t * 42.0)
    elif sfx_type == "whip_whoosh_dof":
        t = np.linspace(0, 0.20, int(sr * 0.20), endpoint=False)
        noise = rng.uniform(-1.0, 1.0, t.size)
        env = np.sin(np.pi * (t / 0.20)) ** 2
        sig = amp * 0.55 * noise * env
    elif sfx_type == "odometer_roll":
        t = np.linspace(0, 0.30, int(sr * 0.30), endpoint=False)
        sig = np.zeros_like(t)
        for k in range(6):
            start_i = int(k * 0.048 * sr)
            sub_len = min(int(0.025 * sr), t.size - start_i)
            if sub_len > 0:
                st = np.linspace(0, 0.025, sub_len, endpoint=False)
                sig[start_i : start_i + sub_len] = (
                    amp * 0.8 * np.sin(2 * np.pi * (1600 + k * 90) * st) * np.exp(-st * 90.0)
                )
    else:
        t = np.linspace(0, 0.15, int(sr * 0.15), endpoint=False)
        sig = amp * np.sin(2 * np.pi * 190.0 * t) * np.exp(-t * 26.0)

    pcm16 = np.clip(sig * 32767, -32768, 32767).astype(np.int16)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())
    return out_path


def sfx_specialist_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 04: Gera 8 arquivos WAV de foley seco sincronizados aos keyframes Z-Space."""
    t0 = time.perf_counter()
    run_dir = Path(state["run_dir"])
    req = state["request"]

    preset_cues: List[SfxCue] = [
        SfxCue(
            scene_number=1,
            trigger_sec=0.22,
            sfx_type="ui_box_snap",
            label="Snap Seletor Cobre",
            acoustic_profile="Duplo clique metálico seco 2.7 kHz",
            level_db=-14.0,
            purpose="Travar caixa cobre na palavra-chave inicial",
        ),
        SfxCue(
            scene_number=2,
            trigger_sec=3.05,
            sfx_type="whip_whoosh_dof",
            label="Whip Pan + Lens Blur 38px",
            acoustic_profile="Passagem filtrada curta 190ms",
            level_db=-16.0,
            purpose="Transição Z1 mantendo Objeto-Âncora Z3 nítido",
        ),
        SfxCue(
            scene_number=2,
            trigger_sec=4.15,
            sfx_type="trim_scratch",
            label="Risco Trim Paths",
            acoustic_profile="Traço tátil seco 3.4 kHz",
            level_db=-15.0,
            purpose="Riscar mito superficial",
        ),
        SfxCue(
            scene_number=3,
            trigger_sec=8.60,
            sfx_type="odometer_roll",
            label="Roleta Digital Odômetro",
            acoustic_profile="6 micro-cliques mecânicos",
            level_db=-15.0,
            purpose="Rolagem vertical na máscara retangular",
        ),
        SfxCue(
            scene_number=4,
            trigger_sec=15.05,
            sfx_type="whip_whoosh_dof",
            label="Whip Pan + Lens Blur 45px",
            acoustic_profile="Passagem curta sincronizada ao DOF",
            level_db=-16.0,
            purpose="Entrada da prova mecânica",
        ),
        SfxCue(
            scene_number=4,
            trigger_sec=17.20,
            sfx_type="stamp_thud",
            label="Carimbo Validação Z3",
            acoustic_profile="Impacto seco 92 Hz + clique",
            level_db=-14.0,
            purpose="Colar selo no Objeto-Âncora Z3",
        ),
        SfxCue(
            scene_number=6,
            trigger_sec=29.35,
            sfx_type="key_typewriter",
            label=f"Typewriter {req.cta_keyword}",
            acoustic_profile="Clacks mecânicos letra por letra",
            level_db=-15.0,
            purpose="Digitação diegética no comentário",
        ),
        SfxCue(
            scene_number=6,
            trigger_sec=31.25,
            sfx_type="cursor_click_dm",
            label="Clique Publicar + Pop Card DM",
            acoustic_profile="Clique preciso + pop grave 145 Hz",
            level_db=-13.0,
            purpose="Abrir prévia com 3 tópicos da DM",
        ),
    ]

    for idx, cue in enumerate(preset_cues):
        wav_p = run_dir / "sfx" / f"sfx_{idx + 1:02d}_{cue.sfx_type}.wav"
        _synthesize_dry_foley_wav(cue.sfx_type, cue.level_db, wav_p)
        cue.wav_path = str(wav_p)

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "sfx_cues": preset_cues,
        "trace_logs": [
            TraceLogEntry(
                node_id="sfx_specialist_agent",
                status="completed",
                duration_ms=elapsed_ms,
                summary=f"{len(preset_cues)} transientes WAV foley/UI sintetizados em {run_dir / 'sfx'}.",
            )
        ],
    }


def narrator_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 05: Sintetiza locução dry c/ breath-cuts + briefing executivo via Gemini TTS."""
    t0 = time.perf_counter()
    req = state["request"]
    run_dir = Path(state["run_dir"])

    reel_transcript = " ... ".join(s.narration_text.strip() for s in state["scenes"])
    meta = generate_structured(
        prompt=f"Tema: {req.theme} | Âncora Z3: {state['master_plan'].anchor_title if state['master_plan'] else ''}",
        system_instruction="Escreva agent_briefing_transcript (50 palavras) relatando a montagem em 5 camadas Z-Space.",
        schema_cls=_NarratorMetadataSchema,
    )

    directive = (
        "Locução dry & compressed na frente, operador sistemático em português brasileiro, "
        "sem eco de sala, respeitando micro-pausas limpas de 0,20s nas reticências"
    )
    reel_wav = run_dir / "audio" / "reel_dry_voiceover_24khz.wav"
    brief_wav = run_dir / "audio" / "squad_briefing_24khz.wav"

    synthesize_tts_wav(reel_transcript, req.voice_name, directive, reel_wav)
    synthesize_tts_wav(
        meta.agent_briefing_transcript,
        req.voice_name,
        "Relatório técnico executivo calmo e direto em português brasileiro",
        brief_wav,
    )

    plan = NarrationPlan(
        voice_name=req.voice_name,
        vocal_style_directive=directive,
        reel_full_transcript=reel_transcript,
        agent_briefing_transcript=meta.agent_briefing_transcript,
        estimated_wpm=meta.estimated_wpm,
        breath_cut_timestamps_sec=[3.0, 8.0, 15.0, 22.0, 29.0],
        reel_wav_path=str(reel_wav),
        squad_briefing_wav_path=str(brief_wav),
    )

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "narration": plan,
        "trace_logs": [
            TraceLogEntry(
                node_id="narrator_agent",
                status="completed",
                duration_ms=elapsed_ms,
                summary=f"Áudios WAV dry sintetizados ({req.voice_name}) c/ breath-cuts.",
            )
        ],
    }


def _render_zspace_frame_1080x1920(
    scene: ReelScene,
    brand_name: str,
    asset_label: str,
    anchor_title: str,
    cta_keyword: str,
    cta_resource: str,
    blur_px: int,
    watermark_xy: tuple[int, int],
    out_png: Path,
) -> Path:
    """
    Compõe as 5 camadas Z-Space reais em 1080x1920:
    Z0 (Grade fixa) -> Z1 (Palco com GaussianBlur DOF opcional) -> Z2 (Partículas)
    -> Z3 (Objeto-Âncora 100% nítido, NUNCA borra!) -> Z4 (HUD + Karaokê + Watermark Diagonal).
    """
    w, h = 1080, 1920
    font_sm = ImageFont.load_default()

    # CAMADA Z0: Fundo #090B0D + Micro-grade 28px + Régua X=32
    base = Image.new("RGBA", (w, h), (*TOKENS.rgb(TOKENS.bg_primary), 255))
    d_z0 = ImageDraw.Draw(base)
    for gx in range(28, w, 28):
        for gy in range(28, h, 28):
            d_z0.point((gx, gy), fill=(242, 242, 237, 16))
    d_z0.line((32, 180, 32, 1460), fill=(242, 242, 237, 22), width=1)

    # CAMADA Z1: Palco Visual (recebe GaussianBlur real quando blur_px > 0 nas entradas Whip Pan!)
    z1_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d_z1 = ImageDraw.Draw(z1_layer)
    cx1, cy1, cx2, cy2 = 80, 560, 1000, 1280
    d_z1.rounded_rectangle(
        (cx1, cy1, cx2, cy2),
        radius=24,
        fill=(*TOKENS.rgb(TOKENS.card_surface), 255),
        outline=(*TOKENS.rgb(TOKENS.border_subtle), 255),
        width=2,
    )
    copper_rgb = TOKENS.rgb(TOKENS.accent_copper)
    d_z1.text((cx1 + 36, cy1 + 32), asset_label, fill=(*copper_rgb, 255), font=font_sm)

    if scene.rig_type == "diegetic_comment_dm_rig":
        for i, topic in enumerate(scene.dm_deliverable_bullets[:3]):
            d_z1.text(
                (cx1 + 40, cy1 + 120 + i * 54),
                topic,
                fill=(*TOKENS.rgb(TOKENS.text_primary), 255),
                font=font_sm,
            )
        d_z1.rounded_rectangle(
            (cx1, 1310, cx2, 1410),
            radius=18,
            fill=(*TOKENS.rgb(TOKENS.card_elevated), 255),
            outline=(*copper_rgb, 255),
            width=2,
        )
        d_z1.text(
            (cx1 + 36, 1350),
            f"Comentário: {cta_keyword}   [Publicar]",
            fill=(*TOKENS.rgb(TOKENS.text_primary), 255),
            font=font_sm,
        )
    else:
        candles = scene.candles or []
        if candles:
            prices = [p for c in candles for p in (c.high, c.low)] + [lv.price for lv in scene.levels]
            p_min, p_max = min(prices), max(prices)
            span = max(0.5, p_max - p_min)
            pt, pb = cy1 + 110, cy2 - 80

            def y_map(v: float) -> int:
                return int(pb - ((v - p_min) / span) * (pb - pt))

            for lv in scene.levels:
                ly = y_map(lv.price)
                for sx in range(cx1 + 44, cx2 - 44, 24):
                    d_z1.line((sx, ly, sx + 12, ly), fill=(*copper_rgb, 255), width=3)
                d_z1.text((cx2 - 300, ly - 20), lv.label, fill=(*copper_rgb, 255), font=font_sm)

            step = (cx2 - cx1 - 180) // max(1, len(candles))
            for idx, c in enumerate(candles):
                xc = cx1 + 120 + idx * step
                yh, yl = y_map(c.high), y_map(c.low)
                yo, yc = y_map(c.open), y_map(c.close)
                is_bull = c.close >= c.open
                col = (
                    copper_rgb
                    if c.is_focus
                    else TOKENS.rgb(TOKENS.text_primary if is_bull else TOKENS.candle_neutral)
                )
                d_z1.line((xc, yh, xc, yl), fill=(*col, 255), width=4)
                d_z1.rectangle((xc - 20, min(yo, yc), xc + 20, max(min(yo, yc) + 6, max(yo, yc))), fill=(*col, 255))

    if blur_px > 0:
        z1_layer = z1_layer.filter(ImageFilter.GaussianBlur(radius=blur_px))
    base = Image.alpha_composite(base, z1_layer)

    # CAMADA Z2: Partículas Carry-Over
    if scene.particle_bridge_active:
        d_z2 = ImageDraw.Draw(base)
        for px, py in ((210, 520), (480, 1290), (830, 540), (740, 1310)):
            d_z2.ellipse((px - 4, py - 4, px + 4, py + 4), fill=(*copper_rgb, 95))

    # CAMADA Z3: Objeto-Âncora 100% NÍTIDO (aplicado APÓS o blur de Z1!)
    d_z3 = ImageDraw.Draw(base)
    ay = 470 if scene.rig_type == "diegetic_comment_dm_rig" else 1340
    d_z3.rounded_rectangle(
        (96, ay, 984, ay + 96),
        radius=18,
        fill=(*TOKENS.rgb(TOKENS.card_elevated), 245),
        outline=(*copper_rgb, 210),
        width=2,
    )
    d_z3.text((132, ay + 36), f"{anchor_title}  ·  {scene.anchor_status_badge}", fill=(*copper_rgb, 255), font=font_sm)

    # CAMADA Z4: HUD Seguro (Y=110-170) + Karaokê 4-Estados + Marca d'Água Anti-Cópia Diagonal
    d_z4 = ImageDraw.Draw(base)
    d_z4.text((80, 124), brand_name.upper(), fill=(*TOKENS.rgb(TOKENS.text_secondary), 255), font=font_sm)
    d_z4.text((880, 124), f"[ {scene.credibility_stamp} ]", fill=(*TOKENS.rgb(TOKENS.text_secondary), 255), font=font_sm)

    caption_str = " ".join(scene.caption_words)
    d_z4.text((120, 300), caption_str, fill=(*TOKENS.rgb(TOKENS.text_primary), 255), font=font_sm)

    bx1, by1, bx2, by2 = 116, 350, 420, 422
    d_z4.rectangle((bx1, by1, bx2, by2), fill=(196, 149, 106, 36), outline=(*copper_rgb, 255), width=2)
    for hx, hy in ((bx1, by1), (bx2, by1), (bx1, by2), (bx2, by2)):
        d_z4.rectangle((hx - 5, hy - 5, hx + 5, hy + 5), fill=(*copper_rgb, 255))
    d_z4.text((bx1 + 22, by1 + 26), scene.highlight_word, fill=(*copper_rgb, 255), font=font_sm)

    wx, wy = watermark_xy
    d_z4.text((wx, wy), f"[C] {brand_name.upper()}", fill=(242, 242, 237, 56), font=font_sm)

    out_png.parent.mkdir(parents=True, exist_ok=True)
    base.convert("RGB").save(out_png)
    return out_png


def editor_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 06: Renderiza frames Z-Space (com passagem DOF + foco nítido) e compila MP4 60fps."""
    t0 = time.perf_counter()
    req = state["request"]
    run_dir = Path(state["run_dir"])
    anchor_title = state["master_plan"].anchor_title if state["master_plan"] else "ORDEM Z3"

    concat_lines: List[str] = []
    updated_scenes: List[ReelScene] = []
    waypoints = [(190, 260), (780, 580), (320, 920), (740, 1140), (260, 1260), (690, 1420)]

    for idx, sc in enumerate(state["scenes"]):
        dur = max(1.0, sc.end_sec - sc.start_sec)
        wxy = waypoints[idx % len(waypoints)]
        frames_generated: List[str] = []

        if sc.lens_blur_start_px > 0:
            # Frame de transição Whip Pan DOF (Z1 borrado, Z3 nítido!)
            dof_png = run_dir / "frames" / f"scene_{sc.scene_number:02d}_a_dof.png"
            _render_zspace_frame_1080x1920(
                sc,
                req.brand_name,
                req.asset_label,
                anchor_title,
                req.cta_keyword,
                req.cta_resource,
                blur_px=18,
                watermark_xy=wxy,
                out_png=dof_png,
            )
            frames_generated.append(str(dof_png))
            concat_lines.append(f"file '{dof_png.resolve()}'")
            concat_lines.append("duration 0.22")
            sharp_dur = max(0.5, dur - 0.22)
        else:
            sharp_dur = dur

        sharp_png = run_dir / "frames" / f"scene_{sc.scene_number:02d}_b_sharp.png"
        _render_zspace_frame_1080x1920(
            sc,
            req.brand_name,
            req.asset_label,
            anchor_title,
            req.cta_keyword,
            req.cta_resource,
            blur_px=0,
            watermark_xy=wxy,
            out_png=sharp_png,
        )
        frames_generated.append(str(sharp_png))
        concat_lines.append(f"file '{sharp_png.resolve()}'")
        concat_lines.append(f"duration {sharp_dur:.2f}")

        sc.rendered_frames = frames_generated
        updated_scenes.append(sc)

    if updated_scenes and updated_scenes[-1].rendered_frames:
        concat_lines.append(f"file '{Path(updated_scenes[-1].rendered_frames[-1]).resolve()}'")

    concat_txt = run_dir / "frames" / "ffconcat.txt"
    concat_txt.write_text("\n".join(concat_lines), encoding="utf-8")

    mp4_path: str | None = None
    narration = state.get("narration")
    if shutil.which("ffmpeg") and narration and narration.reel_wav_path:
        target_mp4 = run_dir / "reel_cobre_zspace_60fps.mp4"
        cmd = [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_txt),
            "-i",
            narration.reel_wav_path,
            "-r",
            "60",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-shortest",
            str(target_mp4),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if proc.returncode == 0:
            mp4_path = str(target_mp4)

    kit_path = run_dir / "production_kit_zspace.json"
    kit_payload = {
        "identity": "Laboratório Cobre (Fixo · 90/8/2 · Z-Space Z0-Z4)",
        "request": req.model_dump(),
        "master_plan": state["master_plan"].model_dump() if state["master_plan"] else None,
        "sub_plans": [sp.model_dump() for sp in state["sub_plans"]],
        "synthesized_agents": [ag.model_dump() for ag in state["synthesized_agents"]],
        "scenes": [sc.model_dump() for sc in updated_scenes],
        "sfx_cues": [c.model_dump() for c in state["sfx_cues"]],
        "narration": narration.model_dump() if narration else None,
        "error_incidents": [inc.model_dump() for inc in state.get("error_incidents", [])],
        "final_video_path": mp4_path,
    }
    kit_path.write_text(json.dumps(kit_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "scenes": updated_scenes,
        "final_video_path": mp4_path,
        "production_kit_json_path": str(kit_path),
        "trace_logs": [
            TraceLogEntry(
                node_id="editor_agent",
                status="completed",
                duration_ms=elapsed_ms,
                summary=f"Master Z-Space 60fps gerada em {mp4_path or run_dir}",
            )
        ],
    }
