import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react';
import type { LangGraphNodeId, ProductionRequestInput } from '../types/production.ts';

interface PythonFileEntry {
  relativePath: string;
  lineCount: number;
  sizeBytes: number;
  content: string;
}

interface PythonEngineExplorerViewProps {
  request: ProductionRequestInput;
  focusNodeId?: LangGraphNodeId;
}

const NODE_TO_PYTHON_FILE: Record<
  LangGraphNodeId,
  { file: string; fnName: string; summary: string }
> = {
  orchestrator_init: {
    file: 'cobre_squad/meta_agents.py',
    fnName: 'def orchestrator_init_node(state: SquadGraphState)',
    summary:
      'Inicializa diretório da run, trava tokens cromáticos 90/8/2 e valida zonas seguras 1080x1920.',
  },
  master_planner: {
    file: 'cobre_squad/meta_agents.py',
    fnName: 'def master_planner_node(state: SquadGraphState)',
    summary:
      'Gera MasterPlan Pydantic v2 (tese central, validade, Objeto-Âncora Z3 e 3 tópicos da DM).',
  },
  subplan_decomposer: {
    file: 'cobre_squad/meta_agents.py',
    fnName: 'def subplan_decomposer_node(state: SquadGraphState)',
    summary:
      'Decompõe o Plano Mestre nos 6 subplanos independentes (incluindo composição Z-Space).',
  },
  agent_factory: {
    file: 'cobre_squad/meta_agents.py',
    fnName: 'def agent_factory_node(state: SquadGraphState)',
    summary:
      'Meta-Agente que sintetiza dinamicamente os prompts e políticas de fallback dos 6 especialistas.',
  },
  copywriter_agent: {
    file: 'cobre_squad/audiovisual_squad.py',
    fnName: 'def copywriter_agent_node(state: SquadGraphState)',
    summary:
      'Redige as 6 cenas (~35s) com blocos Karaokê <= 7 palavras, 1 highlight_word e fechamento diegético.',
  },
  quality_gate: {
    file: 'cobre_squad/error_handler.py',
    fnName: 'def quality_gate_node(state: SquadGraphState)',
    summary:
      'Audita limite lexical (<= 7 palavras), termos proibidos do Manual §1.3 e integridade do highlight_word.',
  },
  error_handler: {
    file: 'cobre_squad/error_handler.py',
    fnName: 'def error_handler_node(state: SquadGraphState)',
    summary:
      'Registra ErrorIncident, incrementa retry_count e injeta patch corretivo de volta ao Copywriter.',
  },
  visual_director_agent: {
    file: 'cobre_squad/audiovisual_squad.py',
    fnName: 'def visual_director_agent_node(state: SquadGraphState)',
    summary:
      'Constrói candles institucionais (#F2F2ED alta / #383D47 baixa, zero verde/vermelho) e níveis tracejados.',
  },
  motion_compositor_agent: {
    file: 'cobre_squad/audiovisual_squad.py',
    fnName: 'def motion_compositor_agent_node(state: SquadGraphState)',
    summary:
      'Orquestra Z0–Z4, Lens Blur DOF (35px->0px), Particle Bridge Z2, Âncora Z3 nítida e micro-eventos <= 1.3s.',
  },
  sfx_specialist_agent: {
    file: 'cobre_squad/audiovisual_squad.py',
    fnName: 'def sfx_specialist_agent_node(state: SquadGraphState)',
    summary:
      'Sintetiza os 8 arquivos .wav reais em 24kHz via NumPy (ui_box_snap, whip_whoosh_dof, odometer_roll, etc.).',
  },
  narrator_agent: {
    file: 'cobre_squad/audiovisual_squad.py',
    fnName: 'def narrator_agent_node(state: SquadGraphState)',
    summary:
      'Sintetiza locução seca frontal + briefing do squad em WAV 24kHz via gemini-3.8-flash-lite-tts.',
  },
  editor_agent: {
    file: 'cobre_squad/audiovisual_squad.py',
    fnName: 'def editor_agent_node(state: SquadGraphState)',
    summary:
      'Renderiza Z1 com PIL.ImageFilter.GaussianBlur mantendo Z3 100% nítido por cima e compila MP4 60fps via FFmpeg.',
  },
};

export const PythonEngineExplorerView: React.FC<PythonEngineExplorerViewProps> = ({
  request,
  focusNodeId,
}) => {
  const [files, setFiles] = useState<PythonFileEntry[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('cobre_squad/graph.py');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    fetch('/api/python-engine/files')
      .then((res) => res.json())
      .then((data: { files?: PythonFileEntry[] }) => {
        if (!active) return;
        setFiles(data.files ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (focusNodeId && NODE_TO_PYTHON_FILE[focusNodeId]) {
      setSelectedPath(NODE_TO_PYTHON_FILE[focusNodeId].file);
    }
  }, [focusNodeId]);

  const activeFile = useMemo(
    () => files.find((f) => f.relativePath === selectedPath) ?? files[0] ?? null,
    [files, selectedPath]
  );

  const cliCommand = useMemo(() => {
    const safeTheme = request.theme.replaceAll('"', '\\"');
    const safeBrand = request.brandName.replaceAll('"', '\\"');
    const safeAsset = request.assetLabel.replaceAll('"', '\\"');
    const safeCtaWord = request.ctaKeyword.replaceAll('"', '\\"');
    const safeCtaRes = request.ctaResource.replaceAll('"', '\\"');
    const faultFlag =
      request.simulateFaultOnNode && request.simulateFaultOnNode !== 'none'
        ? ` \\\n  --simular-falha ${request.simulateFaultOnNode}`
        : '';

    return `python main.py \\
  --tema "${safeTheme}" \\
  --pilar ${request.pillarId} \\
  --alcas ${request.handleStyle} \\
  --marca "${safeBrand}" \\
  --ativo "${safeAsset}" \\
  --selo ${request.credibilityStamp} \\
  --voz ${request.voiceName} \\
  --cta-palavra "${safeCtaWord}" \\
  --cta-recurso "${safeCtaRes}"${faultFlag}`;
  }, [request]);

  const copyToClipboard = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const focusMapping = focusNodeId ? NODE_TO_PYTHON_FILE[focusNodeId] : null;

  return (
    <div className="space-y-6">
      {/* Header & ZIP Download */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#282C33]">
        <div>
          <h2 className="text-lg font-semibold text-[#F2F2ED]">
            Motor Oficial 100% Python · LangGraph 12 Nós + Pillow Z-Space + FFmpeg
          </h2>
          <p className="text-xs text-[#8C8F94] mt-0.5">
            Repositório Python completo com GaussianBlur real em Z1, Âncora Z3 sempre nítida, Foley NumPy 24kHz e Dry TTS.
          </p>
        </div>

        <a
          href="/api/python-engine/download-zip"
          download="cobre-langgraph-python.zip"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#C4956A] text-[#090B0D] hover:bg-[#d1a47b] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Baixar Projeto Python (.zip)
        </a>
      </div>

      {/* Live Parameterized CLI Runner Box */}
      <div className="rounded-xl border border-[#282C33] bg-[#14171A] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F2F2ED]">
            <Terminal className="w-4 h-4 text-[#C4956A]" />
            <span>CLI Python Sincronizado com o Painel Lateral</span>
          </div>
          <button
            type="button"
            onClick={() => copyToClipboard('cli', cliCommand)}
            className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:underline cursor-pointer"
          >
            {copiedId === 'cli' ? (
              <>
                <Check className="w-3.5 h-3.5" /> Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copiar Comando
              </>
            )}
          </button>
        </div>

        <pre className="p-3 rounded-lg bg-[#090B0D] border border-[#282C33] font-mono text-xs text-[#D5D7DC] overflow-x-auto leading-relaxed">
          {cliCommand}
        </pre>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#8C8F94]">
          <span>Python 3.11+</span>
          <span aria-hidden="true">·</span>
          <span>pip install -r requirements.txt</span>
          <span aria-hidden="true">·</span>
          <span>Renderiza Z0–Z4 PNGs 1080x1920, 8 WAVs Foley NumPy, Dry TTS WAV e MP4 60fps</span>
        </div>
      </div>

      {/* Focused Node Highlight */}
      {focusMapping && (
        <div className="rounded-xl border border-[#282C33] bg-[#1A1D21] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-mono text-[#C4956A]">{focusMapping.fnName}</p>
            <p className="text-[#8C8F94]">{focusMapping.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPath(focusMapping.file)}
            className="px-3 py-1.5 rounded border border-[#282C33] text-[#F2F2ED] hover:border-[#C4956A] font-mono text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Abrir {focusMapping.file}
          </button>
        </div>
      )}

      {/* Repository File Tree + Source Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* File List */}
        <div className="lg:col-span-4 rounded-xl border border-[#282C33] bg-[#14171A] p-3 space-y-1.5">
          <div className="px-2 py-1.5 border-b border-[#282C33] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#F2F2ED] font-mono">python_engine/</span>
            <span className="font-mono tabular-nums text-[#8C8F94]">
              {files.length} arquivos
            </span>
          </div>

          {isLoading ? (
            <div className="p-4 text-xs text-[#8C8F94]">Carregando módulos Python...</div>
          ) : (
            <div className="space-y-1 pt-1">
              {files.map((file) => {
                const isSelected = activeFile?.relativePath === file.relativePath;
                return (
                  <button
                    key={file.relativePath}
                    type="button"
                    onClick={() => setSelectedPath(file.relativePath)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1A1D21] text-[#C4956A] font-medium border border-[#C4956A]/60'
                        : 'text-[#D5D7DC] hover:bg-[#1A1D21] border border-transparent'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate font-mono text-[11.5px]">
                      <FileCode2 className="w-3.5 h-3.5 shrink-0 text-[#8C8F94]" />
                      <span className="truncate">{file.relativePath}</span>
                    </span>
                    <span className="font-mono text-[10.5px] tabular-nums text-[#8C8F94] shrink-0">
                      {file.lineCount}L
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 rounded-xl border border-[#282C33] bg-[#0D1014] flex flex-col overflow-hidden">
          {activeFile ? (
            <>
              <div className="px-4 py-3 border-b border-[#282C33] bg-[#14171A] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-[#F2F2ED] font-semibold">
                    python_engine/{activeFile.relativePath}
                  </span>
                  <span className="text-[#8C8F94]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#8C8F94] tabular-nums">
                    {activeFile.lineCount} linhas
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => copyToClipboard(activeFile.relativePath, activeFile.content)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#282C33] text-xs text-[#F2F2ED] hover:border-[#C4956A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === activeFile.relativePath ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#C4956A]" />
                      Copiar .py
                    </>
                  )}
                </button>
              </div>

              <pre className="p-4 text-[11.5px] font-mono text-[#E2E5EC] overflow-auto max-h-[560px] leading-relaxed">
                {activeFile.content}
              </pre>
            </>
          ) : (
            <div className="p-6 text-xs text-[#8C8F94]">
              Selecione um arquivo Python na árvore lateral para inspecionar o código-fonte.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
