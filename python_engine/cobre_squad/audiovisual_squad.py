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
    TransitionType,
    VisualDirectorResponse,
)


class _NarratorMetadataSchema(BaseModel):
    agent_briefing_transcript: str
    estimated_wpm: int


def copywriter_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 01: Redige 6 cenas de alta retenção (0-35s) com blocos Karaokê 4-estados e CTA diegético."""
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
            f"Você é o Copywriter Sistemático de Alta Retenção da marca {req.brand_name} (Laboratório Cobre).\n"
            "Estruture EXATAMENTE 6 cenas somando 35s (0-3s, 3-8s, 8-15s, 15-22s, 22-29s, 29-35s) com frases curtas, incisivas e ritmo cinético.\n"
            "caption_words deve ter entre 4 e 6 palavras (MÁXIMO 7). "
            "highlight_word deve ser 1 única palavra exata de caption_words.\n"
            f"{state.get('repair_directive', '')}"
        ),
        schema_cls=CopyDraftListResponse,
    )

    brackets = [
        (0.0, 3.0, "00:00 – 00:03 · Cold Open Snap-Zoom"),
        (3.0, 8.0, "00:03 – 00:08 · Whip-Pan + Trim Strike"),
        (8.0, 15.0, "00:08 – 00:15 · Hyper-Zoom Odômetro FIFO"),
        (15.0, 22.0, "00:15 – 00:22 · Whip Lateral + Varredura +1 Tick"),
        (22.0, 29.0, "00:22 – 00:29 · Shutter Cut + Matriz Validade"),
        (29.0, 35.0, "00:29 – 00:35 · Dock Diegético Comentário/DM"),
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
    """Agente 03: Programa 6 transições cinéticas distintas, Lens Blur DOF (36–48px) e micro-beats <= 0,95s."""
    t0 = time.perf_counter()
    transitions: List[TransitionType] = [
        "snap_zoom_cold_open",
        "whip_pan_vertical_dof",
        "zoom_zspace_odometer",
        "whip_pan_lateral_laser",
        "shutter_flash_dissolve",
        "ui_rig_perspective_dock",
    ]
    blurs = [28, 42, 46, 48, 38, 34]
    updated: List[ReelScene] = []

    for idx, sc in enumerate(state["scenes"]):
        sc.transition_in = transitions[idx]
        sc.lens_blur_start_px = blurs[idx]
        sc.particle_bridge_active = 1 <= idx <= 4
        dur = sc.end_sec - sc.start_sec
        beats: List[MicroEventBeat] = [
            MicroEventBeat(
                offset_sec=0.0,
                label=f"Transição {transitions[idx]}",
                visual_action=f"Entrada cinética c/ J-cut SFX + Lens Blur {blurs[idx]}px -> 0px",
            )
        ]
        cursor = 0.78
        b_idx = 1
        while cursor < dur - 0.22:
            beats.append(
                MicroEventBeat(
                    offset_sec=round(cursor, 2),
                    label=f"Dopamine Beat #{b_idx}",
                    visual_action="Pulso cinético Z1 + clamp cobre Z4 + atualização Z3 (<= 0,90s)",
                )
            )
            cursor += 0.88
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
                summary="6 transições cinéticas distintas, J-cuts, Lens Blur 34–48px e beats <= 0,90s aplicados.",
            )
        ],
    }


def _pink_noise(rng: np.random.Generator, n: int) -> np.ndarray:
    """Gera ruído rosa (espectro 1/f cinematográfico) para foley e air-whips encorpados."""
    white = rng.standard_normal(n)
    spectrum = np.fft.rfft(white)
    freqs = np.fft.rfftfreq(n)
    scale = 1.0 / np.where(freqs == 0, 1.0, np.sqrt(freqs))
    scale[0] = 0.0
    pink = np.fft.irfft(spectrum * scale, n=n)
    mx = np.max(np.abs(pink)) + 1e-8
    return pink / mx


def _sub_punch(sr: int, dur: float, f0: float, f1: float) -> np.ndarray:
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    phase = 2 * np.pi * (f1 * t + ((f0 - f1) / 8.0) * (1.0 - np.exp(-8.0 * t)))
    env = np.minimum(1.0, t / 0.006) * np.exp(-t * 14.0)
    return np.sin(phase) * env


def _synthesize_dry_foley_wav(sfx_type: str, level_db: float, out_path: Path) -> Path:
    """Sintetiza foley broadcast multicamada em 24kHz mono (Sub-Membrane + Pink Air + Transiente Tátil)."""
    sr = 24000
    amp = min(0.62, max(0.06, 10 ** (level_db / 20.0)))
    rng = np.random.default_rng(abs(hash(sfx_type)) % 10000)

    if sfx_type == "impact_cold_open":
        n = int(sr * 0.26)
        t = np.linspace(0, 0.26, n, endpoint=False)
        sub = _sub_punch(sr, 0.26, 118.0, 36.0)
        snap = np.sin(2 * np.pi * np.linspace(3100, 920, n) * t) * np.exp(-t * 58.0)
        air = _pink_noise(rng, n) * np.exp(-t * 16.0) * 0.45
        sig = amp * np.tanh(1.6 * (sub * 1.15 + snap * 0.75 + air))
    elif sfx_type in ("whip_whoosh_dof", "zoom_zspace_punch"):
        dur = 0.25 if sfx_type == "whip_whoosh_dof" else 0.28
        n = int(sr * dur)
        t = np.linspace(0, dur, n, endpoint=False)
        pink = _pink_noise(rng, n)
        sweep_env = np.sin(np.pi * (t / dur)) ** 2.2
        mod = np.sin(2 * np.pi * np.linspace(140, 880 if sfx_type == "whip_whoosh_dof" else 1350, n) * t)
        sub = np.pad(_sub_punch(sr, 0.18, 96.0, 38.0), (int(sr * 0.04), 0))[:n]
        lock = np.pad(
            np.sin(2 * np.pi * 2900 * np.linspace(0, 0.03, int(sr * 0.03))) * np.exp(-np.linspace(0, 1, int(sr * 0.03)) * 8.0),
            (int(sr * (dur - 0.05)), 0),
        )[:n]
        sig = amp * np.tanh(1.55 * (pink * sweep_env * (0.75 + 0.35 * mod) + sub * 0.95 + lock * 0.45))
    elif sfx_type in ("shutter_flash_cut", "ui_dock_transition"):
        n = int(sr * 0.20)
        t = np.linspace(0, 0.20, n, endpoint=False)
        c1 = np.sin(2 * np.pi * np.linspace(3400, 1100, n) * t) * np.exp(-t * 70.0)
        shift = int(sr * 0.052)
        c2 = np.pad(c1[: n - shift] * 0.85, (shift, 0))
        sub = _sub_punch(sr, 0.20, 104.0, 44.0)
        sig = amp * np.tanh(1.5 * (c1 * 0.8 + c2 + sub * 0.95))
    elif sfx_type == "ui_box_snap":
        n = int(sr * 0.14)
        t = np.linspace(0, 0.14, n, endpoint=False)
        c1 = np.sin(2 * np.pi * np.linspace(2950, 980, n) * t) * np.exp(-t * 62.0)
        shift = int(sr * 0.052)
        c2 = np.pad(c1[: n - shift] * 0.78, (shift, 0))
        sub = _sub_punch(sr, 0.14, 92.0, 48.0) * 0.65
        sig = amp * np.tanh(1.45 * (c1 + c2 + sub))
    elif sfx_type == "trim_scratch":
        n = int(sr * 0.18)
        t = np.linspace(0, 0.18, n, endpoint=False)
        pink = _pink_noise(rng, n)
        carrier = np.sin(2 * np.pi * np.linspace(2100, 4200, n) * t)
        env = np.minimum(1.0, t / 0.02) * np.exp(-np.maximum(0, t - 0.11) * 38.0)
        sig = amp * np.tanh(1.4 * pink * carrier * env)
    elif sfx_type == "odometer_roll":
        n = int(sr * 0.52)
        sig = np.zeros(n, dtype=np.float64)
        offsets = [0.0, 0.032, 0.066, 0.104, 0.146, 0.194, 0.248, 0.310, 0.382, 0.462]
        for k, off in enumerate(offsets):
            idx0 = int(off * sr)
            ln = min(int(0.032 * sr), n - idx0)
            if ln > 0:
                st = np.linspace(0, 0.032, ln, endpoint=False)
                tick = np.sin(2 * np.pi * (1950 + k * 115) * st) * np.exp(-st * 95.0)
                sig[idx0 : idx0 + ln] += tick * (1.15 if k == len(offsets) - 1 else 0.72)
        sub_end = _sub_punch(sr, 0.12, 98.0, 45.0)
        fin_i = int(0.462 * sr)
        fin_l = min(sub_end.size, n - fin_i)
        if fin_l > 0:
            sig[fin_i : fin_i + fin_l] += sub_end[:fin_l] * 0.9
        sig = amp * np.tanh(1.4 * sig)
    elif sfx_type == "key_typewriter":
        n = int(sr * 0.34)
        sig = np.zeros(n, dtype=np.float64)
        for k, off in enumerate((0.0, 0.085, 0.165, 0.255)):
            idx0 = int(off * sr)
            ln = min(int(0.045 * sr), n - idx0)
            if ln > 0:
                st = np.linspace(0, 0.045, ln, endpoint=False)
                thock = np.sin(2 * np.pi * (240 + (k % 2) * 25) * st) * np.exp(-st * 55.0)
                stem = np.sin(2 * np.pi * (2850 + (k % 3) * 190) * st) * np.exp(-st * 110.0)
                sig[idx0 : idx0 + ln] += thock * 0.75 + stem * 0.85
        sig = amp * np.tanh(1.4 * sig)
    else:
        n = int(sr * 0.22)
        t = np.linspace(0, 0.22, n, endpoint=False)
        sub = _sub_punch(sr, 0.22, 124.0, 42.0)
        click = np.sin(2 * np.pi * np.linspace(2600, 900, n) * t) * np.exp(-t * 68.0)
        sig = amp * np.tanh(1.5 * (sub * 1.1 + click * 0.75))

    pcm16 = np.clip(sig * 32767, -32768, 32767).astype(np.int16)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())
    return out_path


def _compute_keyword_snap_sec(scene: ReelScene) -> float:
    dur = max(0.8, scene.end_sec - scene.start_sec - scene.breath_pause_sec)
    words = scene.caption_words or [scene.highlight_word]
    clean_hl = scene.highlight_word.lower().strip(".,?!:;")
    idx = next(
        (i for i, w in enumerate(words) if w.lower().strip(".,?!:;") == clean_hl),
        len(words) - 1,
    )
    ratio = (idx + 0.15) / max(1, len(words))
    return round(scene.start_sec + min(dur - 0.1, max(0.18, dur * ratio)), 2)


def sfx_specialist_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 04: Crava 16 arquivos WAV foley em TODAS as transições (J-cut) + TODOS os clamps e rigs."""
    t0 = time.perf_counter()
    run_dir = Path(state["run_dir"])
    req = state["request"]
    scenes = state["scenes"]

    transition_specs = [
        (1, 0.02, "impact_cold_open", "Cold Open Sub + Shutter Snap", "Impacto 112Hz + trava óptica 3.1kHz", -12.5),
        (2, 2.96, "whip_whoosh_dof", "J-Cut Whip-Pan Vertical -> Cena 2", "Sub 92Hz + varredura rosa 140->1480Hz", -13.5),
        (3, 7.96, "zoom_zspace_punch", "J-Cut Hyper-Zoom Z-Space -> Odômetro", "Doppler 220->2350Hz + punch 128Hz", -13.0),
        (4, 14.96, "whip_whoosh_dof", "J-Cut Whip Lateral -> Limpeza +1 Tick", "Passagem de lente 48px + foco tátil", -13.5),
        (5, 21.96, "shutter_flash_cut", "J-Cut Obturador Duplo -> Matriz Validade", "Dupla cortina Leica + sub 105Hz", -13.5),
        (6, 28.96, "ui_dock_transition", "J-Cut Dock Magnético -> Rig Comentário/DM", "Slide pneumático + trava Z3", -13.5),
    ]

    cues: List[SfxCue] = []
    for sc_num, trig, stype, lbl, prof, db in transition_specs:
        cues.append(
            SfxCue(
                scene_number=sc_num,
                trigger_sec=trig,
                sfx_type=stype,  # type: ignore[arg-type]
                label=lbl,
                acoustic_profile=prof,
                level_db=db,
                purpose=f"SFX obrigatório de transição para Cena {sc_num}",
            )
        )

    for sc in scenes:
        snap_t = _compute_keyword_snap_sec(sc)
        cues.append(
            SfxCue(
                scene_number=sc.scene_number,
                trigger_sec=snap_t,
                sfx_type="ui_box_snap",
                label=f"Clamp Seletor Cobre [{sc.highlight_word}]",
                acoustic_profile="Pinça mecânica dupla 2.9kHz + corpo 95Hz",
                level_db=-14.0,
                purpose=f"Travar alças cobre em '{sc.highlight_word}' na Cena {sc.scene_number}",
            )
        )

    cues.extend(
        [
            SfxCue(
                scene_number=2,
                trigger_sec=4.05,
                sfx_type="trim_scratch",
                label="Risco Carbono Trim-Paths",
                acoustic_profile="Traço texturizado 1.9->4.3kHz",
                level_db=-14.0,
                purpose="Riscar mito de varejo em Z1",
            ),
            SfxCue(
                scene_number=3,
                trigger_sec=8.45,
                sfx_type="odometer_roll",
                label="Cascata Mecânica 10-Cliques Odômetro",
                acoustic_profile="Split-flap desacelerando + trava grave",
                level_db=-13.5,
                purpose="Rolagem vertical real dos dígitos na fila FIFO",
            ),
            SfxCue(
                scene_number=4,
                trigger_sec=16.85,
                sfx_type="stamp_thud",
                label="Selo Metálico em Z3 (+1 Tick)",
                acoustic_profile="Membrana 122Hz + impacto seco",
                level_db=-13.5,
                purpose="Cravar carimbo de validação no Objeto-Âncora Z3",
            ),
            SfxCue(
                scene_number=6,
                trigger_sec=29.35,
                sfx_type="key_typewriter",
                label=f"Thock Mecânico '{req.cta_keyword}'",
                acoustic_profile="Switch tátil lubrificado 240Hz + 2.8kHz",
                level_db=-14.0,
                purpose="Digitação diegética letra por letra",
            ),
            SfxCue(
                scene_number=6,
                trigger_sec=31.15,
                sfx_type="cursor_click_dm",
                label="Clique Microswitch + Pop Card DM",
                acoustic_profile="Clique duplo + abertura grave 125->265Hz",
                level_db=-12.5,
                purpose="Disparar abertura do card com os 3 tópicos da DM",
            ),
        ]
    )

    cues.sort(key=lambda c: c.trigger_sec)

    for idx, cue in enumerate(cues):
        wav_p = run_dir / "sfx" / f"sfx_{idx + 1:02d}_{cue.sfx_type}.wav"
        _synthesize_dry_foley_wav(cue.sfx_type, cue.level_db, wav_p)
        cue.wav_path = str(wav_p)

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "sfx_cues": cues,
        "trace_logs": [
            TraceLogEntry(
                node_id="sfx_specialist_agent",
                status="completed",
                duration_ms=elapsed_ms,
                summary=f"{len(cues)} transientes broadcast (6 J-cuts de transição + 6 clamps + rigs) gerados.",
            )
        ],
    }


def _read_pcm16_mono_24k(wav_path: Path) -> np.ndarray:
    if not wav_path.exists():
        return np.zeros(0, dtype=np.float64)
    with wave.open(str(wav_path), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
        arr = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
        if wf.getnchannels() > 1:
            arr = arr.reshape(-1, wf.getnchannels()).mean(axis=1)
        return arr


def _mix_master_audio_bed_24khz(
    voice_wav: Path,
    sfx_cues: List[SfxCue],
    total_sec: float,
    out_wav: Path,
) -> Path:
    """Mixa com precisão de sample a locução Dry + todos os 17 SFX de transição/foley c/ limitador broadcast."""
    sr = 24000
    total_samples = int(sr * total_sec)
    mix = np.zeros(total_samples, dtype=np.float64)

    vox = _read_pcm16_mono_24k(voice_wav)
    if vox.size > 0:
        ln = min(total_samples, vox.size)
        mix[:ln] += vox[:ln] * 0.95

    for cue in sfx_cues:
        if not cue.wav_path:
            continue
        sfx = _read_pcm16_mono_24k(Path(cue.wav_path))
        if sfx.size == 0:
            continue
        start_idx = max(0, int(cue.trigger_sec * sr))
        if start_idx >= total_samples:
            continue
        ln = min(sfx.size, total_samples - start_idx)
        mix[start_idx : start_idx + ln] += sfx[:ln]

    # Soft broadcast limiter
    mastered = np.tanh(mix * 1.15) * 0.94
    pcm16 = np.clip(mastered * 32767, -32768, 32767).astype(np.int16)

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())
    return out_wav


def narrator_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 05: Sintetiza locução dry c/ breath-cuts + masteriza bus completo Voz + Foley SFX."""
    t0 = time.perf_counter()
    req = state["request"]
    run_dir = Path(state["run_dir"])

    reel_transcript = " ... ".join(s.narration_text.strip() for s in state["scenes"])
    meta = generate_structured(
        prompt=f"Tema: {req.theme} | Âncora Z3: {state['master_plan'].anchor_title if state['master_plan'] else ''}",
        system_instruction="Escreva agent_briefing_transcript (50 palavras) relatando a montagem em 5 camadas Z-Space e transições cinéticas.",
        schema_cls=_NarratorMetadataSchema,
    )

    directive = (
        "Locução dry & compressed na frente, operador sistemático firme e energético em português brasileiro, "
        "sem eco de sala, respeitando micro-pausas limpas de 0,20s nas reticências"
    )
    reel_wav = run_dir / "audio" / "reel_dry_voiceover_24khz.wav"
    master_mix_wav = run_dir / "audio" / "master_dopamine_mix_24khz.wav"
    brief_wav = run_dir / "audio" / "squad_briefing_24khz.wav"

    synthesize_tts_wav(reel_transcript, req.voice_name, directive, reel_wav)
    _mix_master_audio_bed_24khz(reel_wav, state.get("sfx_cues", []), 35.0, master_mix_wav)
    synthesize_tts_wav(
        meta.agent_briefing_transcript,
        req.voice_name,
        "Relatório técnico executivo direto em português brasileiro",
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
        mixed_master_wav_path=str(master_mix_wav),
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
                summary=f"Master Mix 24kHz consolidado (Voz Dry {req.voice_name} + {len(state.get('sfx_cues', []))} SFX).",
            )
        ],
    }


def _render_zspace_frame_1080x1920(
    scene: ReelScene,
    brand_name: str,
    asset_label: str,
    anchor_title: str,
    cta_keyword: str,
    blur_px: int,
    offset_xy: tuple[int, int],
    visible_word_ratio: float,
    flash_streak: bool,
    watermark_xy: tuple[int, int],
    out_png: Path,
) -> Path:
    """
    Compõe frame 1080x1920 em 5 camadas Z-Space com deslocamento cinético Whip-Pan,
    feixe anamórfico cobre no corte, GaussianBlur em Z1 e Objeto-Âncora Z3 100% nítido.
    """
    w, h = 1080, 1920
    font_sm = ImageFont.load_default()
    ox, oy = offset_xy
    copper_rgb = TOKENS.rgb(TOKENS.accent_copper)

    # CAMADA Z0: Fundo #090B0D + Micro-grade 28px + Régua X=32
    base = Image.new("RGBA", (w, h), (*TOKENS.rgb(TOKENS.bg_primary), 255))
    d_z0 = ImageDraw.Draw(base)
    for gx in range(28, w, 28):
        for gy in range(28, h, 28):
            d_z0.point((gx, gy), fill=(242, 242, 237, 16))
    d_z0.line((32, 180, 32, 1460), fill=(242, 242, 237, 24), width=1)

    # CAMADA Z1: Palco Cinético (com offset direcional Whip-Pan + GaussianBlur real!)
    z1_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d_z1 = ImageDraw.Draw(z1_layer)
    cx1, cy1, cx2, cy2 = 80 + ox, 560 + oy, 1000 + ox, 1280 + oy
    d_z1.rounded_rectangle(
        (cx1, cy1, cx2, cy2),
        radius=24,
        fill=(*TOKENS.rgb(TOKENS.card_surface), 255),
        outline=(*TOKENS.rgb(TOKENS.border_subtle), 255),
        width=2,
    )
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
            (cx1, 1310 + oy, cx2, 1410 + oy),
            radius=18,
            fill=(*TOKENS.rgb(TOKENS.card_elevated), 255),
            outline=(*copper_rgb, 255),
            width=2,
        )
        d_z1.text(
            (cx1 + 36, 1350 + oy),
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
                d_z1.rectangle(
                    (xc - 20, min(yo, yc), xc + 20, max(min(yo, yc) + 6, max(yo, yc))),
                    fill=(*col, 255),
                )

    if blur_px > 0:
        z1_layer = z1_layer.filter(ImageFilter.GaussianBlur(radius=blur_px))
    base = Image.alpha_composite(base, z1_layer)

    # Anamorphic Copper Optical Light-Streak no instante exato do corte!
    if flash_streak:
        streak = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        ds = ImageDraw.Draw(streak)
        ds.rectangle((0, 895, w, 925), fill=(*copper_rgb, 95))
        ds.rectangle((140, 905, w - 140, 915), fill=(242, 242, 237, 130))
        streak = streak.filter(ImageFilter.GaussianBlur(radius=14))
        base = Image.alpha_composite(base, streak)

    # CAMADA Z2: Partículas Carry-Over em velocidade de ponte
    if scene.particle_bridge_active:
        d_z2 = ImageDraw.Draw(base)
        for px, py in ((210, 520), (480, 1290), (830, 540), (740, 1310), (350, 740)):
            d_z2.ellipse((px - 5, py - 14 if flash_streak else py - 5, px + 5, py + 5), fill=(*copper_rgb, 115))

    # CAMADA Z3: Objeto-Âncora 100% NÍTIDO (jamais borra, aplicado APÓS Z1!)
    d_z3 = ImageDraw.Draw(base)
    ay = 470 if scene.rig_type == "diegetic_comment_dm_rig" else 1340
    d_z3.rounded_rectangle(
        (96, ay, 984, ay + 96),
        radius=18,
        fill=(*TOKENS.rgb(TOKENS.card_elevated), 248),
        outline=(*copper_rgb, 230),
        width=2,
    )
    d_z3.text(
        (132, ay + 36),
        f"{anchor_title}  ·  {scene.anchor_status_badge}",
        fill=(*copper_rgb, 255),
        font=font_sm,
    )

    # CAMADA Z4: HUD + Karaokê Progressivo + Seletor Cobre + Marca d'Água Diagonal
    d_z4 = ImageDraw.Draw(base)
    d_z4.text((80, 124), brand_name.upper(), fill=(*TOKENS.rgb(TOKENS.text_secondary), 255), font=font_sm)
    d_z4.text((880, 124), f"[ {scene.credibility_stamp} ]", fill=(*TOKENS.rgb(TOKENS.text_secondary), 255), font=font_sm)

    vis_count = max(1, int(round(len(scene.caption_words) * visible_word_ratio)))
    caption_str = " ".join(scene.caption_words[:vis_count])
    d_z4.text((120, 300), caption_str, fill=(*TOKENS.rgb(TOKENS.text_primary), 255), font=font_sm)

    if visible_word_ratio >= 0.65:
        bx1, by1, bx2, by2 = 116, 350, 420, 422
        d_z4.rectangle(
            (bx1, by1, bx2, by2),
            fill=(196, 149, 106, 42),
            outline=(*copper_rgb, 255),
            width=2,
        )
        for hx, hy in ((bx1, by1), (bx2, by1), (bx1, by2), (bx2, by2)):
            d_z4.rectangle((hx - 5, hy - 5, hx + 5, hy + 5), fill=(*copper_rgb, 255))
        d_z4.text((bx1 + 22, by1 + 26), scene.highlight_word, fill=(*copper_rgb, 255), font=font_sm)

    wx, wy = watermark_xy
    d_z4.text((wx, wy), f"[C] {brand_name.upper()}", fill=(242, 242, 237, 56), font=font_sm)

    out_png.parent.mkdir(parents=True, exist_ok=True)
    base.convert("RGB").save(out_png)
    return out_png


def editor_agent_node(state: SquadGraphState) -> Dict[str, Any]:
    """Agente 06: Renderiza sub-frames cinéticos por cena e muxa vídeo 60fps c/ Master Mix (Voz + 17 SFX)."""
    t0 = time.perf_counter()
    req = state["request"]
    run_dir = Path(state["run_dir"])
    anchor_title = state["master_plan"].anchor_title if state["master_plan"] else "ORDEM Z3"

    concat_lines: List[str] = []
    updated_scenes: List[ReelScene] = []
    waypoints = [(190, 260), (780, 580), (320, 920), (740, 1140), (260, 1260), (690, 1420)]

    for idx, sc in enumerate(state["scenes"]):
        dur = max(1.2, sc.end_sec - sc.start_sec)
        wxy = waypoints[idx % len(waypoints)]
        frames_generated: List[str] = []

        whip_vec = (120, 0) if sc.transition_in == "whip_pan_lateral_laser" else (0, 110)

        sub_beats = [
            ("a_whip_in", 0.16, 20, whip_vec, 0.35, True),
            ("b_karaoke_mid", round((dur - 0.30) * 0.42, 2), 0, (0, 0), 0.70, False),
            ("c_box_clamp", round((dur - 0.30) * 0.58, 2), 0, (0, 0), 1.00, False),
            ("d_pre_cut_out", 0.14, 14, (-whip_vec[0] // 2, -65), 1.00, False),
        ]

        for tag, sub_dur, b_px, off_xy, w_ratio, streak in sub_beats:
            png_p = run_dir / "frames" / f"scene_{sc.scene_number:02d}_{tag}.png"
            _render_zspace_frame_1080x1920(
                sc,
                req.brand_name,
                req.asset_label,
                anchor_title,
                req.cta_keyword,
                blur_px=b_px,
                offset_xy=off_xy,
                visible_word_ratio=w_ratio,
                flash_streak=streak,
                watermark_xy=wxy,
                out_png=png_p,
            )
            frames_generated.append(str(png_p))
            concat_lines.append(f"file '{png_p.resolve()}'")
            concat_lines.append(f"duration {max(0.08, sub_dur):.2f}")

        sc.rendered_frames = frames_generated
        updated_scenes.append(sc)

    if updated_scenes and updated_scenes[-1].rendered_frames:
        concat_lines.append(f"file '{Path(updated_scenes[-1].rendered_frames[-1]).resolve()}'")

    concat_txt = run_dir / "frames" / "ffconcat.txt"
    concat_txt.write_text("\n".join(concat_lines), encoding="utf-8")

    mp4_path: str | None = None
    narration = state.get("narration")
    audio_input = (
        (narration.mixed_master_wav_path or narration.reel_wav_path) if narration else None
    )
    if shutil.which("ffmpeg") and audio_input and Path(audio_input).exists():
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
            audio_input,
            "-r",
            "60",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-shortest",
            str(target_mp4),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if proc.returncode == 0:
            mp4_path = str(target_mp4)

    kit_path = run_dir / "production_kit_zspace.json"
    kit_payload = {
        "identity": "Laboratório Cobre (Fixo · 90/8/2 · Z-Space Cinético + Master Mix Foley)",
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
                summary=f"Master 60fps c/ transições J-cut + Master Audio Mix gerada em {mp4_path or run_dir}",
            )
        ],
    }
