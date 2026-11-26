import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, Play } from 'lucide-react';
import { AudiovisualTimelineView } from './components/AudiovisualTimelineView.tsx';
import { CobreManualSpecView } from './components/CobreManualSpecView.tsx';
import { LangGraphCanvas } from './components/LangGraphCanvas.tsx';
import { PythonEngineExplorerView } from './components/PythonEngineExplorerView.tsx';
import { ReelPlayer916 } from './components/ReelPlayer916.tsx';
import { SubplansAndAgentsView } from './components/SubplansAndAgentsView.tsx';
import {
  EDITORIAL_PILLARS,
  GRAPH_TOPOLOGY_NODES,
  INITIAL_SHOWCASE_RUN,
} from './data/identities.ts';
import type {
  BoundingBoxHandleStyle,
  CredibilityStamp,
  EditorialPillarId,
  EditorialPillarSpec,
  LangGraphNodeId,
  NodeRunStatus,
  ProductionRequestInput,
  ProductionRunResult,
  StreamPacket,
} from './types/production.ts';

type WorkspaceTab = 'graph' | 'python' | 'subplans' | 'audiovisual' | 'manual';

function base64WavToObjectUrl(base64: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

function buildInitialStatusesFromRun(
  run: ProductionRunResult
): Record<LangGraphNodeId, NodeRunStatus> {
  const map = {} as Record<LangGraphNodeId, NodeRunStatus>;
  for (const n of GRAPH_TOPOLOGY_NODES) {
    map[n.id] = 'idle';
  }
  for (const ev of run.traceEvents) {
    map[ev.nodeId] = ev.status;
  }
  return map;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('graph');
  const [currentRun, setCurrentRun] = useState<ProductionRunResult>(INITIAL_SHOWCASE_RUN);
  const [nodeStatuses, setNodeStatuses] = useState<Record<LangGraphNodeId, NodeRunStatus>>(() =>
    buildInitialStatusesFromRun(INITIAL_SHOWCASE_RUN)
  );
  const [selectedNodeId, setSelectedNodeId] = useState<LangGraphNodeId>(
    'motion_compositor_agent'
  );
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);

  // Studio parameters locked to fixed Laboratório Cobre identity
  const [theme, setTheme] = useState<string>(INITIAL_SHOWCASE_RUN.request.theme);
  const [brandName, setBrandName] = useState<string>(INITIAL_SHOWCASE_RUN.request.brandName);
  const [assetLabel, setAssetLabel] = useState<string>(INITIAL_SHOWCASE_RUN.request.assetLabel);
  const [pillarId, setPillarId] = useState<EditorialPillarId>(
    INITIAL_SHOWCASE_RUN.request.pillarId
  );
  const [credibilityStamp, setCredibilityStamp] = useState<CredibilityStamp>(
    INITIAL_SHOWCASE_RUN.request.credibilityStamp
  );
  const [handleStyle, setHandleStyle] = useState<BoundingBoxHandleStyle>(
    INITIAL_SHOWCASE_RUN.request.handleStyle
  );
  const [voiceName, setVoiceName] = useState<'Kore' | 'Charon' | 'Fenrir' | 'Zephyr'>(
    INITIAL_SHOWCASE_RUN.request.voiceName
  );
  const [ctaKeyword, setCtaKeyword] = useState<string>(INITIAL_SHOWCASE_RUN.request.ctaKeyword);
  const [ctaResource, setCtaResource] = useState<string>(
    INITIAL_SHOWCASE_RUN.request.ctaResource
  );
  const [simulateFaultOnNode, setSimulateFaultOnNode] = useState<
    'none' | 'copywriter_agent' | 'visual_director_agent'
  >('none');

  // Streaming state
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [liveStatusMessage, setLiveStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // TTS synthesized audio URLs
  const [reelAudioUrl, setReelAudioUrl] = useState<string | null>(null);
  const [isSynthesizingReelVoice, setIsSynthesizingReelVoice] = useState<boolean>(false);
  const [squadBriefingAudioUrl, setSquadBriefingAudioUrl] = useState<string | null>(null);
  const [isSynthesizingBriefing, setIsSynthesizingBriefing] = useState<boolean>(false);
  const [sceneAudioUrls, setSceneAudioUrls] = useState<Record<number, string>>({});
  const [synthesizingSceneNum, setSynthesizingSceneNum] = useState<number | null>(null);

  const selectedPillarSpec = useMemo(
    () => EDITORIAL_PILLARS.find((p) => p.id === pillarId) ?? EDITORIAL_PILLARS[0],
    [pillarId]
  );

  // Live sync visual controls (handleStyle, stamp, brand, asset, pillar) into the 9:16 monitor immediately
  const handleSelectPillar = (nextPillarId: EditorialPillarId) => {
    const spec = EDITORIAL_PILLARS.find((p) => p.id === nextPillarId) ?? EDITORIAL_PILLARS[0];
    setPillarId(nextPillarId);
    setCtaKeyword(spec.defaultKeyword);
    setCtaResource(spec.defaultResource);
    setCurrentRun((prev) => ({
      ...prev,
      request: {
        ...prev.request,
        pillarId: nextPillarId,
        ctaKeyword: spec.defaultKeyword,
        ctaResource: spec.defaultResource,
      },
    }));
  };

  const handleSelectHandleStyle = (nextStyle: BoundingBoxHandleStyle) => {
    setHandleStyle(nextStyle);
    setCurrentRun((prev) => ({
      ...prev,
      request: {
        ...prev.request,
        handleStyle: nextStyle,
      },
    }));
  };

  const handleSelectStamp = (nextStamp: CredibilityStamp) => {
    setCredibilityStamp(nextStamp);
    setCurrentRun((prev) => ({
      ...prev,
      request: {
        ...prev.request,
        credibilityStamp: nextStamp,
      },
      scenes: prev.scenes.map((sc) => ({
        ...sc,
        credibilityStamp: nextStamp,
      })),
    }));
  };

  const handleApplyPillarTheme = (pillar: EditorialPillarSpec, themeText: string) => {
    setPillarId(pillar.id);
    setTheme(themeText);
    setCtaKeyword(pillar.defaultKeyword);
    setCtaResource(pillar.defaultResource);
    setCurrentRun((prev) => ({
      ...prev,
      request: {
        ...prev.request,
        pillarId: pillar.id,
        ctaKeyword: pillar.defaultKeyword,
        ctaResource: pillar.defaultResource,
      },
    }));
  };

  // Revoke object URLs on cleanup
  useEffect(() => {
    return () => {
      if (reelAudioUrl) URL.revokeObjectURL(reelAudioUrl);
      if (squadBriefingAudioUrl) URL.revokeObjectURL(squadBriefingAudioUrl);
      Object.values(sceneAudioUrls).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [reelAudioUrl, squadBriefingAudioUrl, sceneAudioUrls]);

  const handleRunSquad = useCallback(async () => {
    if (isStreaming) return;
    if (!theme.trim()) {
      setErrorMessage('Informe uma tese ou pergunta técnica de trading antes de rodar o squad.');
      return;
    }

    setIsStreaming(true);
    setErrorMessage(null);
    setLiveStatusMessage('Inicializando StateGraph de 12 nós (Laboratório Cobre Z-Space)...');
    setActiveSceneIndex(0);

    setReelAudioUrl(null);
    setSquadBriefingAudioUrl(null);
    setSceneAudioUrls({});

    const freshStatuses = {} as Record<LangGraphNodeId, NodeRunStatus>;
    for (const n of GRAPH_TOPOLOGY_NODES) {
      freshStatuses[n.id] = 'idle';
    }
    setNodeStatuses(freshStatuses);

    const payload: ProductionRequestInput = {
      theme: theme.trim(),
      brandName: brandName.trim() || 'COBRE.LAB',
      assetLabel: assetLabel.trim() || 'ES · 1M',
      pillarId,
      credibilityStamp,
      handleStyle,
      voiceName,
      ctaKeyword: ctaKeyword.trim().toUpperCase() || 'FILA',
      ctaResource: ctaResource.trim() || 'Ficha Técnica de Fila FIFO & Execução Limite',
      simulateFaultOnNode,
    };

    setCurrentRun((prev) => ({
      ...prev,
      request: payload,
      errorIncidents: [],
      traceEvents: [],
    }));

    try {
      const response = await fetch('/api/langgraph/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok || !response.body) {
        const errJson = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || `Erro HTTP ${response.status} ao iniciar o grafo.`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';

        for (const rawEvent of chunks) {
          const line = rawEvent.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;

          const packet = JSON.parse(line.slice(6)) as StreamPacket;

          if (packet.type === 'node_start') {
            setSelectedNodeId(packet.nodeId);
            setLiveStatusMessage(packet.label);
            setNodeStatuses((prev) => ({
              ...prev,
              [packet.nodeId]: 'running',
            }));
          } else if (packet.type === 'node_complete') {
            setNodeStatuses((prev) => ({
              ...prev,
              [packet.nodeId]:
                prev[packet.nodeId] === 'recovered' ? 'recovered' : 'completed',
            }));
            setCurrentRun((prev) => ({
              ...prev,
              ...(packet.partial ?? {}),
              traceEvents: [
                ...prev.traceEvents,
                {
                  stepIndex: prev.traceEvents.length + 1,
                  nodeId: packet.nodeId,
                  status: 'completed',
                  durationMs: packet.durationMs,
                  summary: packet.summary,
                  timestampIso: packet.timestampIso,
                },
              ],
            }));
          } else if (packet.type === 'node_error_recovered') {
            setNodeStatuses((prev) => ({
              ...prev,
              error_handler: 'recovered',
              [packet.incident.failedNode]: 'recovered',
            }));
            setCurrentRun((prev) => ({
              ...prev,
              errorIncidents: [...prev.errorIncidents, packet.incident],
            }));
          } else if (packet.type === 'run_complete') {
            setCurrentRun(packet.result);
            setNodeStatuses(buildInitialStatusesFromRun(packet.result));
            setLiveStatusMessage('Master Z-Space 1080x1920 @ 60fps concluído pelo Squad LangGraph.');
          } else if (packet.type === 'fatal_error') {
            setErrorMessage(packet.message);
          }
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Falha inesperada na comunicação com o servidor.'
      );
    } finally {
      setIsStreaming(false);
    }
  }, [
    isStreaming,
    theme,
    brandName,
    assetLabel,
    pillarId,
    credibilityStamp,
    handleStyle,
    voiceName,
    ctaKeyword,
    ctaResource,
    simulateFaultOnNode,
  ]);

  const synthesizeTtsAudio = async (text: string): Promise<string> => {
    const res = await fetch('/api/tts/synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voiceName: currentRun.narration.voiceName,
        styleDirective: currentRun.narration.vocalStyleDirective,
      }),
    });
    const data = (await res.json()) as { audioBase64?: string; error?: string };
    if (!res.ok || !data.audioBase64) {
      throw new Error(data.error || 'Não foi possível sintetizar o áudio WAV.');
    }
    return base64WavToObjectUrl(data.audioBase64);
  };

  const handleSynthesizeReelVoice = async () => {
    if (isSynthesizingReelVoice) return;
    setIsSynthesizingReelVoice(true);
    setErrorMessage(null);
    try {
      const url = await synthesizeTtsAudio(currentRun.narration.reelFullTranscript);
      setReelAudioUrl(url);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Falha na síntese TTS do reel.');
    } finally {
      setIsSynthesizingReelVoice(false);
    }
  };

  const handleSynthesizeSquadBriefing = async () => {
    if (isSynthesizingBriefing) return;
    setIsSynthesizingBriefing(true);
    setErrorMessage(null);
    try {
      const url = await synthesizeTtsAudio(currentRun.narration.agentBriefingTranscript);
      setSquadBriefingAudioUrl(url);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Falha na síntese da narração dos agentes.'
      );
    } finally {
      setIsSynthesizingBriefing(false);
    }
  };

  const handleSynthesizeSingleScene = async (sceneNumber: number, text: string) => {
    if (synthesizingSceneNum !== null) return;
    setSynthesizingSceneNum(sceneNumber);
    setErrorMessage(null);
    try {
      const url = await synthesizeTtsAudio(text);
      setSceneAudioUrls((prev) => ({ ...prev, [sceneNumber]: url }));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : `Falha ao sintetizar cena ${sceneNumber}.`
      );
    } finally {
      setSynthesizingSceneNum(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0D] text-[#F2F2ED] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="flex items-center justify-between gap-8 px-6 py-3.5 border-b border-[#282C33] bg-[#0D1014]">
        {/* Zone 1: Single wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('graph');
          }}
          className="text-base font-bold tracking-tight text-[#F2F2ED] whitespace-nowrap shrink-0"
        >
          Laboratório Cobre
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#8C8F94]">
          <button
            type="button"
            onClick={() => setActiveTab('graph')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              activeTab === 'graph'
                ? 'text-[#F2F2ED] border-[#C4956A]'
                : 'border-transparent hover:text-[#F2F2ED]'
            }`}
          >
            Grafo LangGraph
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('python')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              activeTab === 'python'
                ? 'text-[#F2F2ED] border-[#C4956A]'
                : 'border-transparent hover:text-[#F2F2ED]'
            }`}
          >
            Motor Python (.py)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('subplans')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              activeTab === 'subplans'
                ? 'text-[#F2F2ED] border-[#C4956A]'
                : 'border-transparent hover:text-[#F2F2ED]'
            }`}
          >
            Subplanos & Squad
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audiovisual')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              activeTab === 'audiovisual'
                ? 'text-[#F2F2ED] border-[#C4956A]'
                : 'border-transparent hover:text-[#F2F2ED]'
            }`}
          >
            Timeline Z-Space
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              activeTab === 'manual'
                ? 'text-[#F2F2ED] border-[#C4956A]'
                : 'border-transparent hover:text-[#F2F2ED]'
            }`}
          >
            Manual & Pilares
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleRunSquad}
            disabled={isStreaming}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#C4956A] text-[#090B0D] hover:bg-[#d1a47b] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {isStreaming ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Executando Squad...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Executar Squad
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar */}
      <div className="flex md:hidden items-center gap-2 px-4 py-2 border-b border-[#282C33] overflow-x-auto bg-[#0D1014]">
        {(
          [
            ['graph', 'Grafo'],
            ['python', 'Python (.py)'],
            ['subplans', 'Subplanos'],
            ['audiovisual', 'Z-Space'],
            ['manual', 'Manual'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 ${
              activeTab === key
                ? 'bg-[#1A1D21] text-[#C4956A]'
                : 'text-[#8C8F94] hover:text-[#F2F2ED]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main 3-Column Engineering Workstation */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Canonical Laboratório Cobre Setup & Z-Space Rig Parameters */}
        <aside className="lg:col-span-3 rounded-xl border border-[#282C33] bg-[#14171A] p-5 space-y-4">
          <div className="pb-3 border-b border-[#282C33]">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-sm font-semibold text-[#F2F2ED]">
                Estação Z-Space · Python
              </h1>
              <span className="font-mono text-[11px] text-[#C4956A]">90 / 8 / 2</span>
            </div>
            <p className="text-xs text-[#8C8F94] mt-0.5">
              Identidade fixa Laboratório Cobre travada em #090B0D · #F2F2ED · #C4956A.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pillar-select" className="block text-xs font-medium text-[#D5D7DC]">
              Pilar Editorial (Manual §5)
            </label>
            <select
              id="pillar-select"
              value={pillarId}
              onChange={(e) => handleSelectPillar(e.target.value as EditorialPillarId)}
              className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-3 py-2 text-xs text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
            >
              {EDITORIAL_PILLARS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sharePct})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="theme-input" className="block text-xs font-medium text-[#D5D7DC]">
              Tese ou Pergunta Técnica (~35s)
            </label>
            <textarea
              id="theme-input"
              rows={3}
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="Ex: O preço tocou sua ordem limite no ES. Por que não executou?"
              className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-3 py-2 text-xs text-[#F2F2ED] placeholder-[#60656F] focus:outline-none focus:border-[#C4956A]"
            />
            <div className="pt-1 space-y-1">
              <p className="text-[11px] text-[#8C8F94]">Ganchos deste pilar:</p>
              {selectedPillarSpec.sampleThemes.map((hook) => (
                <button
                  key={hook}
                  type="button"
                  onClick={() => setTheme(hook)}
                  className="block w-full text-left text-[11px] text-[#8C8F94] hover:text-[#C4956A] truncate transition-colors cursor-pointer"
                  title={hook}
                >
                  → {hook}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="handle-select" className="block text-xs font-medium text-[#D5D7DC]">
              Geometria do Seletor Cobre (Z4)
            </label>
            <select
              id="handle-select"
              value={handleStyle}
              onChange={(e) =>
                handleSelectHandleStyle(e.target.value as BoundingBoxHandleStyle)
              }
              className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-2.5 py-1.5 text-xs text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
            >
              <option value="four_squares_cobre">
                4 Alças Quadradas Sólidas Cobre (Manual §3.3)
              </option>
              <option value="two_diagonal_circles">
                2 Alças Circulares Diagonais (Variação Kemet)
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="brand-input" className="block text-xs font-medium text-[#D5D7DC]">
                Wordmark HUD
              </label>
              <input
                id="brand-input"
                type="text"
                value={brandName}
                onChange={(e) => {
                  const val = e.target.value;
                  setBrandName(val);
                  setCurrentRun((prev) => ({
                    ...prev,
                    request: { ...prev.request, brandName: val || 'COBRE.LAB' },
                  }));
                }}
                className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-2.5 py-1.5 text-xs font-mono text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="asset-input" className="block text-xs font-medium text-[#D5D7DC]">
                Ativo · Tempo
              </label>
              <input
                id="asset-input"
                type="text"
                value={assetLabel}
                onChange={(e) => {
                  const val = e.target.value;
                  setAssetLabel(val);
                  setCurrentRun((prev) => ({
                    ...prev,
                    request: { ...prev.request, assetLabel: val || 'ES · 1M' },
                  }));
                }}
                className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-2.5 py-1.5 text-xs font-mono text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="stamp-select" className="block text-xs font-medium text-[#D5D7DC]">
                Selo Obrigatório
              </label>
              <select
                id="stamp-select"
                value={credibilityStamp}
                onChange={(e) => handleSelectStamp(e.target.value as CredibilityStamp)}
                className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-2.5 py-1.5 text-xs font-mono text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
              >
                <option value="SIMULADO">SIMULADO</option>
                <option value="REAL">REAL</option>
                <option value="BACKTEST">BACKTEST</option>
                <option value="ILUSTRATIVO">ILUSTRATIVO</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="voice-select" className="block text-xs font-medium text-[#D5D7DC]">
                Voz Dry TTS
              </label>
              <select
                id="voice-select"
                value={voiceName}
                onChange={(e) =>
                  setVoiceName(e.target.value as 'Kore' | 'Charon' | 'Fenrir' | 'Zephyr')
                }
                className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-2.5 py-1.5 text-xs font-mono text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
              >
                <option value="Charon">Charon (Grave)</option>
                <option value="Kore">Kore (Firme)</option>
                <option value="Fenrir">Fenrir (Direto)</option>
                <option value="Zephyr">Zephyr (Calmo)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-5 space-y-1">
              <label htmlFor="cta-word" className="block text-xs font-medium text-[#D5D7DC]">
                CTA Comentário
              </label>
              <input
                id="cta-word"
                type="text"
                value={ctaKeyword}
                onChange={(e) => setCtaKeyword(e.target.value)}
                className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-2.5 py-1.5 text-xs font-mono uppercase text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
              />
            </div>

            <div className="col-span-7 space-y-1">
              <label htmlFor="cta-res" className="block text-xs font-medium text-[#D5D7DC]">
                Recurso da DM (29–35s)
              </label>
              <input
                id="cta-res"
                type="text"
                value={ctaResource}
                onChange={(e) => setCtaResource(e.target.value)}
                className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-2.5 py-1.5 text-xs text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
              />
            </div>
          </div>

          {/* Fault Injection Selector to Test Error Handler */}
          <div className="pt-3 border-t border-[#282C33] space-y-1.5">
            <label htmlFor="fault-select" className="block text-xs font-medium text-[#D5D7DC]">
              Teste do Circuito Error Handler
            </label>
            <select
              id="fault-select"
              value={simulateFaultOnNode}
              onChange={(e) =>
                setSimulateFaultOnNode(
                  e.target.value as 'none' | 'copywriter_agent' | 'visual_director_agent'
                )
              }
              className="w-full rounded-lg bg-[#090B0D] border border-[#282C33] px-2.5 py-1.5 text-xs text-[#F2F2ED] focus:outline-none focus:border-[#C4956A]"
            >
              <option value="none">Operação Normal (Sem Falha Simulada)</option>
              <option value="copywriter_agent">
                Simular Violação &gt; 7 Palavras no Copywriter (Retry)
              </option>
              <option value="visual_director_agent">
                Simular Inversão OHLC no Diretor Visual (Auto-Fix)
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleRunSquad}
            disabled={isStreaming}
            className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#C4956A] text-[#090B0D] hover:bg-[#d1a47b] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            {isStreaming ? 'Executando 12 Nós LangGraph...' : 'Gerar Produção Z-Space Completa'}
          </button>
        </aside>

        {/* Center Main Workspace */}
        <main className="lg:col-span-6 min-w-0 space-y-5">
          {isStreaming && (
            <div className="rounded-xl border border-[#C4956A]/60 bg-[#14171A] px-4 py-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-[#F2F2ED]">
                <Loader2 className="w-4 h-4 text-[#C4956A] animate-spin shrink-0" />
                <span>{liveStatusMessage}</span>
              </div>
              <span className="font-mono text-[#C4956A] whitespace-nowrap">SSE Stream</span>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl border border-[#DC2626]/60 bg-[#1D1214] px-4 py-3 flex items-start gap-2.5 text-xs text-[#FCA5A5]">
              <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-[#FECACA]">Aviso de Execução</p>
                <p>{errorMessage}</p>
              </div>
            </div>
          )}

          {activeTab === 'graph' && (
            <LangGraphCanvas
              run={currentRun}
              nodeStatuses={nodeStatuses}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onInspectPythonNode={(nodeId) => {
                setSelectedNodeId(nodeId);
                setActiveTab('python');
              }}
              isStreaming={isStreaming}
            />
          )}

          {activeTab === 'python' && (
            <PythonEngineExplorerView
              request={{
                theme: theme.trim() || currentRun.request.theme,
                brandName: brandName.trim() || currentRun.request.brandName,
                assetLabel: assetLabel.trim() || currentRun.request.assetLabel,
                pillarId,
                credibilityStamp,
                handleStyle,
                voiceName,
                ctaKeyword: ctaKeyword.trim().toUpperCase() || 'FILA',
                ctaResource: ctaResource.trim() || currentRun.request.ctaResource,
                simulateFaultOnNode,
              }}
              focusNodeId={selectedNodeId}
            />
          )}

          {activeTab === 'subplans' && (
            <SubplansAndAgentsView
              run={currentRun}
              squadBriefingAudioUrl={squadBriefingAudioUrl}
              onSynthesizeSquadBriefing={handleSynthesizeSquadBriefing}
              isSynthesizingBriefing={isSynthesizingBriefing}
            />
          )}

          {activeTab === 'audiovisual' && (
            <AudiovisualTimelineView
              run={currentRun}
              activeSceneIndex={activeSceneIndex}
              onSelectScene={setActiveSceneIndex}
              sceneAudioUrls={sceneAudioUrls}
              synthesizingSceneNum={synthesizingSceneNum}
              onSynthesizeSingleScene={handleSynthesizeSingleScene}
            />
          )}

          {activeTab === 'manual' && (
            <CobreManualSpecView
              activePillarId={pillarId}
              onApplyPillarTheme={(pillar, sample) => {
                handleApplyPillarTheme(pillar, sample);
                setActiveTab('graph');
              }}
            />
          )}
        </main>

        {/* Right Column: Live 60fps 5-Layer Z-Space Broadcast Monitor 9:16 */}
        <section className="lg:col-span-3 rounded-xl border border-[#282C33] bg-[#14171A] p-4 sm:p-5 flex flex-col items-center">
          <div className="w-full pb-3 mb-4 border-b border-[#282C33] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F2F2ED]">
                Monitor Broadcast 9:16
              </h2>
              <p className="text-[11px] font-mono text-[#8C8F94]">
                Z0–Z4 · 1080x1920 · 60fps
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#C4956A]">
              Cena {activeSceneIndex + 1}/{currentRun.scenes.length}
            </span>
          </div>

          <ReelPlayer916
            run={currentRun}
            activeSceneIndex={activeSceneIndex}
            onSelectScene={setActiveSceneIndex}
            reelAudioUrl={reelAudioUrl}
            onRequestSynthesizeReelVoice={handleSynthesizeReelVoice}
            isSynthesizingVoice={isSynthesizingReelVoice}
          />
        </section>
      </div>
    </div>
  );
}
