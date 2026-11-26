import operator
from typing import Annotated, List, Literal, Optional, TypedDict
from pydantic import BaseModel, Field

CredibilityStamp = Literal["REAL", "SIMULADO", "BACKTEST", "ILUSTRATIVO"]
VoiceName = Literal["Charon", "Kore", "Fenrir", "Zephyr"]
PillarId = Literal[
    "microestrutura_execucao",
    "ia_aplicada_processo",
    "dados_backtests_contraexemplos",
    "ferramentas_recursos",
    "psicologia_processo",
]
TransitionType = Literal[
    "cut_clean_anchor",
    "snap_zoom_cold_open",
    "whip_pan_vertical_dof",
    "zoom_zspace_odometer",
    "whip_pan_lateral_laser",
    "shutter_flash_dissolve",
    "ui_rig_perspective_dock",
    "particle_bridge_dissolve",
    "ui_rig_expand",
]
SfxType = Literal[
    "impact_cold_open",
    "ui_box_snap",
    "whip_whoosh_dof",
    "zoom_zspace_punch",
    "shutter_flash_cut",
    "ui_dock_transition",
    "trim_scratch",
    "stamp_thud",
    "odometer_roll",
    "pop_dual_latch",
    "key_typewriter",
    "cursor_click_dm",
    "word_tick",
]


class ProductionRequest(BaseModel):
    theme: str
    brand_name: str = "COBRE.LAB"
    asset_label: str = "ES · 1M"
    pillar_id: PillarId = "microestrutura_execucao"
    credibility_stamp: CredibilityStamp = "SIMULADO"
    handle_style: Literal["four_squares_cobre", "two_diagonal_circles"] = "four_squares_cobre"
    voice_name: VoiceName = "Charon"
    cta_keyword: str = "FILA"
    cta_resource: str = "Ficha Técnica de Fila FIFO & Execução Limite"
    output_dir: str = "output"
    simulate_fault_on_node: Literal["none", "copywriter_agent", "visual_director_agent"] = "none"


class MasterPlan(BaseModel):
    central_thesis: str
    hook_mechanism: str
    pedagogical_goal: str
    validity_condition: str
    essential_limitation: str
    anchor_title: str
    anchor_code_tag: str
    dm_preview_topics: List[str]
    target_duration_sec: int = 35
    narrative_arc_summary: str


class SubPlanItem(BaseModel):
    index_label: str
    title: str
    assigned_node: str
    objective: str
    inputs_required: List[str]
    expected_deliverables: List[str]
    validation_rule: str


class SubPlanListResponse(BaseModel):
    sub_plans: List[SubPlanItem]


class SynthesizedAgentSpec(BaseModel):
    node_id: str
    name: str
    squad_layer: Literal["meta", "audiovisual"]
    specialty: str
    system_directive: str
    input_contract: str
    output_contract: str
    error_fallback_policy: str
    spoken_role_summary: str


class AgentFactoryResponse(BaseModel):
    agents: List[SynthesizedAgentSpec]


class CopySceneDraft(BaseModel):
    scene_number: int
    phase_label: str
    start_sec: float
    end_sec: float
    narration_text: str
    caption_words: List[str]
    highlight_word: str
    strike_out_text: Optional[str] = None


class CopyDraftListResponse(BaseModel):
    scenes: List[CopySceneDraft]


class CandleBar(BaseModel):
    time_label: str
    open: float
    high: float
    low: float
    close: float
    is_focus: bool = False


class PriceLevel(BaseModel):
    price: float
    label: str
    style: Literal["dashed", "solid"] = "dashed"


class VisualSceneSpec(BaseModel):
    scene_number: int
    visual_description: str
    anchor_status_badge: str
    anchor_sticker: str
    odometer_from: Optional[int] = None
    odometer_to: Optional[int] = None
    candles: List[CandleBar]
    levels: List[PriceLevel]


class VisualDirectorResponse(BaseModel):
    visual_scenes: List[VisualSceneSpec]


class MicroEventBeat(BaseModel):
    offset_sec: float
    label: str
    visual_action: str


class ReelScene(BaseModel):
    scene_number: int
    phase_label: str
    start_sec: float
    end_sec: float
    narration_text: str
    breath_pause_sec: float = 0.20
    caption_words: List[str]
    highlight_word: str
    rig_type: str
    transition_in: TransitionType = "cut_clean_anchor"
    lens_blur_start_px: int = 0
    particle_bridge_active: bool = False
    anchor_status_badge: str
    anchor_stickers: List[str]
    micro_events: List[MicroEventBeat] = Field(default_factory=list)
    strike_out_text: Optional[str] = None
    odometer_from: Optional[int] = None
    odometer_to: Optional[int] = None
    dm_deliverable_bullets: List[str] = Field(default_factory=list)
    visual_description: str
    credibility_stamp: CredibilityStamp
    candles: List[CandleBar]
    levels: List[PriceLevel]
    rendered_frames: List[str] = Field(default_factory=list)


class SfxCue(BaseModel):
    scene_number: int
    trigger_sec: float
    sfx_type: SfxType
    label: str
    acoustic_profile: str
    level_db: float = Field(default=-14.0)
    purpose: str
    wav_path: Optional[str] = None


class NarrationPlan(BaseModel):
    voice_name: VoiceName
    vocal_style_directive: str
    reel_full_transcript: str
    agent_briefing_transcript: str
    estimated_wpm: int
    breath_cut_timestamps_sec: List[float]
    reel_wav_path: Optional[str] = None
    mixed_master_wav_path: Optional[str] = None
    squad_briefing_wav_path: Optional[str] = None


class ErrorIncident(BaseModel):
    failed_node: str
    error_code: str
    diagnostic_message: str
    recovery_action: str
    retry_attempt: int
    resolved: bool = True


class TraceLogEntry(BaseModel):
    node_id: str
    status: str
    duration_ms: int
    summary: str


class SquadGraphState(TypedDict):
    """Estado central tipado do StateGraph 12-Nós (Laboratório Cobre Z-Space)."""

    request: ProductionRequest
    run_dir: str
    master_plan: Optional[MasterPlan]
    sub_plans: List[SubPlanItem]
    synthesized_agents: List[SynthesizedAgentSpec]
    copy_drafts: List[CopySceneDraft]
    scenes: List[ReelScene]
    sfx_cues: List[SfxCue]
    narration: Optional[NarrationPlan]
    final_video_path: Optional[str]
    production_kit_json_path: Optional[str]
    validation_issues: List[str]
    repair_directive: str
    retry_count: int
    simulated_fault_triggered: bool
    error_incidents: Annotated[List[ErrorIncident], operator.add]
    trace_logs: Annotated[List[TraceLogEntry], operator.add]
