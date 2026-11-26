import React from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { GRAPH_TOPOLOGY_EDGES, GRAPH_TOPOLOGY_NODES } from '../data/identities.ts';
import type {
  LangGraphNodeId,
  NodeRunStatus,
  ProductionRunResult,
} from '../types/production.ts';

interface LangGraphCanvasProps {
  run: ProductionRunResult;
  nodeStatuses: Record<LangGraphNodeId, NodeRunStatus>;
  selectedNodeId: LangGraphNodeId;
  onSelectNode: (nodeId: LangGraphNodeId) => void;
  onInspectPythonNode?: (nodeId: LangGraphNodeId) => void;
  isStreaming: boolean;
}

function statusLabelAndTone(status: NodeRunStatus): {
  label: string;
  stroke: string;
  textClass: string;
} {
  switch (status) {
    case 'running':
      return {
        label: 'Executando',
        stroke: '#C4956A',
        textClass: 'text-[#C4956A]',
      };
    case 'completed':
      return {
        label: 'Concluído',
        stroke: '#16A34A',
        textClass: 'text-[#4ADE80]',
      };
    case 'recovered':
      return {
        label: 'Auto-reparado',
        stroke: '#D97706',
        textClass: 'text-[#FBBF24]',
      };
    case 'error':
      return {
        label: 'Falha',
        stroke: '#DC2626',
        textClass: 'text-[#F87171]',
      };
    default:
      return {
        label: 'Aguardando',
        stroke: '#2E333B',
        textClass: 'text-[#8C8F94]',
      };
  }
}

export const LangGraphCanvas: React.FC<LangGraphCanvasProps> = ({
  run,
  nodeStatuses,
  selectedNodeId,
  onSelectNode,
  onInspectPythonNode,
}) => {
  const selectedDescriptor =
    GRAPH_TOPOLOGY_NODES.find((n) => n.id === selectedNodeId) ?? GRAPH_TOPOLOGY_NODES[0];
  const nodeTraces = run.traceEvents.filter((t) => t.nodeId === selectedNodeId);
  const matchingAgent = run.synthesizedAgents.find((a) => a.nodeId === selectedNodeId);
  const matchingSubplan = run.subPlans.find((s) => s.assignedNode === selectedNodeId);
  const totalLatencyMs = run.traceEvents.reduce((acc, ev) => acc + ev.durationMs, 0);

  return (
    <div className="space-y-6">
      {/* Topology Header Metrics (Unboxed clean metadata with separators) */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#282C33]">
        <div>
          <h2 className="text-lg font-semibold text-[#F2F2ED]">
            Topologia StateGraph · 12 Nós & Composição Z-Space
          </h2>
          <p className="text-sm text-[#8C8F94] mt-0.5">
            Inspecione contratos Pydantic, subplanos, latência real e recuperação condicional de cada agente.
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums text-[#8C8F94]">
          <span>{GRAPH_TOPOLOGY_NODES.length} nós ativos</span>
          <span aria-hidden="true">·</span>
          <span>{run.traceEvents.length} transições</span>
          <span aria-hidden="true">·</span>
          <span>{(totalLatencyMs / 1000).toFixed(2)}s latência</span>
          <span aria-hidden="true">·</span>
          <span>{run.errorIncidents.length} auto-reparos</span>
        </div>
      </div>

      {/* Interactive Directed Graph SVG */}
      <div className="rounded-xl border border-[#282C33] bg-[#0D1014] p-4 overflow-x-auto">
        <svg
          viewBox="0 0 1140 395"
          className="w-full min-w-[880px] h-auto select-none"
          role="img"
          aria-label="Grafo de execução LangGraph do Squad Multi-Agentes"
        >
          <defs>
            <marker
              id="arrow-neutral"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#4B525E" />
            </marker>
            <marker
              id="arrow-copper"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#C4956A" />
            </marker>
          </defs>

          {/* Squad Swimlane Labels */}
          <text x="220" y="28" fill="#8C8F94" fontSize="10" fontFamily="JetBrains Mono, monospace">
            CAMADA 01 · META-ARQUITETURA (PLANO MESTRE → 6 SUBPLANOS → FÁBRICA DE AGENTES)
          </text>
          <text x="220" y="182" fill="#8C8F94" fontSize="10" fontFamily="JetBrains Mono, monospace">
            CAMADA 02 · SQUAD AUDIOVISUAL (KARAOKÊ 4-ESTADOS → Z-SPACE Z0–Z4 → FOLEY & DRY TTS)
          </text>

          {/* Directed Edges */}
          {GRAPH_TOPOLOGY_EDGES.map((edge) => {
            const fromNode = GRAPH_TOPOLOGY_NODES.find((n) => n.id === edge.from);
            const toNode = GRAPH_TOPOLOGY_NODES.find((n) => n.id === edge.to);
            if (!fromNode || !toNode) return null;

            const nodeW = 148;
            const nodeH = 58;

            let pathD = '';
            if (edge.from === 'agent_factory' && edge.to === 'copywriter_agent') {
              const sx = fromNode.x + nodeW / 2;
              const sy = fromNode.y + nodeH;
              const tx = toNode.x + nodeW / 2;
              const ty = toNode.y;
              pathD = `M ${sx} ${sy} C ${sx} ${sy + 44}, ${tx} ${ty - 44}, ${tx} ${ty}`;
            } else if (fromNode.x === toNode.x && toNode.y > fromNode.y) {
              const offsetRatio = edge.to === 'error_handler' ? 0.62 : 0.5;
              const sx = fromNode.x + nodeW * offsetRatio;
              const sy = fromNode.y + nodeH;
              const tx = toNode.x + nodeW * offsetRatio;
              const ty = toNode.y;
              pathD = `M ${sx} ${sy} L ${tx} ${ty}`;
            } else if (edge.from === 'error_handler' && edge.to === 'copywriter_agent') {
              const sx = fromNode.x;
              const sy = fromNode.y + nodeH / 2;
              const tx = toNode.x + nodeW / 2;
              const ty = toNode.y + nodeH;
              pathD = `M ${sx} ${sy} C ${tx} ${sy}, ${tx} ${sy - 20}, ${tx} ${ty}`;
            } else {
              const sx = fromNode.x + nodeW;
              const sy = fromNode.y + nodeH / 2;
              const tx = toNode.x;
              const ty = toNode.y + nodeH / 2;
              pathD = `M ${sx} ${sy} C ${(sx + tx) / 2} ${sy}, ${(sx + tx) / 2} ${ty}, ${tx} ${ty}`;
            }

            const isConditional = Boolean(edge.conditional);

            return (
              <g key={`${edge.from}->${edge.to}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={isConditional ? '#C4956A' : '#3A404A'}
                  strokeWidth={1.5}
                  strokeDasharray={isConditional ? '4 4' : undefined}
                  markerEnd={isConditional ? 'url(#arrow-copper)' : 'url(#arrow-neutral)'}
                />
                {edge.label && (
                  <text
                    x={(fromNode.x + toNode.x) / 2 + 65}
                    y={(fromNode.y + toNode.y) / 2 + (edge.to === 'error_handler' ? 35 : 18)}
                    fill="#C4956A"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    textAnchor="middle"
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {GRAPH_TOPOLOGY_NODES.map((node) => {
            const st = nodeStatuses[node.id] ?? 'idle';
            const { label, stroke } = statusLabelAndTone(st);
            const isSelected = selectedNodeId === node.id;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => onSelectNode(node.id)}
                className="cursor-pointer"
              >
                <rect
                  width={148}
                  height={58}
                  rx={10}
                  fill={isSelected ? '#1B1F26' : '#14171C'}
                  stroke={isSelected ? '#C4956A' : stroke}
                  strokeWidth={isSelected ? 2 : 1.25}
                />
                <text
                  x={12}
                  y={21}
                  fill="#F2F2ED"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.title}
                </text>
                <text
                  x={12}
                  y={36}
                  fill="#8C8F94"
                  fontSize="9.5"
                  fontFamily="Public Sans, sans-serif"
                >
                  {node.roleLabel}
                </text>
                <text
                  x={12}
                  y={50}
                  fill={isSelected ? '#C4956A' : '#9CA3AF'}
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector & Error Incident Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Node State Inspector */}
        <div className="lg:col-span-7 rounded-xl border border-[#22262C] bg-[#121519] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#22262C]">
              <div>
                <h3 className="text-base font-semibold text-[#F2F2ED]">
                  Inspeção do Nó: {selectedDescriptor.title}
                </h3>
                <div className="flex items-center gap-2 text-xs text-[#8C8F94] font-mono mt-0.5">
                  <span>{selectedDescriptor.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedDescriptor.roleLabel}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-mono ${
                    statusLabelAndTone(nodeStatuses[selectedNodeId] ?? 'idle').textClass
                  }`}
                >
                  {statusLabelAndTone(nodeStatuses[selectedNodeId] ?? 'idle').label}
                </span>
                {onInspectPythonNode && (
                  <button
                    type="button"
                    onClick={() => onInspectPythonNode(selectedNodeId)}
                    className="px-2.5 py-1 rounded border border-[#2C313A] text-xs font-mono text-[#C4956A] hover:border-[#C4956A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Ver código .py
                  </button>
                )}
              </div>
            </div>

            {matchingSubplan && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#8C8F94]">
                  Subplano Vinculado ({matchingSubplan.indexLabel} · {matchingSubplan.title})
                </p>
                <p className="text-sm text-[#F2F2ED] leading-relaxed">
                  {matchingSubplan.objective}
                </p>
                <p className="text-xs text-[#8C8F94] font-mono pt-1">
                  Regra de Aceite: {matchingSubplan.validationRule}
                </p>
              </div>
            )}

            {matchingAgent && (
              <div className="pt-2 border-t border-[#22262C] space-y-1.5">
                <p className="text-xs font-medium text-[#8C8F94]">
                  Diretiva Sintetizada pelo Meta-Agente
                </p>
                <p className="text-xs text-[#D5D7DC] leading-relaxed">
                  {matchingAgent.systemDirective}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8C8F94] pt-1">
                  <span>Entrada: {matchingAgent.inputContract}</span>
                  <span aria-hidden="true">·</span>
                  <span>Saída: {matchingAgent.outputContract}</span>
                </div>
              </div>
            )}
          </div>

          {/* Node Execution Trace */}
          <div className="pt-3 border-t border-[#22262C]">
            <p className="text-xs font-medium text-[#8C8F94] mb-2">
              Registro de Execução deste Nó
            </p>
            {nodeTraces.length === 0 ? (
              <p className="text-xs text-[#8C8F94]">
                Nenhuma passagem registrada para este nó na execução atual (ex: o nó Error Handler só dispara quando o Quality Gate detecta uma violação ou falha).
              </p>
            ) : (
              <div className="space-y-2">
                {nodeTraces.map((tr) => (
                  <div
                    key={`${tr.stepIndex}-${tr.timestampIso}`}
                    className="flex items-start justify-between gap-4 text-xs py-1.5 border-b border-[#1D2127] last:border-b-0"
                  >
                    <div className="space-y-0.5">
                      <span className="font-mono text-[#C4956A] tabular-nums">
                        Passo #{tr.stepIndex}
                      </span>{' '}
                      <span className="text-[#F2F2ED]">{tr.summary}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[#8C8F94] shrink-0">
                      {tr.durationMs} ms
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Error Handling & Resilience Console */}
        <div className="lg:col-span-5 rounded-xl border border-[#22262C] bg-[#121519] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#22262C]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#C4956A]" />
                <h3 className="text-base font-semibold text-[#F2F2ED]">
                  Tratamento de Erros & Auto-Reparo
                </h3>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#8C8F94]">
                Máx. 2 retries
              </span>
            </div>

            {run.errorIncidents.length === 0 ? (
              <div className="py-6 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-[#4ADE80]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Execução limpa — zero violações detectadas</span>
                </div>
                <p className="text-xs text-[#8C8F94] leading-relaxed">
                  Todos os nós cumpriram os contratos na primeira passagem. Para testar o circuito condicional{' '}
                  <span className="font-mono text-[#F2F2ED]">
                    quality_gate → error_handler → copywriter_agent
                  </span>
                  , selecione a opção de simulação de falha no painel lateral e dispare uma nova execução.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {run.errorIncidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="p-3 rounded-lg border border-[#2D323B] bg-[#161A20] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="inline-flex items-center gap-1.5 text-[#FBBF24]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {inc.errorCode}
                      </span>
                      <span className="text-[#4ADE80] inline-flex items-center gap-1">
                        <RefreshCw className="w-3 h-3" />
                        Recuperado (#{inc.retryAttempt})
                      </span>
                    </div>
                    <p className="text-xs text-[#F2F2ED]">{inc.diagnosticMessage}</p>
                    <p className="text-xs text-[#8C8F94]">
                      Ação: {inc.recoveryAction}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#282C33] text-xs text-[#8C8F94] space-y-1">
            <p className="font-medium text-[#D5D7DC]">Salvaguardas Ativas (Manual &amp; Z-Space):</p>
            <p>1. Karaokê 4-estados &le; 7 palavras por cena + 1 seletor cobre travado</p>
            <p>2. Bloqueio lexical de hype/promessa financeira (Manual §1.3)</p>
            <p>3. Candles institucionais #F2F2ED/#383D47 + micro-eventos &le; 1,3s</p>
          </div>
        </div>
      </div>
    </div>
  );
};
