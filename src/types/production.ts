export type EditorialPillarId =
  | 'microestrutura_execucao'
  | 'ia_aplicada_processo'
  | 'dados_backtests_contraexemplos'
  | 'ferramentas_recursos'
  | 'psicologia_processo';

export type CredibilityStamp = 'REAL' | 'SIMULADO' | 'BACKTEST' | 'ILUSTRATIVO';

export type BoundingBoxHandleStyle = 'four_squares_cobre' | 'two_diagonal_circles';

export type SceneRigType =
  | 'candlestick_fifo_hook'
  | 'trim_strike_belief'
  | 'odometer_queue_roll'
  | 'whip_dof_sweep_chart'
  | 'validity_matrix_dual'
  | 'diegetic_comment_dm_rig';

export type TransitionType =
  | 'cut_clean_anchor'
  | 'snap_zoom_cold_open'
  | 'whip_pan_vertical_dof'
  | 'zoom_zspace_odometer'
  | 'whip_pan_lateral_laser'
  | 'shutter_flash_dissolve'
  | 'ui_rig_perspective_dock'
  | 'particle_bridge_dissolve'
  | 'ui_rig_expand';

export type SfxType =
  | 'impact_cold_open'
  | 'ui_box_snap'
  | 'whip_whoosh_dof'
  | 'zoom_zspace_punch'
  | 'shutter_flash_cut'
  | 'ui_dock_transition'
  | 'trim_scratch'
  | 'stamp_thud'
  | 'odometer_roll'
  | 'pop_dual_latch'
  | 'key_typewriter'
  | 'cursor_click_dm'
  | 'word_tick';

export type LangGraphNodeId =
  | 'orchestrator_init'
  | 'master_planner'
  | 'subplan_decomposer'
  | 'agent_factory'
  | 'copywriter_agent'
  | 'quality_gate'
  | 'error_handler'
  | 'visual_director_agent'
  | 'motion_compositor_agent'
  | 'sfx_specialist_agent'
  | 'narrator_agent'
  | 'editor_agent';

export type NodeRunStatus = 'idle' | 'running' | 'completed' | 'error' | 'recovered';

export interface EditorialPillarSpec {
  id: EditorialPillarId;
  name: string;
  sharePct: string;
  objective: string;
  defaultKeyword: string;
  defaultResource: string;
  sampleThemes: string[];
}

export interface ProductionRequestInput {
  theme: string;
  brandName: string;
  assetLabel: string;
  pillarId: EditorialPillarId;
  credibilityStamp: CredibilityStamp;
  handleStyle: BoundingBoxHandleStyle;
  voiceName: 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  ctaKeyword: string;
  ctaResource: string;
  simulateFaultOnNode?: 'none' | 'copywriter_agent' | 'visual_director_agent';
}

export interface PersistentAnchorSpec {
  title: string;
  codeTag: string;
  metricLabel: string;
  description: string;
}

export interface MasterPlan {
  centralThesis: string;
  hookMechanism: string;
  pedagogicalGoal: string;
  validityCondition: string;
  essentialLimitation: string;
  persistentAnchor: PersistentAnchorSpec;
  dmPreviewTopics: [string, string, string];
  targetDurationSec: number;
  narrativeArcSummary: string;
}

export interface SubPlanItem {
  id: string;
  indexLabel: string;
  title: string;
  assignedNode: LangGraphNodeId;
  objective: string;
  inputsRequired: string[];
  expectedDeliverables: string[];
  validationRule: string;
}

export interface SynthesizedAgentSpec {
  id: string;
  nodeId: LangGraphNodeId;
  name: string;
  squadLayer: 'meta' | 'audiovisual';
  specialty: string;
  systemDirective: string;
  inputContract: string;
  outputContract: string;
  errorFallbackPolicy: string;
  spokenRoleSummary: string;
}

export interface CandleBar {
  timeLabel: string;
  open: number;
  high: number;
  low: number;
  close: number;
  isFocus?: boolean;
}

export interface PriceLevel {
  price: number;
  label: string;
  style: 'dashed' | 'solid';
}

export interface MicroEventBeat {
  offsetSec: number;
  label: string;
  visualAction: string;
}

export interface AnchorKeyframeState {
  xPct: number;
  yPct: number;
  scale: number;
  statusBadge: string;
  attachedStickers: string[];
}

export interface ReelScene {
  sceneNumber: number;
  phaseLabel: string;
  startSec: number;
  endSec: number;
  narrationText: string;
  breathPauseAfterSec: number;
  captionWords: string[];
  highlightWord: string;
  rigType: SceneRigType;
  transitionIn: TransitionType;
  lensBlurStartPx: number;
  particleBridgeActive: boolean;
  anchorState: AnchorKeyframeState;
  microEvents: MicroEventBeat[];
  strikeOutText?: string;
  odometerFrom?: number;
  odometerTo?: number;
  odometerUnit?: string;
  dmDeliverableBullets?: string[];
  visualDescription: string;
  credibilityStamp: CredibilityStamp;
  candles: CandleBar[];
  levels: PriceLevel[];
}

export interface SfxCue {
  id: string;
  sceneNumber: number;
  triggerSec: number;
  sfxType: SfxType;
  label: string;
  acousticProfile: string;
  levelDb: number;
  purpose: string;
}

export interface NarrationPlan {
  voiceName: 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  vocalStyleDirective: string;
  reelFullTranscript: string;
  agentBriefingTranscript: string;
  estimatedWpm: number;
  breathCutTimestampsSec: number[];
}

export interface ZLayerTrackBlock {
  id: string;
  layer:
    | 'Z4_HUD_KARAOKÊ_WATERMARK'
    | 'Z3_ANCORA_NITIDA'
    | 'Z2_PARTICLE_BRIDGE'
    | 'Z1_PALCO_LENS_BLUR'
    | 'Z0_GRID_FIXO'
    | 'A1_VOZ_DRY_BREATHCUTS'
    | 'A2_SFX_FOLEY_UI';
  label: string;
  startSec: number;
  endSec: number;
  detail: string;
}

export interface EditingDeliverable {
  resolution: '1080x1920';
  fps: 60;
  totalDurationSec: number;
  speedGraphCurve: 'cubic-bezier(0.16, 1, 0.3, 1)';
  maxStaticFrameGapSec: 1.3;
  watermarkWaypoints: Array<{ sec: number; xPct: number; yPct: number }>;
  coverPromptReady: string;
  identityPromptReady: string;
  scriptDecupagemPromptReady: string;
  zLayerBlocks: ZLayerTrackBlock[];
  exportChecklist: string[];
}

export interface ErrorIncident {
  id: string;
  timestampIso: string;
  failedNode: LangGraphNodeId;
  errorCode: string;
  diagnosticMessage: string;
  recoveryAction: string;
  retryAttempt: number;
  resolved: boolean;
}

export interface GraphTraceEvent {
  stepIndex: number;
  nodeId: LangGraphNodeId;
  status: NodeRunStatus;
  durationMs: number;
  summary: string;
  timestampIso: string;
}

export interface ProductionRunResult {
  runId: string;
  createdAtIso: string;
  request: ProductionRequestInput;
  masterPlan: MasterPlan;
  subPlans: SubPlanItem[];
  synthesizedAgents: SynthesizedAgentSpec[];
  scenes: ReelScene[];
  sfxCues: SfxCue[];
  narration: NarrationPlan;
  editing: EditingDeliverable;
  errorIncidents: ErrorIncident[];
  traceEvents: GraphTraceEvent[];
}

export type StreamPacket =
  | {
      type: 'node_start';
      nodeId: LangGraphNodeId;
      label: string;
      timestampIso: string;
    }
  | {
      type: 'node_complete';
      nodeId: LangGraphNodeId;
      durationMs: number;
      summary: string;
      partial?: Partial<ProductionRunResult>;
      timestampIso: string;
    }
  | {
      type: 'node_error_recovered';
      incident: ErrorIncident;
    }
  | {
      type: 'run_complete';
      result: ProductionRunResult;
    }
  | {
      type: 'fatal_error';
      message: string;
      code?: string;
    };
