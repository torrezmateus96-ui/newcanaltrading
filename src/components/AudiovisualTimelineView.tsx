import React, { useState } from 'react';
import { Check, Copy, Download, Play, Volume2 } from 'lucide-react';
import type {
  ProductionRunResult,
  SfxCue,
  ZLayerTrackBlock,
} from '../types/production.ts';
import { labSoundEngine } from '../utils/soundEngine.ts';

interface AudiovisualTimelineViewProps {
  run: ProductionRunResult;
  activeSceneIndex: number;
  onSelectScene: (index: number) => void;
  sceneAudioUrls: Record<number, string>;
  synthesizingSceneNum: number | null;
  onSynthesizeSingleScene: (sceneNumber: number, text: string) => void;
}

const Z_TRACKS: Array<{
  layer: ZLayerTrackBlock['layer'];
  title: string;
  fill: string;
  stroke: string;
}> = [
  {
    layer: 'Z4_HUD_KARAOKÊ_WATERMARK',
    title: 'Z4 · HUD + Karaokê 4-Est. + Watermark',
    fill: '#C4956A',
    stroke: '#C4956A',
  },
  {
    layer: 'Z3_ANCORA_NITIDA',
    title: 'Z3 · Objeto-Âncora 100% Nítido',
    fill: '#F2F2ED',
    stroke: '#C4956A',
  },
  {
    layer: 'Z2_PARTICLE_BRIDGE',
    title: 'Z2 · Particle Bridge (Carry-Over)',
    fill: '#94A3B8',
    stroke: '#94A3B8',
  },
  {
    layer: 'Z1_PALCO_LENS_BLUR',
    title: 'Z1 · Palco Principal + Lens Blur DOF',
    fill: '#64748B',
    stroke: '#8C8F94',
  },
  {
    layer: 'Z0_GRID_FIXO',
    title: 'Z0 · Background #090B0D + Grid 28px',
    fill: '#383D47',
    stroke: '#4B525E',
  },
  {
    layer: 'A1_VOZ_DRY_BREATHCUTS',
    title: 'A1 · Locução Dry + Breath-Cuts 0.20s',
    fill: '#16A34A',
    stroke: '#4ADE80',
  },
  {
    layer: 'A2_SFX_FOLEY_UI',
    title: 'A2 · Foley Tátil & UI SFX (Zero Música)',
    fill: '#D97706',
    stroke: '#FBBF24',
  },
];

export const AudiovisualTimelineView: React.FC<AudiovisualTimelineViewProps> = ({
  run,
  activeSceneIndex,
  onSelectScene,
  sceneAudioUrls,
  synthesizingSceneNum,
  onSynthesizeSingleScene,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard silent fallback
    }
  };

  const handleDownloadJsonKit = () => {
    const blob = new Blob([JSON.stringify(run, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kit-zspace-${run.request.brandName.toLowerCase()}-${run.runId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdownKit = () => {
    const lines: string[] = [
      `# Kit de Produção Z-Space — ${run.request.brandName} (Laboratório Cobre)`,
      `Tema: ${run.request.theme}`,
      `Pilar: ${run.request.pillarId} · Ativo: ${run.request.assetLabel} · Selo: [${run.request.credibilityStamp}]`,
      `Curva de Velocidade: ${run.editing.speedGraphCurve} · Cadência Máx. Estática: <= ${run.editing.maxStaticFrameGapSec}s`,
      '',
      `## 1. Plano Mestre & Objeto-Âncora Z3`,
      `- Tese Central: ${run.masterPlan.centralThesis}`,
      `- Condição de Validade: ${run.masterPlan.validityCondition}`,
      `- Limitação Essencial: ${run.masterPlan.essentialLimitation}`,
      `- Objeto-Âncora Z3 (Zero Blur): ${run.masterPlan.persistentAnchor.title} (${run.masterPlan.persistentAnchor.codeTag}) — ${run.masterPlan.persistentAnchor.description}`,
      '',
      `## 2. Decupagem 6 Cenas (Karaokê 4-Estados + Z-Space 60fps)`,
      ...run.scenes.map(
        (s) =>
          `### Cena ${s.sceneNumber} — ${s.phaseLabel} (${s.startSec}s–${s.endSec}s)\n` +
          `- Legenda 4-Estados: ${s.captionWords.join(' ')} | Seletor Cobre: [${s.highlightWord}]\n` +
          `- Locução Dry: "${s.narrationText}" (Breath-cut: ${s.breathPauseAfterSec}s)\n` +
          `- Rig Z1: ${s.rigType} | Transição: ${s.transitionIn} | Lens Blur Inicial: ${s.lensBlurStartPx}px\n` +
          `- Âncora Z3: ${s.anchorState.statusBadge} (${s.anchorState.attachedStickers.join(', ')})\n` +
          `- Micro-Eventos (<=1.3s): ${s.microEvents.map((m) => `+${m.offsetSec}s ${m.label}`).join(' · ')}`
      ),
      '',
      `## 3. Cue Sheet de Foley & UI SFX (Zero Música Melódica)`,
      ...run.sfxCues.map(
        (c) =>
          `- [${c.triggerSec.toFixed(2)}s] ${c.label} (${c.levelDb} dBFS) [${c.sfxType}]: ${c.acousticProfile} — ${c.purpose}`
      ),
      '',
      `## 4. Prompt Oficial de Capa 9:16`,
      run.editing.coverPromptReady,
      '',
      `## 5. Prompt Oficial de Roteiro & Decupagem`,
      run.editing.scriptDecupagemPromptReady,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `decupagem-zspace-${run.runId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalSec = run.editing.totalDurationSec || 35;

  return (
    <div className="space-y-7">
      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#282C33]">
        <div>
          <h2 className="text-lg font-semibold text-[#F2F2ED]">
            Timeline NLE Z-Space (Z0–Z4) · Karaokê 4-Estados & Foley Dry
          </h2>
          <p className="text-xs text-[#8C8F94] mt-0.5">
            Decupagem 1080x1920 @ 60fps com curvas {run.editing.speedGraphCurve} e micro-eventos a cada &le; {run.editing.maxStaticFrameGapSec}s.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadMarkdownKit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#282C33] bg-[#14171A] text-[#F2F2ED] hover:border-[#C4956A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#C4956A]" />
            Decupagem (.md)
          </button>
          <button
            type="button"
            onClick={handleDownloadJsonKit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#C4956A] text-[#090B0D] hover:bg-[#d1a47b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar Kit (.json)
          </button>
        </div>
      </div>

      {/* 7-Track Z-Space & Audio NLE Visual Timeline (Rendered via crisp SVG, zero inline styles) */}
      <div className="rounded-xl border border-[#282C33] bg-[#14171A] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-mono text-[#F2F2ED]">
            <span className="font-semibold">7 PISTAS SINCRONIZADAS</span>
            <span className="text-[#8C8F94]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#8C8F94]">
              {run.editing.resolution} · {run.editing.fps}fps · {run.editing.speedGraphCurve}
            </span>
          </div>
          <div className="flex items-center gap-5 font-mono tabular-nums text-[11px] text-[#8C8F94]">
            <span>00:00</span>
            <span>00:07</span>
            <span>00:14</span>
            <span>00:21</span>
            <span>00:29 (Rig DM)</span>
            <span>00:35</span>
          </div>
        </div>

        <div className="space-y-2">
          {Z_TRACKS.map((tr) => {
            const blocks = run.editing.zLayerBlocks.filter((b) => b.layer === tr.layer);
            return (
              <div key={tr.layer} className="grid grid-cols-12 gap-3 items-center">
                <div className="col-span-12 sm:col-span-4 text-[11px] font-mono text-[#D5D7DC] truncate">
                  {tr.title}
                </div>
                <div className="col-span-12 sm:col-span-8 rounded bg-[#090B0D] border border-[#282C33] overflow-hidden">
                  <svg
                    viewBox="0 0 1000 30"
                    className="w-full h-7 block"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label={tr.title}
                  >
                    {[200, 400, 600, 828].map((gx) => (
                      <line
                        key={gx}
                        x1={gx}
                        y1={0}
                        x2={gx}
                        y2={30}
                        stroke="#1A1D21"
                        strokeWidth={1}
                      />
                    ))}
                    {blocks.map((b) => {
                      const x = Math.max(0, (b.startSec / totalSec) * 1000);
                      const w = Math.max(18, ((b.endSec - b.startSec) / totalSec) * 1000);
                      return (
                        <g key={b.id}>
                          <title>{`${b.label} (${b.startSec.toFixed(1)}s–${b.endSec.toFixed(1)}s): ${b.detail}`}</title>
                          <rect
                            x={x + 1}
                            y={3}
                            width={Math.max(8, w - 2)}
                            height={24}
                            rx={3}
                            fill={tr.fill}
                            fillOpacity={0.2}
                            stroke={tr.stroke}
                            strokeOpacity={0.75}
                            strokeWidth={1}
                          />
                          {w > 70 && (
                            <text
                              x={x + 7}
                              y={19}
                              fill="#F2F2ED"
                              fontSize="10"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {b.label.slice(0, Math.floor(w / 7.2))}
                            </text>
                          )}
                        </g>
                      );
                    })}
                    {tr.layer === 'A2_SFX_FOLEY_UI' &&
                      run.sfxCues.map((cue) => {
                        const cx = Math.min(996, Math.max(4, (cue.triggerSec / totalSec) * 1000));
                        return (
                          <g key={cue.id}>
                            <title>{`${cue.triggerSec.toFixed(2)}s · ${cue.label} (${cue.levelDb} dBFS)`}</title>
                            <line
                              x1={cx}
                              y1={4}
                              x2={cx}
                              y2={26}
                              stroke="#FBBF24"
                              strokeWidth={2}
                            />
                          </g>
                        );
                      })}
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6-Scene Z-Space & 4-State Karaoke Breakdown Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#F2F2ED]">
            Decupagem das {run.scenes.length} Cenas · Karaokê 4-Estados, Lens Blur & Voz Dry TTS
          </h3>
          <span className="text-xs font-mono text-[#8C8F94]">
            Clique em uma cena para carregá-la no Monitor 9:16
          </span>
        </div>

        <div className="rounded-xl border border-[#282C33] bg-[#14171A] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#282C33] text-xs font-medium text-[#8C8F94]">
                <th className="py-3 px-3.5 font-mono">Janela</th>
                <th className="py-3 px-3.5">Legenda 4-Estados (&le; 7 palavras)</th>
                <th className="py-3 px-3.5">Locução Dry & Breath-Cut</th>
                <th className="py-3 px-3.5">Camadas Z1–Z3 & Micro-Eventos</th>
                <th className="py-3 px-3.5 text-right">Áudio WAV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#20242B] text-xs">
              {run.scenes.map((sc, idx) => {
                const isSelected = idx === activeSceneIndex;
                const audioUrl = sceneAudioUrls[sc.sceneNumber];
                const isGenerating = synthesizingSceneNum === sc.sceneNumber;
                return (
                  <tr
                    key={sc.sceneNumber}
                    onClick={() => onSelectScene(idx)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#1A1D21]' : 'hover:bg-[#171B20]'
                    }`}
                  >
                    <td className="py-3.5 px-3.5 font-mono tabular-nums text-[#C4956A] whitespace-nowrap align-top">
                      <div>
                        {sc.startSec.toFixed(1)}s–{sc.endSec.toFixed(1)}s
                      </div>
                      <div className="text-[10px] text-[#8C8F94] mt-0.5">{sc.phaseLabel}</div>
                    </td>

                    <td className="py-3.5 px-3.5 align-top max-w-[210px]">
                      <p className="text-[#F2F2ED] font-semibold leading-snug">
                        {sc.captionWords.join(' ')}
                      </p>
                      <p className="font-mono text-[11px] text-[#C4956A] mt-1">
                        Seletor Cobre: [{sc.highlightWord}]
                      </p>
                      {sc.strikeOutText && (
                        <p className="font-mono text-[10.5px] text-[#8C8F94] line-through mt-0.5">
                          {sc.strikeOutText}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-3.5 text-[#D5D7DC] max-w-xs leading-relaxed align-top">
                      <p>“{sc.narrationText}”</p>
                      <p className="font-mono text-[10.5px] text-[#8C8F94] mt-1">
                        Pausa seca: {sc.breathPauseAfterSec.toFixed(2)}s · [{sc.credibilityStamp}]
                      </p>
                    </td>

                    <td className="py-3.5 px-3.5 text-[#8C8F94] max-w-xs align-top space-y-1">
                      <p className="font-mono text-[11px] text-[#D5D7DC]">
                        Corte: {sc.transitionIn} · Blur {sc.lensBlurStartPx}px
                      </p>
                      <p className="font-mono text-[10.5px] text-[#C4956A]">
                        Z3: {sc.anchorState.statusBadge} ({sc.anchorState.attachedStickers.join(' · ')})
                      </p>
                      <p className="text-[11px] text-[#8C8F94]">
                        {sc.microEvents
                          .map((ev) => `+${ev.offsetSec.toFixed(2)}s ${ev.label}`)
                          .join(' · ')}
                      </p>
                    </td>

                    <td
                      className="py-3.5 px-3.5 text-right align-top whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {audioUrl ? (
                        <audio controls src={audioUrl} className="h-7 w-36 ml-auto" />
                      ) : (
                        <button
                          type="button"
                          disabled={isGenerating}
                          onClick={() =>
                            onSynthesizeSingleScene(sc.sceneNumber, sc.narrationText)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#282C33] text-[#F2F2ED] hover:border-[#C4956A] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3 text-[#C4956A]" />
                          {isGenerating ? 'Gerando...' : 'Gerar WAV'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Foley SFX Cue Sheet + 3 Official Prompts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Foley & UI SFX Cue Sheet */}
        <div className="lg:col-span-5 rounded-xl border border-[#282C33] bg-[#14171A] p-5 space-y-4">
          <div className="pb-3 border-b border-[#282C33]">
            <h3 className="text-base font-semibold text-[#F2F2ED]">
              Engenharia de Foley & Transições Broadcast (Zero Música)
            </h3>
            <p className="text-xs text-[#8C8F94] mt-0.5">
              {run.sfxCues.length} gatilhos secos cravados em J-Cuts de transição (-40ms), clamps cobre e rigs táteis. Clique para ouvir.
            </p>
          </div>

          <div className="divide-y divide-[#20242B] max-h-[420px] overflow-y-auto pr-1">
            {run.sfxCues.map((cue: SfxCue) => (
              <div
                key={cue.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono tabular-nums text-[#C4956A]">
                      {cue.triggerSec.toFixed(2)}s
                    </span>
                    <span className="font-medium text-[#F2F2ED]">{cue.label}</span>
                    <span className="font-mono tabular-nums text-[#8C8F94]">
                      · {cue.levelDb} dBFS
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8C8F94] truncate" title={cue.acousticProfile}>
                    {cue.acousticProfile}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => labSoundEngine.triggerSfx(cue.sfxType, cue.levelDb)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#282C33] text-[#F2F2ED] hover:border-[#C4956A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3 h-3 text-[#C4956A]" />
                  Testar
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: 3 Official Prompts from the Manual */}
        <div className="lg:col-span-7 rounded-xl border border-[#282C33] bg-[#14171A] p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#282C33]">
              <h3 className="text-base font-semibold text-[#F2F2ED]">
                Prompts Oficiais Parametrizados (Manual §7)
              </h3>
              <p className="text-xs text-[#8C8F94] mt-0.5">
                Prontos para colar em geradores de imagem/vídeo ou auditoria externa mantendo 100% da identidade fixa.
              </p>
            </div>

            {(
              [
                ['cover', '7.2 Prompt de Capa Vertical 9:16', run.editing.coverPromptReady],
                [
                  'script',
                  '7.3 Prompt de Roteiro & Decupagem Z-Space',
                  run.editing.scriptDecupagemPromptReady,
                ],
                [
                  'identity',
                  '7.1 Prompt-Mestre de Direção de Arte',
                  run.editing.identityPromptReady,
                ],
              ] as const
            ).map(([key, title, content]) => (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#D5D7DC]">{title}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(key, content)}
                    className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:underline cursor-pointer"
                  >
                    {copiedKey === key ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3 rounded-lg bg-[#090B0D] border border-[#282C33] text-[11px] font-mono text-[#D5D7DC] whitespace-pre-wrap leading-relaxed max-h-32 overflow-y-auto">
                  {content}
                </pre>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#282C33] text-xs font-mono text-[#8C8F94]">
            Checklist: {run.editing.exportChecklist.join(' · ')}
          </div>
        </div>
      </div>
    </div>
  );
};
