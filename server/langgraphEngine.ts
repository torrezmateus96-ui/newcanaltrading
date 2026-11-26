import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { EDITORIAL_PILLARS, OFFICIAL_PROMPTS } from '../src/data/identities.ts';
import type {
  CandleBar,
  CredibilityStamp,
  EditingDeliverable,
  ErrorIncident,
  GraphTraceEvent,
  LangGraphNodeId,
  MasterPlan,
  MicroEventBeat,
  NarrationPlan,
  ProductionRequestInput,
  ProductionRunResult,
  ReelScene,
  SceneRigType,
  SfxCue,
  SfxType,
  StreamPacket,
  SubPlanItem,
  SynthesizedAgentSpec,
  TransitionType,
  ZLayerTrackBlock,
} from '../src/types/production.ts';
import { Type, generateStructuredJson } from './geminiClient.ts';

interface CopySceneDraft {
  sceneNumber: number;
  phaseLabel: string;
  startSec: number;
  endSec: number;
  narrationText: string;
  captionWords: string[];
  highlightWord: string;
  strikeOutText?: string;
}

const SquadGraphAnnotation = Annotation.Root({
  request: Annotation<ProductionRequestInput>({
    reducer: (_prev, next) => next,
  }),
  masterPlan: Annotation<MasterPlan | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  subPlans: Annotation<SubPlanItem[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  synthesizedAgents: Annotation<SynthesizedAgentSpec[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  copyDrafts: Annotation<CopySceneDraft[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  scenes: Annotation<ReelScene[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  sfxCues: Annotation<SfxCue[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  narration: Annotation<NarrationPlan | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  editing: Annotation<EditingDeliverable | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  validationIssues: Annotation<string[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  repairDirective: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => '',
  }),
  retryCount: Annotation<number>({
    reducer: (_prev, next) => next,
    default: () => 0,
  }),
  simulatedFaultTriggered: Annotation<boolean>({
    reducer: (_prev, next) => next,
    default: () => false,
  }),
  errorIncidents: Annotation<ErrorIncident[]>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
  traceEvents: Annotation<GraphTraceEvent[]>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
});

type SquadGraphState = typeof SquadGraphAnnotation.State;

function normalizeCandles(candles: CandleBar[]): { normalized: CandleBar[]; repaired: boolean } {
  let repaired = false;
  const normalized = candles.map((c, idx) => {
    const open = Number.isFinite(c.open) ? Number(c.open) : 5980 + idx;
    const close = Number.isFinite(c.close) ? Number(c.close) : open + 0.5;
    const maxBody = Math.max(open, close);
    const minBody = Math.min(open, close);
    let high = Number.isFinite(c.high) ? Number(c.high) : maxBody + 1;
    let low = Number.isFinite(c.low) ? Number(c.low) : minBody - 1;
    if (high < maxBody || low > minBody) {
      repaired = true;
      high = Math.max(high, maxBody + 0.5);
      low = Math.min(low, minBody - 0.5);
    }
    return {
      timeLabel: c.timeLabel || `C${idx + 1}`,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      isFocus: Boolean(c.isFocus),
    };
  });
  return { normalized, repaired };
}

export async function runLangGraphProduction(
  request: ProductionRequestInput,
  emit: (packet: StreamPacket) => void
): Promise<ProductionRunResult> {
  let stepCounter = 0;
  const pillar =
    EDITORIAL_PILLARS.find((p) => p.id === request.pillarId) ?? EDITORIAL_PILLARS[0];

  const notifyStart = (nodeId: LangGraphNodeId, label: string) => {
    emit({
      type: 'node_start',
      nodeId,
      label,
      timestampIso: new Date().toISOString(),
    });
  };

  const buildCompleteTrace = (
    nodeId: LangGraphNodeId,
    startedAt: number,
    summary: string,
    partial?: Partial<ProductionRunResult>,
    status: 'completed' | 'recovered' = 'completed'
  ): GraphTraceEvent => {
    stepCounter += 1;
    const durationMs = Math.max(14, Date.now() - startedAt);
    const timestampIso = new Date().toISOString();
    emit({
      type: 'node_complete',
      nodeId,
      durationMs,
      summary,
      partial,
      timestampIso,
    });
    return {
      stepIndex: stepCounter,
      nodeId,
      status,
      durationMs,
      summary,
      timestampIso,
    };
  };

  const graph = new StateGraph(SquadGraphAnnotation)
    .addNode('orchestrator_init', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart(
        'orchestrator_init',
        'Carregando Design Tokens 90/8/2 Laboratório Cobre e Z-Space Z0–Z4'
      );
      if (!state.request.theme.trim()) {
        throw new Error('O tema técnico não pode estar vazio.');
      }
      const trace = buildCompleteTrace(
        'orchestrator_init',
        t0,
        `Identidade fixa Laboratório Cobre ativada (${pillar.name} · [${state.request.credibilityStamp}]).`
      );
      return { traceEvents: [trace] };
    })
    .addNode('master_planner', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart('master_planner', 'Definindo Tese, Objeto-Âncora Z3 e 3 Tópicos da DM');

      const raw = await generateStructuredJson<{
        centralThesis: string;
        hookMechanism: string;
        pedagogicalGoal: string;
        validityCondition: string;
        essentialLimitation: string;
        anchorTitle: string;
        anchorCodeTag: string;
        anchorMetricLabel: string;
        dmTopic1: string;
        dmTopic2: string;
        dmTopic3: string;
        narrativeArcSummary: string;
      }>({
        systemInstruction: `Você é o Arquiteto de Plano Mestre da marca ${state.request.brandName}, identidade fixa "Laboratório Cobre" (90% escuros #090B0D/#1A1D21, 8% off-white #F2F2ED, 2% cobre #C4956A, zero verde/vermelho).
Defina:
1. Tese técnica concreta, condição de validade e limitação honesta.
2. Objeto-Âncora Z3 persistente (ex: mini-card de ordem, regra ou módulo Python) que viaja 100% nítido por cima das transições com blur.
3. Exatamente 3 tópicos objetivos do material gratuito entregue na DM ao comentar "${state.request.ctaKeyword}".`,
        prompt: `Tema: "${state.request.theme}"
Pilar Editorial: "${pillar.name}"
Ativo: "${state.request.assetLabel}" | Selo: "[${state.request.credibilityStamp}]"
Recurso prometido: "${state.request.ctaResource}"`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            centralThesis: { type: Type.STRING },
            hookMechanism: { type: Type.STRING },
            pedagogicalGoal: { type: Type.STRING },
            validityCondition: { type: Type.STRING },
            essentialLimitation: { type: Type.STRING },
            anchorTitle: { type: Type.STRING },
            anchorCodeTag: { type: Type.STRING },
            anchorMetricLabel: { type: Type.STRING },
            dmTopic1: { type: Type.STRING },
            dmTopic2: { type: Type.STRING },
            dmTopic3: { type: Type.STRING },
            narrativeArcSummary: { type: Type.STRING },
          },
          required: [
            'centralThesis',
            'hookMechanism',
            'pedagogicalGoal',
            'validityCondition',
            'essentialLimitation',
            'anchorTitle',
            'anchorCodeTag',
            'anchorMetricLabel',
            'dmTopic1',
            'dmTopic2',
            'dmTopic3',
            'narrativeArcSummary',
          ],
        },
      });

      const masterPlan: MasterPlan = {
        centralThesis: raw.centralThesis,
        hookMechanism: raw.hookMechanism,
        pedagogicalGoal: raw.pedagogicalGoal,
        validityCondition: raw.validityCondition,
        essentialLimitation: raw.essentialLimitation,
        persistentAnchor: {
          title: raw.anchorTitle.toUpperCase().slice(0, 26),
          codeTag: raw.anchorCodeTag.toUpperCase().slice(0, 20),
          metricLabel: raw.anchorMetricLabel.toUpperCase().slice(0, 20),
          description: 'Objeto-Âncora persistente na Camada Z3 (sempre 100% nítido sobre os Lens Blurs).',
        },
        dmPreviewTopics: [
          `01. ${raw.dmTopic1.replace(/^0?1\.?\s*/, '')}`,
          `02. ${raw.dmTopic2.replace(/^0?2\.?\s*/, '')}`,
          `03. ${raw.dmTopic3.replace(/^0?3\.?\s*/, '')}`,
        ],
        targetDurationSec: 35,
        narrativeArcSummary: raw.narrativeArcSummary,
      };

      const trace = buildCompleteTrace(
        'master_planner',
        t0,
        `Plano Mestre + Objeto-Âncora Z3 (${masterPlan.persistentAnchor.title}) definidos.`,
        { masterPlan }
      );
      return { masterPlan, traceEvents: [trace] };
    })
    .addNode('subplan_decomposer', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart('subplan_decomposer', 'Decompondo Plano Mestre em 6 Subplanos Z-Space');

      const raw = await generateStructuredJson<{
        subPlans: Array<{
          title: string;
          objective: string;
          inputsRequired: string[];
          expectedDeliverables: string[];
          validationRule: string;
        }>;
      }>({
        systemInstruction: `Divida o Plano Mestre em exatamente 6 subplanos operacionais para o motor Laboratório Cobre:
01: Copywriting Karaokê 4-Estados & Fechamento Diegético
02: Palco Institucional Zero-Verde/Vermelho & Objeto-Âncora Z3
03: Coreografia Z-Space (Z0–Z4), Lens Blur DOF & Regra dos 1,3s
04: Engenharia Foley & UI Sound Design Seco
05: Locução Dry & Breath Cuts (0,20s)
06: Masterização NLE 1080x1920 60fps`,
        prompt: `Plano Mestre: ${JSON.stringify(state.masterPlan)}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subPlans: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  objective: { type: Type.STRING },
                  inputsRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
                  expectedDeliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
                  validationRule: { type: Type.STRING },
                },
                required: [
                  'title',
                  'objective',
                  'inputsRequired',
                  'expectedDeliverables',
                  'validationRule',
                ],
              },
            },
          },
          required: ['subPlans'],
        },
      });

      const nodeMapping: LangGraphNodeId[] = [
        'copywriter_agent',
        'visual_director_agent',
        'motion_compositor_agent',
        'sfx_specialist_agent',
        'narrator_agent',
        'editor_agent',
      ];

      const subPlans: SubPlanItem[] = nodeMapping.map((assignedNode, idx) => {
        const item = raw.subPlans[idx] ?? raw.subPlans[raw.subPlans.length - 1];
        return {
          id: `sp-0${idx + 1}`,
          indexLabel: `0${idx + 1}`,
          title: item?.title ?? `Subplano 0${idx + 1}`,
          assignedNode,
          objective: item?.objective ?? 'Executar subplano técnico.',
          inputsRequired: item?.inputsRequired?.slice(0, 3) ?? ['Plano Mestre'],
          expectedDeliverables: item?.expectedDeliverables?.slice(0, 3) ?? ['Artefato Z-Space'],
          validationRule: item?.validationRule ?? 'Cumprir Manual Laboratório Cobre.',
        };
      });

      const trace = buildCompleteTrace(
        'subplan_decomposer',
        t0,
        'Plano Mestre decomposto em 6 subplanos (incluindo Coreografia Z-Space & 1,3s).',
        { subPlans }
      );
      return { subPlans, traceEvents: [trace] };
    })
    .addNode('agent_factory', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart('agent_factory', 'Instanciando prompts sob medida para os 6 especialistas');

      const raw = await generateStructuredJson<{
        agents: Array<{
          name: string;
          specialty: string;
          systemDirective: string;
          inputContract: string;
          outputContract: string;
          errorFallbackPolicy: string;
          spokenRoleSummary: string;
        }>;
      }>({
        systemInstruction: `Você é a Fábrica de Agentes (Meta-Agente). Instancie 6 especialistas alinhados aos 6 subplanos:
1. Copywriter Karaokê 4-Estados
2. Diretor de Palco Institucional
3. Compositor Z-Space & Motion
4. Engenheiro Foley & UI SFX
5. Diretor de Locução Dry TTS
6. Editor NLE 60fps`,
        prompt: `Subplanos: ${JSON.stringify(state.subPlans)} | Tema: "${state.request.theme}"`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            agents: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  specialty: { type: Type.STRING },
                  systemDirective: { type: Type.STRING },
                  inputContract: { type: Type.STRING },
                  outputContract: { type: Type.STRING },
                  errorFallbackPolicy: { type: Type.STRING },
                  spokenRoleSummary: { type: Type.STRING },
                },
                required: [
                  'name',
                  'specialty',
                  'systemDirective',
                  'inputContract',
                  'outputContract',
                  'errorFallbackPolicy',
                  'spokenRoleSummary',
                ],
              },
            },
          },
          required: ['agents'],
        },
      });

      const nodes: LangGraphNodeId[] = [
        'copywriter_agent',
        'visual_director_agent',
        'motion_compositor_agent',
        'sfx_specialist_agent',
        'narrator_agent',
        'editor_agent',
      ];

      const synthesizedAgents: SynthesizedAgentSpec[] = nodes.map((nodeId, idx) => {
        const item = raw.agents[idx] ?? raw.agents[raw.agents.length - 1];
        return {
          id: `ag-0${idx + 1}`,
          nodeId,
          name: item?.name ?? `Especialista 0${idx + 1}`,
          squadLayer: 'audiovisual',
          specialty: item?.specialty ?? 'Engenharia Laboratório Cobre',
          systemDirective: item?.systemDirective ?? 'Seguir tokens 90/8/2 e Z-Space.',
          inputContract: item?.inputContract ?? `Subplano 0${idx + 1}`,
          outputContract: item?.outputContract ?? 'JSON validado',
          errorFallbackPolicy: item?.errorFallbackPolicy ?? 'Auto-reparo via Error Handler.',
          spokenRoleSummary:
            item?.spokenRoleSummary ?? `Executei o subplano 0${idx + 1} com precisão.`,
        };
      });

      const trace = buildCompleteTrace(
        'agent_factory',
        t0,
        `${synthesizedAgents.length} agentes especialistas sintetizados para o pipeline.`,
        { synthesizedAgents }
      );
      return { synthesizedAgents, traceEvents: [trace] };
    })
    .addNode('copywriter_agent', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart(
        'copywriter_agent',
        state.retryCount > 0
          ? `Reexecutando Copywriter com poda lexical (#${state.retryCount + 1})`
          : 'Escrevendo 6 cenas com legendas Karaokê 4-Estados e CTA diegético'
      );

      if (
        state.request.simulateFaultOnNode === 'copywriter_agent' &&
        !state.simulatedFaultTriggered
      ) {
        const faulty: CopySceneDraft[] = [
          {
            sceneNumber: 1,
            phaseLabel: '00:00 – 00:03 · Hook',
            startSec: 0,
            endSec: 3,
            narrationText: 'Segredo revelado para lucro garantido na bolsa.',
            captionWords: ['Este', 'bloco', 'tem', 'muito', 'mais', 'de', 'sete', 'palavras', 'visíveis'],
            highlightWord: '',
          },
        ];
        const trace = buildCompleteTrace(
          'copywriter_agent',
          t0,
          'Simulação de falha ativada: excesso de palavras + termo vedado enviados ao Quality Gate.'
        );
        return {
          copyDrafts: faulty,
          simulatedFaultTriggered: true,
          traceEvents: [trace],
        };
      }

      const raw = await generateStructuredJson<{
        scenes: Array<{
          narrationText: string;
          captionLine: string;
          highlightWord: string;
          strikeOutMyth?: string;
        }>;
      }>({
        systemInstruction: `Você é o Copywriter Sistemático da marca ${state.request.brandName} ("Laboratório Cobre").
Crie EXATAMENTE 6 cenas cobrindo 35 segundos:
Cena 1 (0–3s): Hook de lacuna concreta
Cena 2 (3–8s): Crença superficial examinada (inclua strikeOutMyth curto de até 5 palavras para ser riscado com Trim Paths)
Cena 3 (8–15s): Demonstração quantitativa (fila / dados / roleta)
Cena 4 (15–22s): Mecanismo real / comparação lado a lado
Cena 5 (22–29s): Condição explícita de validade + limitação onde falha
Cena 6 (29–35s): Fechamento Diegético pedindo para comentar "${state.request.ctaKeyword}" e receber "${state.request.ctaResource}" na DM.
REGRAS ESTRITAS:
- captionLine DEVE ter entre 4 e 6 palavras (MÁXIMO ABSOLUTO: 7 palavras!).
- highlightWord DEVE ser UMA única palavra exata presente em captionLine (na Cena 6 use "${state.request.ctaKeyword}").
- NUNCA use: "segredo revelado", "estratégia infalível", "dinheiro fácil", "lucro garantido", "100% de acerto".
${state.repairDirective ? `\nCORREÇÃO DO ERROR HANDLER: ${state.repairDirective}` : ''}`,
        prompt: `Tema: "${state.request.theme}" | Plano Mestre: ${JSON.stringify(state.masterPlan)}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  narrationText: { type: Type.STRING },
                  captionLine: { type: Type.STRING },
                  highlightWord: { type: Type.STRING },
                  strikeOutMyth: { type: Type.STRING },
                },
                required: ['narrationText', 'captionLine', 'highlightWord'],
              },
            },
          },
          required: ['scenes'],
        },
      });

      const brackets = [
        [0, 3, '00:00 – 00:03 · Hook & Seletor Cobre'],
        [3, 8, '00:03 – 00:08 · Crença Riscada (Trim Paths)'],
        [8, 15, '00:08 – 00:15 · Odômetro Z-Space'],
        [15, 22, '00:15 – 00:22 · Demonstração Mecânica'],
        [22, 29, '00:22 – 00:29 · Validade & Limite'],
        [29, 35, '00:29 – 00:35 · Fechamento Diegético DM'],
      ] as const;

      const copyDrafts: CopySceneDraft[] = brackets.map(([s, e, phase], idx) => {
        const item = raw.scenes[idx] ?? raw.scenes[raw.scenes.length - 1];
        let words = (item?.captionLine ?? 'Analise a regra com DADOS')
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        if (state.retryCount > 0 && words.length > 6) {
          words = words.slice(0, 6);
        }
        let hl = (idx === 5 ? state.request.ctaKeyword : item?.highlightWord ?? '').trim();
        const hasMatch = words.some(
          (w) =>
            w.replace(/[.,?!:;]/g, '').toLowerCase() ===
            hl.replace(/[.,?!:;]/g, '').toLowerCase()
        );
        if (!hl || !hasMatch) {
          if (idx === 5) {
            words = ['Comente', state.request.ctaKeyword, 'e', 'receba', 'o', 'kit'];
            hl = state.request.ctaKeyword;
          } else {
            hl = words[words.length - 1] ?? 'DADOS';
          }
        }

        return {
          sceneNumber: idx + 1,
          phaseLabel: phase,
          startSec: s,
          endSec: e,
          narrationText: item?.narrationText ?? '',
          captionWords: words,
          highlightWord: hl,
          strikeOutText: idx === 1 ? item?.strikeOutMyth || 'MITO DE VAREJO DESCARTADO' : undefined,
        };
      });

      const trace = buildCompleteTrace(
        'copywriter_agent',
        t0,
        `6 blocos Karaokê 4-estados redigidos (${state.retryCount > 0 ? 'pós-reparo' : '1ª passagem'}).`,
        undefined,
        state.retryCount > 0 ? 'recovered' : 'completed'
      );
      return { copyDrafts, traceEvents: [trace] };
    })
    .addNode('quality_gate', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart('quality_gate', 'Auditando Manual §1.3 (termos proibidos) e limite de 7 palavras');

      const issues: string[] = [];
      if (state.copyDrafts.length !== 6) {
        issues.push(`Esperadas 6 cenas, recebidas ${state.copyDrafts.length}.`);
      }

      const bannedPhrases = [
        'segredo revelado',
        'estratégia infalível',
        'dinheiro fácil',
        'lucro garantido',
        '100% de acerto',
      ];

      for (const sc of state.copyDrafts) {
        if (sc.captionWords.length > 7) {
          issues.push(
            `Cena ${sc.sceneNumber} excedeu o teto com ${sc.captionWords.length} palavras no Karaokê (máx: 7).`
          );
        }
        if (!sc.highlightWord.trim()) {
          issues.push(`Cena ${sc.sceneNumber} sem highlightWord para o seletor cobre.`);
        }
        const low = sc.narrationText.toLowerCase();
        for (const banned of bannedPhrases) {
          if (low.includes(banned)) {
            issues.push(`Cena ${sc.sceneNumber} violou regra de tom de voz ("${banned}").`);
          }
        }
      }

      const summary =
        issues.length === 0
          ? 'Quality Gate aprovado: <= 7 palavras/bloco, 1 seletor cobre travado e zero promessas fáceis.'
          : `Violação detectada (${issues.length}): ${issues[0]}`;

      const trace = buildCompleteTrace('quality_gate', t0, summary);
      return { validationIssues: issues, traceEvents: [trace] };
    })
    .addNode('error_handler', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart('error_handler', 'Injetando patch corretivo e retornando ao Copywriter');

      const nextRetry = state.retryCount + 1;
      const diag = state.validationIssues.join(' | ');
      const incident: ErrorIncident = {
        id: `inc-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        failedNode: 'copywriter_agent',
        errorCode: 'COBRE_MANUAL_GUARDRAIL_TRIGGERED',
        diagnosticMessage: diag,
        recoveryAction: 'Poda para <= 6 palavras por cena + remoção de termos de promessa financeira.',
        retryAttempt: nextRetry,
        resolved: true,
      };

      emit({ type: 'node_error_recovered', incident });

      const trace = buildCompleteTrace(
        'error_handler',
        t0,
        `Incidente recuperado (#${nextRetry}). Reexecutando copywriter_agent.`,
        undefined,
        'recovered'
      );

      return {
        retryCount: nextRetry,
        repairDirective: `Corrija: ${diag}. Use no máximo 6 palavras em captionLine e linguagem estritamente técnica.`,
        validationIssues: [],
        errorIncidents: [incident],
        traceEvents: [trace],
      };
    })
    .addNode('visual_director_agent', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart('visual_director_agent', 'Gerando velas #F2F2ED/#383D47, Odômetro e Objeto-Âncora');

      const raw = await generateStructuredJson<{
        visuals: Array<{
          visualDescription: string;
          odometerFrom?: number;
          odometerTo?: number;
          odometerUnit?: string;
          anchorStatusBadge: string;
          anchorSticker: string;
          candles: CandleBar[];
          levelPrice: number;
          levelLabel: string;
        }>;
      }>({
        systemInstruction: `Você é o Diretor Visual "Laboratório Cobre" (zero verde ou vermelho; velas alta #F2F2ED, baixa #383D47, gatilho #C4956A).
Para as 6 cenas gere:
- 4 candles OHLC coerentes com "${state.request.assetLabel}".
- Na Cena 3, defina números concretos para o Odômetro (odometerFrom -> odometerTo e odometerUnit).
- anchorStatusBadge curto em caixa alta mostrando a evolução do Objeto-Âncora Z3.`,
        prompt: `Roteiro: ${JSON.stringify(state.copyDrafts)} | Ativo: ${state.request.assetLabel}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            visuals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  visualDescription: { type: Type.STRING },
                  odometerFrom: { type: Type.INTEGER },
                  odometerTo: { type: Type.INTEGER },
                  odometerUnit: { type: Type.STRING },
                  anchorStatusBadge: { type: Type.STRING },
                  anchorSticker: { type: Type.STRING },
                  candles: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        timeLabel: { type: Type.STRING },
                        open: { type: Type.NUMBER },
                        high: { type: Type.NUMBER },
                        low: { type: Type.NUMBER },
                        close: { type: Type.NUMBER },
                        isFocus: { type: Type.BOOLEAN },
                      },
                      required: ['timeLabel', 'open', 'high', 'low', 'close', 'isFocus'],
                    },
                  },
                  levelPrice: { type: Type.NUMBER },
                  levelLabel: { type: Type.STRING },
                },
                required: [
                  'visualDescription',
                  'anchorStatusBadge',
                  'anchorSticker',
                  'candles',
                  'levelPrice',
                  'levelLabel',
                ],
              },
            },
          },
          required: ['visuals'],
        },
      });

      const rigSequence: SceneRigType[] = [
        'candlestick_fifo_hook',
        'trim_strike_belief',
        'odometer_queue_roll',
        'whip_dof_sweep_chart',
        'validity_matrix_dual',
        'diegetic_comment_dm_rig',
      ];

      let repairedAny = false;
      const accStickers: string[] = [];

      const scenes: ReelScene[] = state.copyDrafts.map((copy, idx) => {
        const vis = raw.visuals[idx] ?? raw.visuals[0];
        let cList = vis?.candles?.length
          ? vis.candles
          : [
              { timeLabel: '09:30', open: 5985, high: 5987, low: 5984, close: 5986, isFocus: false },
              { timeLabel: '09:31', open: 5986, high: 5986.5, low: 5983.5, close: 5984.5, isFocus: true },
              { timeLabel: '09:32', open: 5984.5, high: 5988, low: 5984, close: 5987.5, isFocus: false },
            ];

        if (state.request.simulateFaultOnNode === 'visual_director_agent' && idx === 0) {
          cList = cList.map((c, i) => (i === 0 ? { ...c, high: c.low - 3, low: c.high + 3 } : c));
        }

        const { normalized, repaired } = normalizeCandles(cList);
        if (repaired) repairedAny = true;

        const sticker = (vis?.anchorSticker || `PASSO ${idx + 1}`).toUpperCase().slice(0, 12);
        if (!accStickers.includes(sticker) && accStickers.length < 3) {
          accStickers.push(sticker);
        }

        const minLow = Math.min(...normalized.map((c) => c.low));
        const maxHigh = Math.max(...normalized.map((c) => c.high));
        const fallbackLevel = Number(((minLow + maxHigh) / 2).toFixed(2));
        const lvPrice =
          vis?.levelPrice >= minLow - 5 && vis?.levelPrice <= maxHigh + 5
            ? Number(vis.levelPrice.toFixed(2))
            : fallbackLevel;

        return {
          ...copy,
          breathPauseAfterSec: 0.2,
          rigType: rigSequence[idx],
          transitionIn: 'cut_clean_anchor',
          lensBlurStartPx: 0,
          particleBridgeActive: idx >= 1 && idx <= 4,
          anchorState: {
            xPct: 50,
            yPct: idx === 5 ? 28 : 77,
            scale: idx === 5 ? 0.92 : 1,
            statusBadge: (vis?.anchorStatusBadge || 'VALIDADO').toUpperCase().slice(0, 22),
            attachedStickers: [...accStickers],
          },
          microEvents: [],
          odometerFrom: idx === 2 ? vis?.odometerFrom ?? 500 : undefined,
          odometerTo: idx === 2 ? vis?.odometerTo ?? 180 : undefined,
          odometerUnit: idx === 2 ? vis?.odometerUnit ?? 'UNIDADES NA AMOSTRA' : undefined,
          dmDeliverableBullets:
            idx === 5 ? state.masterPlan?.dmPreviewTopics : undefined,
          visualDescription: vis?.visualDescription ?? 'Palco escuro #1A1D21.',
          credibilityStamp: (idx === 5
            ? 'ILUSTRATIVO'
            : state.request.credibilityStamp) as CredibilityStamp,
          candles: normalized,
          levels: [
            {
              price: lvPrice,
              label: (vis?.levelLabel || `GATILHO · ${lvPrice}`).toUpperCase().slice(0, 24),
              style: idx === 3 ? 'solid' : 'dashed',
            },
          ],
        };
      });

      const localIncidents: ErrorIncident[] = [];
      if (repairedAny) {
        const inc: ErrorIncident = {
          id: `inc-ohlc-${Date.now()}`,
          timestampIso: new Date().toISOString(),
          failedNode: 'visual_director_agent',
          errorCode: 'OHLC_ENVELOPE_NORMALIZED',
          diagnosticMessage: 'Inversão High/Low detectada nos candles gerados.',
          recoveryAction: 'Recálculo automático de envelope OHLC aplicado.',
          retryAttempt: 1,
          resolved: true,
        };
        localIncidents.push(inc);
        emit({ type: 'node_error_recovered', incident: inc });
      }

      const trace = buildCompleteTrace(
        'visual_director_agent',
        t0,
        `Palco institucional (#F2F2ED/#383D47) e Objeto-Âncora Z3 configurados.`,
        { scenes },
        repairedAny ? 'recovered' : 'completed'
      );
      return { scenes, errorIncidents: localIncidents, traceEvents: [trace] };
    })
    .addNode('motion_compositor_agent', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart(
        'motion_compositor_agent',
        'Coreografando 6 transições cinéticas J-Cut, Lens Blur 48px, Pre-Tension e beats <= 0,85s'
      );

      const transitions: TransitionType[] = [
        'snap_zoom_cold_open',
        'whip_pan_vertical_dof',
        'zoom_zspace_odometer',
        'whip_pan_lateral_laser',
        'shutter_flash_dissolve',
        'ui_rig_perspective_dock',
      ];
      const blurs = [28, 42, 46, 48, 38, 34];

      const composedScenes: ReelScene[] = state.scenes.map((sc, idx) => {
        const dur = sc.endSec - sc.startSec;
        const beats: MicroEventBeat[] = [
          {
            offsetSec: 0.0,
            label: transitions[idx],
            visualAction:
              idx === 0
                ? `Cold Open Snap-Zoom (1.26x -> 1.0x) + impacto sub + mira cobre`
                : `Transição J-Cut ${transitions[idx]} (Lens Blur ${blurs[idx]}px -> 0px + feixe cobre c/ Z3 nítido)`,
          },
        ];
        let cursor = 0.75;
        let beatNum = 1;
        while (cursor < dur - 0.22) {
          beats.push({
            offsetSec: Number(cursor.toFixed(2)),
            label:
              beatNum === 1
                ? `Clamp [${sc.highlightWord}]`
                : idx === 5
                  ? 'UI Rig Beat'
                  : `Kinetic Beat #${beatNum}`,
            visualAction:
              beatNum === 1
                ? `Pinça de 4 alças cobre trava em [${sc.highlightWord}] com overshoot elástico`
                : idx === 5
                  ? 'Typewriter tátil + cursor Bezier + abertura elástica do Card DM'
                  : 'Pulso de microestrutura em Z1 + atualização de selo em Z3 + antecipação J-cut',
          });
          cursor += 0.85;
          beatNum += 1;
        }

        return {
          ...sc,
          transitionIn: transitions[idx],
          lensBlurStartPx: blurs[idx],
          microEvents: beats,
        };
      });

      const trace = buildCompleteTrace(
        'motion_compositor_agent',
        t0,
        'Coreografia cinética Z0–Z4 compilada: 6 transições distintas, J-cuts e beats <= 0,85s.',
        { scenes: composedScenes }
      );
      return { scenes: composedScenes, traceEvents: [trace] };
    })
    .addNode('sfx_specialist_agent', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart(
        'sfx_specialist_agent',
        'Cravando 17 SFX broadcast (J-Cut em CADA transição + Clamp em cada palavra-chave + Foley)'
      );

      const computeKeywordSnapSec = (sc: ReelScene): number => {
        const dur = Math.max(0.8, sc.endSec - sc.startSec - sc.breathPauseAfterSec);
        const words = sc.captionWords.length ? sc.captionWords : [sc.highlightWord];
        const cleanHl = sc.highlightWord.replace(/[.,?!:;]/g, '').toLowerCase();
        const foundIdx = words.findIndex(
          (w) => w.replace(/[.,?!:;]/g, '').toLowerCase() === cleanHl
        );
        const idx = foundIdx >= 0 ? foundIdx : words.length - 1;
        const ratio = (idx + 0.12) / Math.max(1, words.length);
        return Number((sc.startSec + Math.min(dur - 0.08, Math.max(0.2, dur * ratio))).toFixed(2));
      };

      const transitionCues: SfxCue[] = [
        {
          id: 'sfx-tr-01',
          sceneNumber: 1,
          triggerSec: 0.02,
          sfxType: 'impact_cold_open',
          label: 'Cold Open Sub-Impact + Shutter Lock',
          acousticProfile: 'Membrana 112→36 Hz + trava óptica 3.1 kHz + pressão de ar',
          levelDb: -12,
          purpose: 'Impacto físico imediato no frame 00:00 do Hook',
        },
        {
          id: 'sfx-tr-02',
          sceneNumber: 2,
          triggerSec: 2.96,
          sfxType: 'whip_whoosh_dof',
          label: 'J-Cut Whip-Pan Vertical → Cena 2',
          acousticProfile: 'Sub-punch 92 Hz + varredura rosa 140→1480 Hz + clique de foco',
          levelDb: -13,
          purpose: 'Antecipar em 40ms e impulsionar o Whip-Pan vertical com Lens Blur 42px',
        },
        {
          id: 'sfx-tr-03',
          sceneNumber: 3,
          triggerSec: 7.96,
          sfxType: 'zoom_zspace_punch',
          label: 'J-Cut Hyper-Zoom Z-Space → Odômetro',
          acousticProfile: 'Vácuo Doppler 220→2350 Hz + sub-impacto 128→40 Hz',
          levelDb: -12,
          purpose: 'Atravessar o gráfico em eixo Z direto para o cofre do Odômetro',
        },
        {
          id: 'sfx-tr-04',
          sceneNumber: 4,
          triggerSec: 14.96,
          sfxType: 'whip_whoosh_dof',
          label: 'J-Cut Whip Lateral Laser → Cena 4',
          acousticProfile: 'Deslocamento aerodinâmico lateral + trava de lente 48px',
          levelDb: -13,
          purpose: 'Costurar o corte lateral rasgando a linha cobre de +1 tick',
        },
        {
          id: 'sfx-tr-05',
          sceneNumber: 5,
          triggerSec: 21.96,
          sfxType: 'shutter_flash_cut',
          label: 'J-Cut Obturador Duplo Leica → Matriz',
          acousticProfile: 'Dupla cortina mecânica 3.4/2.6 kHz + sub-thump 105 Hz',
          levelDb: -13,
          purpose: 'Corte óptico seco abrindo a Matriz de Validade com overshoot',
        },
        {
          id: 'sfx-tr-06',
          sceneNumber: 6,
          triggerSec: 28.96,
          sfxType: 'ui_dock_transition',
          label: 'J-Cut Dock Magnético → Fechamento DM',
          acousticProfile: 'Slide pneumático filtrado + trava magnética Z3 em 96 Hz',
          levelDb: -13,
          purpose: 'Ancorar o card Z3 no topo e erguer o Rig Diegético de Comentário/DM',
        },
      ];

      const clampCues: SfxCue[] = state.scenes.map((sc, idx) => ({
        id: `sfx-clamp-0${idx + 1}`,
        sceneNumber: sc.sceneNumber,
        triggerSec: computeKeywordSnapSec(sc),
        sfxType: 'ui_box_snap' as SfxType,
        label: `Clamp Seletor Cobre [${sc.highlightWord}]`,
        acousticProfile: 'Pinça metálica dupla 2.9/3.8 kHz + micro-corpo 95 Hz',
        levelDb: -14,
        purpose: `Travar as alças cobre na palavra-chave "${sc.highlightWord}" (Cena ${sc.sceneNumber})`,
      }));

      const rigFoleyCues: SfxCue[] = [
        {
          id: 'sfx-rig-01',
          sceneNumber: 2,
          triggerSec: 3.72,
          sfxType: 'trim_scratch',
          label: 'Risco Carbono Trim-Paths no Mito',
          acousticProfile: 'Traço tátil de pena técnica em ruído rosa 1.85→4.3 kHz',
          levelDb: -13,
          purpose: 'Riscar fisicamente a crença superficial de varejo',
        },
        {
          id: 'sfx-rig-02',
          sceneNumber: 3,
          triggerSec: 8.38,
          sfxType: 'odometer_roll',
          label: 'Cascata 10-Cliques Split-Flap Odômetro',
          acousticProfile: '10 pulsos mecânicos em desaceleração + trava grave final',
          levelDb: -13,
          purpose: 'Materializar a queda real dos lotes na fila FIFO',
        },
        {
          id: 'sfx-rig-03',
          sceneNumber: 4,
          triggerSec: 16.45,
          sfxType: 'stamp_thud',
          label: 'Impacto Selo +1 Tick no Objeto-Âncora Z3',
          acousticProfile: 'Selo de borracha/metal 122→42 Hz + contato 1.95 kHz',
          levelDb: -13,
          purpose: 'Cravar validação de nível limpo no Objeto-Âncora nítido',
        },
        {
          id: 'sfx-rig-04',
          sceneNumber: 6,
          triggerSec: 29.32,
          sfxType: 'key_typewriter',
          label: `Keycaps Táteis "${state.request.ctaKeyword}"`,
          acousticProfile: '4 switches mecânicos lubrificados (thock 240 Hz + stem 2.8 kHz)',
          levelDb: -14,
          purpose: 'Digitação diegética realista no campo de comentário',
        },
        {
          id: 'sfx-rig-05',
          sceneNumber: 6,
          triggerSec: 31.05,
          sfxType: 'cursor_click_dm',
          label: 'Clique Microswitch + Pop Card DM',
          acousticProfile: 'Clique duplo 3.4/2.5 kHz + pop de abertura 125→265 Hz',
          levelDb: -12,
          purpose: 'Disparar abertura elástica do cartão com os 3 tópicos da DM',
        },
      ];

      const cues = [...transitionCues, ...clampCues, ...rigFoleyCues].sort(
        (a, b) => a.triggerSec - b.triggerSec
      );

      const trace = buildCompleteTrace(
        'sfx_specialist_agent',
        t0,
        `${cues.length} cues broadcast sincronizados (6 J-cuts de transição + 6 clamps cobre + 5 rigs).`,
        { sfxCues: cues }
      );
      return { sfxCues: cues, traceEvents: [trace] };
    })
    .addNode('narrator_agent', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart('narrator_agent', 'Formatando locução dry & breath-cuts (0,20s) nas transições');

      const reelFullTranscript = state.scenes.map((s) => s.narrationText.trim()).join(' ');
      const raw = await generateStructuredJson<{
        agentBriefingTranscript: string;
        estimatedWpm: number;
      }>({
        systemInstruction:
          'Escreva agentBriefingTranscript (45 a 60 palavras em português brasileiro) onde o Orquestrador relata como os 6 subplanos e as 5 camadas Z-Space foram montados para este tema.',
        prompt: `Tema: "${state.request.theme}" | Âncora Z3: ${state.masterPlan?.persistentAnchor.title}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            agentBriefingTranscript: { type: Type.STRING },
            estimatedWpm: { type: Type.INTEGER },
          },
          required: ['agentBriefingTranscript', 'estimatedWpm'],
        },
      });

      const narration: NarrationPlan = {
        voiceName: state.request.voiceName,
        vocalStyleDirective:
          'Locução dry & compressed na frente, operador sistemático em português brasileiro, sem eco de sala, pausas limpas de 0,20s nas trocas.',
        reelFullTranscript,
        agentBriefingTranscript: raw.agentBriefingTranscript,
        estimatedWpm: Math.min(170, Math.max(130, raw.estimatedWpm || 148)),
        breathCutTimestampsSec: [3.0, 8.0, 15.0, 22.0, 29.0],
      };

      const trace = buildCompleteTrace(
        'narrator_agent',
        t0,
        `Locução dry (${narration.voiceName}) + 5 breath-cuts sincronizados às trocas Z1.`,
        { narration }
      );
      return { narration, traceEvents: [trace] };
    })
    .addNode('editor_agent', async (state: SquadGraphState) => {
      const t0 = Date.now();
      notifyStart('editor_agent', 'Consolidando Master 1080x1920 60fps em 7 pistas (Z0–Z4 + A1/A2)');

      const s1 = state.scenes[0];
      const half = Math.ceil((s1?.captionWords.length ?? 4) / 2);
      const line1 = (s1?.captionWords.slice(0, half) ?? []).join(' ');
      const line2 = (s1?.captionWords.slice(half) ?? []).join(' ');

      const zLayerBlocks: ZLayerTrackBlock[] = [
        {
          id: 'z4-main',
          layer: 'Z4_HUD_KARAOKÊ_WATERMARK',
          label: `HUD [${state.request.brandName} | ${state.request.credibilityStamp}] + Karaokê 4-Estados + Watermark Anti-Crop`,
          startSec: 0,
          endSec: 35,
          detail: 'Deriva diagonal 00s->35s + 6 caixas cobre travadas',
        },
        {
          id: 'z3-main',
          layer: 'Z3_ANCORA_NITIDA',
          label: `Âncora Nítida: ${state.masterPlan?.persistentAnchor.title ?? 'ORDEM Z3'}`,
          startSec: 0.3,
          endSec: 35,
          detail: 'Zero blur durante todos os Whip Pans',
        },
        {
          id: 'z2-main',
          layer: 'Z2_PARTICLE_BRIDGE',
          label: 'Partículas Carry-Over entre Cortes',
          startSec: 2.8,
          endSec: 29.2,
          detail: 'Costura visual em 3s, 8s, 15s e 22s',
        },
        ...state.scenes.map((sc) => ({
          id: `z1-c${sc.sceneNumber}`,
          layer: 'Z1_PALCO_LENS_BLUR' as const,
          label: `C${sc.sceneNumber}: [${sc.highlightWord}]`,
          startSec: sc.startSec,
          endSec: sc.endSec,
          detail: `${sc.transitionIn} · ${sc.rigType} · DOF ${sc.lensBlurStartPx}px`,
        })),
        {
          id: 'z0-main',
          layer: 'Z0_GRID_FIXO',
          label: 'Fundo #090B0D + Micro-Grade 28px + Régua X=32',
          startSec: 0,
          endSec: 35,
          detail: 'Regra cromática 90/8/2',
        },
        {
          id: 'a1-main',
          layer: 'A1_VOZ_DRY_BREATHCUTS',
          label: `Voz Dry (${state.request.voiceName} · 24kHz WAV)`,
          startSec: 0,
          endSec: 34.7,
          detail: '5 breath-cuts em 3s, 8s, 15s, 22s, 29s',
        },
        {
          id: 'a2-main',
          layer: 'A2_SFX_FOLEY_UI',
          label: `${state.sfxCues.length} Gatilhos Broadcast (J-Cuts + Clamps + Foley)`,
          startSec: 0.02,
          endSec: 32.5,
          detail: 'SFX de transição em cada corte + zero música competitiva',
        },
      ];

      const editing: EditingDeliverable = {
        resolution: '1080x1920',
        fps: 60,
        totalDurationSec: 35,
        speedGraphCurve: 'cubic-bezier(0.16, 1, 0.3, 1)',
        maxStaticFrameGapSec: 1.3,
        watermarkWaypoints: [
          { sec: 0, xPct: 18, yPct: 14 },
          { sec: 12, xPct: 76, yPct: 36 },
          { sec: 22, xPct: 32, yPct: 58 },
          { sec: 35, xPct: 68, yPct: 78 },
        ],
        identityPromptReady: OFFICIAL_PROMPTS.identityMaster
          .replaceAll('{{MARCA}}', state.request.brandName)
          .replaceAll('{{SELO}}', state.request.credibilityStamp),
        coverPromptReady: OFFICIAL_PROMPTS.cover916
          .replaceAll('{{MARCA}}', state.request.brandName)
          .replaceAll('{{SELO}}', state.request.credibilityStamp)
          .replaceAll('{{ATIVO}}', state.request.assetLabel)
          .replaceAll('{{LINHA_1}}', line1)
          .replaceAll('{{LINHA_2}}', line2)
          .replaceAll('{{PALAVRA_CHAVE}}', s1?.highlightWord ?? ''),
        scriptDecupagemPromptReady: OFFICIAL_PROMPTS.scriptDecupagem
          .replaceAll('{{MARCA}}', state.request.brandName)
          .replaceAll('{{TEMA}}', state.request.theme)
          .replaceAll('{{SELO}}', state.request.credibilityStamp)
          .replaceAll('{{ATIVO}}', state.request.assetLabel)
          .replaceAll('{{CTA_PALAVRA}}', state.request.ctaKeyword)
          .replaceAll('{{CTA_RECURSO}}', state.request.ctaResource),
        zLayerBlocks,
        exportChecklist: [
          'Proporção cromática 90% Escuros / 8% Off-White / 2% Cobre validada',
          '5 camadas Z-Space ativas com Objeto-Âncora Z3 100% livre de blur',
          'Legendas operando nos 4 estados + Seletor Cobre travado',
          'Cadência de micro-eventos <= 1,3s e curva cubic-bezier(0.16, 1, 0.3, 1)',
          `Fechamento diegético com Typewriter "${state.request.ctaKeyword}" + Card DM de 3 tópicos`,
        ],
      };

      const trace = buildCompleteTrace(
        'editor_agent',
        t0,
        `Master Z-Space 1080x1920 60fps finalizada (${zLayerBlocks.length} blocos).`,
        { editing }
      );
      return { editing, traceEvents: [trace] };
    })
    .addEdge(START, 'orchestrator_init')
    .addEdge('orchestrator_init', 'master_planner')
    .addEdge('master_planner', 'subplan_decomposer')
    .addEdge('subplan_decomposer', 'agent_factory')
    .addEdge('agent_factory', 'copywriter_agent')
    .addEdge('copywriter_agent', 'quality_gate')
    .addConditionalEdges(
      'quality_gate',
      (state: SquadGraphState) => {
        if (state.validationIssues.length > 0 && state.retryCount < 2) {
          return 'repair';
        }
        return 'proceed';
      },
      {
        repair: 'error_handler',
        proceed: 'visual_director_agent',
      }
    )
    .addEdge('error_handler', 'copywriter_agent')
    .addEdge('visual_director_agent', 'motion_compositor_agent')
    .addEdge('motion_compositor_agent', 'sfx_specialist_agent')
    .addEdge('sfx_specialist_agent', 'narrator_agent')
    .addEdge('narrator_agent', 'editor_agent')
    .addEdge('editor_agent', END);

  const compiled = graph.compile();
  const finalState = await compiled.invoke({ request });

  if (!finalState.masterPlan || !finalState.narration || !finalState.editing) {
    throw new Error('O grafo encerrou sem consolidar a master Z-Space.');
  }

  const result: ProductionRunResult = {
    runId: `cobre-${Date.now().toString(36)}`,
    createdAtIso: new Date().toISOString(),
    request,
    masterPlan: finalState.masterPlan,
    subPlans: finalState.subPlans,
    synthesizedAgents: finalState.synthesizedAgents,
    scenes: finalState.scenes,
    sfxCues: finalState.sfxCues,
    narration: finalState.narration,
    editing: finalState.editing,
    errorIncidents: finalState.errorIncidents,
    traceEvents: finalState.traceEvents,
  };

  emit({ type: 'run_complete', result });
  return result;
}
