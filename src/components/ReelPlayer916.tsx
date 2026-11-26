import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Layers, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { ProductionRunResult, ReelScene } from '../types/production.ts';
import { labSoundEngine } from '../utils/soundEngine.ts';

interface ReelPlayer916Props {
  run: ProductionRunResult;
  activeSceneIndex: number;
  onSelectScene: (index: number) => void;
  reelAudioUrl: string | null;
  onRequestSynthesizeReelVoice: () => void;
  isSynthesizingVoice: boolean;
}

function easeOutCobre(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3.6);
}

function interpolateWatermark(
  sec: number,
  waypoints: Array<{ sec: number; xPct: number; yPct: number }>
): { xPct: number; yPct: number } {
  if (!waypoints.length) return { xPct: 24, yPct: 20 };
  if (sec <= waypoints[0].sec) return { xPct: waypoints[0].xPct, yPct: waypoints[0].yPct };
  const last = waypoints[waypoints.length - 1];
  if (sec >= last.sec) return { xPct: last.xPct, yPct: last.yPct };

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (sec >= a.sec && sec <= b.sec) {
      const ratio = (sec - a.sec) / Math.max(0.01, b.sec - a.sec);
      return {
        xPct: a.xPct + (b.xPct - a.xPct) * ratio,
        yPct: a.yPct + (b.yPct - a.yPct) * ratio,
      };
    }
  }
  return { xPct: 50, yPct: 50 };
}

const InstitutionalCandlestickSvg: React.FC<{
  scene: ReelScene;
  sceneElapsedSec: number;
}> = ({ scene, sceneElapsedSec }) => {
  const candles = scene.candles;
  const prices = [
    ...candles.flatMap((c) => [c.high, c.low]),
    ...scene.levels.map((l) => l.price),
  ];
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const pad = Math.max(0.5, (maxP - minP) * 0.2);
  const domainMin = minP - pad;
  const domainMax = maxP + pad;
  const range = Math.max(0.01, domainMax - domainMin);

  const width = 264;
  const height = 136;
  const yFor = (p: number) => height - ((p - domainMin) / range) * (height - 24) - 12;

  const trimRatio = easeOutCobre(Math.min(1, sceneElapsedSec / 0.55));
  const showSecondaryMicro = sceneElapsedSec >= 1.25;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-[132px] overflow-visible"
      role="img"
      aria-label={`Gráfico institucional da cena ${scene.sceneNumber}`}
    >
      {[0.25, 0.5, 0.75].map((r) => (
        <line
          key={r}
          x1={6}
          x2={width - 6}
          y1={height * r}
          y2={height * r}
          stroke="rgba(242,242,237,0.05)"
          strokeWidth={1}
        />
      ))}

      {/* Copper Trigger / Liquidity Levels */}
      {scene.levels.map((lv, idx) => {
        const y = yFor(lv.price);
        const revealX = 6 + (width - 12) * (idx === 0 ? trimRatio : showSecondaryMicro ? 1 : 0);
        if (idx > 0 && !showSecondaryMicro) return null;
        return (
          <g key={`${lv.label}-${idx}`}>
            <line
              x1={6}
              x2={revealX}
              y1={y}
              y2={y}
              stroke="#C4956A"
              strokeWidth={1.75}
              strokeDasharray={lv.style === 'dashed' ? '4 4' : undefined}
            />
            <text
              x={width - 8}
              y={Math.max(10, y - 5)}
              textAnchor="end"
              fill="#C4956A"
              fontSize="7.8"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              {lv.label}
            </text>
          </g>
        );
      })}

      {/* Institutional Zero-Green/Red Candlesticks (#F2F2ED Bullish / #383D47 Bearish) */}
      {candles.map((c, idx) => {
        const step = (width - 36) / Math.max(1, candles.length);
        const cx = 20 + idx * step + step * 0.36;
        const yH = yFor(c.high);
        const yL = yFor(c.low);
        const yO = yFor(c.open);
        const yC = yFor(c.close);
        const isBull = c.close >= c.open;
        const bodyTop = Math.min(yO, yC);
        const bodyH = Math.max(3, Math.abs(yC - yO));

        const strokeCol = c.isFocus ? '#C4956A' : isBull ? '#F2F2ED' : '#8C8F94';
        const fillCol = c.isFocus
          ? 'rgba(196, 149, 106, 0.26)'
          : isBull
            ? '#F2F2ED'
            : '#383D47';

        return (
          <g key={`${c.timeLabel}-${idx}`}>
            <line x1={cx} x2={cx} y1={yH} y2={yL} stroke={strokeCol} strokeWidth={1.5} />
            <rect
              x={cx - 7}
              y={bodyTop}
              width={14}
              height={bodyH}
              rx={1.5}
              fill={fillCol}
              stroke={strokeCol}
              strokeWidth={1.25}
            />
            {c.isFocus && showSecondaryMicro && (
              <circle
                cx={cx}
                cy={yL}
                r={3.5}
                fill="#090B0D"
                stroke="#C4956A"
                strokeWidth={1.5}
              />
            )}
            <text
              x={cx}
              y={height - 1}
              textAnchor="middle"
              fill="#8C8F94"
              fontSize="7.2"
              fontFamily="JetBrains Mono, monospace"
            >
              {c.timeLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const ReelPlayer916: React.FC<ReelPlayer916Props> = ({
  run,
  activeSceneIndex,
  onSelectScene,
  reelAudioUrl,
  onRequestSynthesizeReelVoice,
  isSynthesizingVoice,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [isolatedLayer, setIsolatedLayer] = useState<'ALL' | 'Z1' | 'Z2' | 'Z3' | 'Z4'>('ALL');

  const firedCuesRef = useRef<Set<string>>(new Set());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  const totalSec = run.editing.totalDurationSec || 35;
  const currentScene = run.scenes[activeSceneIndex] ?? run.scenes[0];

  useEffect(() => {
    setIsPlaying(false);
    setPlayheadSec(0);
    firedCuesRef.current.clear();
  }, [run.runId]);

  // 60fps requestAnimationFrame clock for silky Z-Space blur, karaoke, odometer & watermark
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameTimeRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const dt = Math.min(0.08, (now - lastFrameTimeRef.current) / 1000);
      lastFrameTimeRef.current = now;

      setPlayheadSec((prev) => {
        const next = prev + dt;
        if (next >= totalSec) {
          setIsPlaying(false);
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
          return 0;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, totalSec]);

  // Scene routing + frame-accurate foley SFX triggering
  useEffect(() => {
    if (!isPlaying) return;

    const idx = run.scenes.findIndex(
      (s) => playheadSec >= s.startSec && playheadSec < s.endSec
    );
    if (idx !== -1 && idx !== activeSceneIndex) {
      onSelectScene(idx);
    }

    if (sfxEnabled) {
      for (const cue of run.sfxCues) {
        if (
          playheadSec >= cue.triggerSec &&
          playheadSec - cue.triggerSec < 0.16 &&
          !firedCuesRef.current.has(cue.id)
        ) {
          firedCuesRef.current.add(cue.id);
          labSoundEngine.triggerSfx(cue.sfxType, cue.levelDb);
        }
      }
    }
  }, [playheadSec, isPlaying, run.scenes, run.sfxCues, activeSceneIndex, onSelectScene, sfxEnabled]);

  const handleTogglePlay = () => {
    if (!isPlaying) {
      if (playheadSec >= totalSec - 0.15) {
        setPlayheadSec(0);
        firedCuesRef.current.clear();
      }
      if (sfxEnabled && playheadSec < 0.05) {
        labSoundEngine.triggerSfx('ui_box_snap', -16);
      }
      if (audioRef.current && reelAudioUrl) {
        audioRef.current.currentTime = Math.min(audioRef.current.duration || 0, playheadSec);
        void audioRef.current.play().catch(() => {});
      }
      setIsPlaying(true);
    } else {
      audioRef.current?.pause();
      setIsPlaying(false);
    }
  };

  const handleRestart = () => {
    setIsPlaying(false);
    setPlayheadSec(0);
    firedCuesRef.current.clear();
    onSelectScene(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  const handleJumpScene = (idx: number) => {
    const target = run.scenes[idx];
    if (!target) return;
    onSelectScene(idx);
    // Position slightly inside scene so user sees active state cleanly when paused
    setPlayheadSec(Number((target.startSec + (target.endSec - target.startSec) * 0.58).toFixed(2)));
    firedCuesRef.current.clear();
    if (sfxEnabled) {
      labSoundEngine.triggerSfx('ui_box_snap', -16);
    }
  };

  const sceneDuration = Math.max(0.5, currentScene.endSec - currentScene.startSec);
  const rawElapsedInScene = Math.max(0, playheadSec - currentScene.startSec);
  // When at initial rest (playhead === 0 and not playing), display full hook cleanly as cover
  const effectiveElapsed =
    !isPlaying && playheadSec === 0 ? sceneDuration * 0.92 : rawElapsedInScene;
  const sceneProgress = Math.min(1, effectiveElapsed / sceneDuration);

  // Z1 Camera Lens Blur DOF calculation (e.g., 42px -> 0px in first 0.24s of Whip Pan)
  const dofTransitionProgress = easeOutCobre(Math.min(1, effectiveElapsed / 0.26));
  const currentBlurPx =
    currentScene.lensBlurStartPx > 0
      ? Number(((1 - dofTransitionProgress) * (currentScene.lensBlurStartPx * 0.35)).toFixed(1))
      : 0;
  const currentWhipTranslateY =
    currentScene.lensBlurStartPx > 0
      ? Number(((1 - dofTransitionProgress) * 18).toFixed(1))
      : 0;

  // Z4 Anti-copy moving diagonal watermark coordinates
  const watermarkPos = useMemo(
    () => interpolateWatermark(playheadSec, run.editing.watermarkWaypoints),
    [playheadSec, run.editing.watermarkWaypoints]
  );

  // 4-State Karaoke active word index
  const words = currentScene.captionWords;
  const spokenDurationWindow = Math.max(0.4, sceneDuration - currentScene.breathPauseAfterSec);
  const activeWordIdx = Math.min(
    words.length - 1,
    Math.floor((effectiveElapsed / spokenDurationWindow) * words.length)
  );

  const twoCirclesMode = run.request.handleStyle === 'two_diagonal_circles';

  // Odometer value for Scene 3 rig
  const odoFrom = currentScene.odometerFrom ?? 640;
  const odoTo = currentScene.odometerTo ?? 412;
  const odoProgress = easeOutCobre(Math.min(1, Math.max(0, (effectiveElapsed - 0.35) / 1.4)));
  const currentOdometerVal = Math.round(odoFrom + (odoTo - odoFrom) * odoProgress);

  // Diegetic Typewriter & Cursor progress for Scene 6 rig
  const ctaWord = run.request.ctaKeyword || 'FILA';
  const typedCount = Math.min(
    ctaWord.length,
    Math.max(0, Math.floor(((effectiveElapsed - 0.2) / 1.1) * ctaWord.length))
  );
  const typedSubstring = ctaWord.slice(0, typedCount);
  const buttonClicked = effectiveElapsed >= 2.1;
  const dmCardExpanded = effectiveElapsed >= 2.45;

  const isLayerVisible = (layer: 'Z1' | 'Z2' | 'Z3' | 'Z4') =>
    isolatedLayer === 'ALL' || isolatedLayer === layer;

  return (
    <div className="flex flex-col items-center w-full">
      {reelAudioUrl && <audio ref={audioRef} src={reelAudioUrl} preload="auto" />}

      {/* 9:16 Vertical Compositor Frame (316 x 562 px = exact 9:16 proportion) */}
      <div className="relative w-[316px] h-[562px] rounded-[20px] overflow-hidden border border-[#282C33] z0-lab-grid select-none">
        {/* CAMADA Z0: Eixo Institucional Discreto na Margem Esquerda (X=32px equiv, 8% opacidade) */}
        <div
          aria-hidden="true"
          className="absolute left-2.5 top-12 bottom-16 w-px bg-[#F2F2ED]/8 z-0 flex flex-col justify-between"
        >
          {[0, 1, 2, 3, 4, 5].map((tick) => (
            <span key={tick} className="w-1.5 h-px bg-[#F2F2ED]/12 block" />
          ))}
        </div>

        {/* CAMADA Z2: Partículas de Ponte (Carry-Over Particle Bridge entre cortes) */}
        {isLayerVisible('Z2') && currentScene.particleBridgeActive && (
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-20">
            {[
              { x: 18, base: 72, speed: 16, size: 3 },
              { x: 34, base: 64, speed: 22, size: 2.5 },
              { x: 68, base: 78, speed: 19, size: 3 },
              { x: 82, base: 60, speed: 25, size: 2 },
              { x: 52, base: 82, speed: 14, size: 2.5 },
            ].map((p, idx) => {
              const yOffset = ((playheadSec * p.speed + idx * 13) % 58);
              return (
                <span
                  key={idx}
                  className="absolute rounded-full"
                  style={{
                    left: `${p.x}%`,
                    top: `${p.base - yOffset}%`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: idx % 2 === 0 ? '#C4956A' : '#F2F2ED',
                    opacity: 0.34,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* CAMADA Z1: Palco Visual Principal (Com Camera Lens Blur DOF nas transições) */}
        {isLayerVisible('Z1') && (
          <div
            className="absolute inset-x-4 top-[168px] bottom-[118px] z-10 flex flex-col justify-center"
            style={{
              filter: currentBlurPx > 0.2 ? `blur(${currentBlurPx}px)` : 'none',
              transform: `translateY(${currentWhipTranslateY}px)`,
              transition: 'filter 60ms linear, transform 80ms linear',
            }}
          >
            {currentScene.rigType === 'diegetic_comment_dm_rig' ? (
              /* FECHAMENTO DIEGÉTICO (29s–35s): Card Prévia DM + Campo Comentário + Cursor */
              <div className="space-y-2.5">
                {/* Card Prévia do Material na DM (#1A1D21) */}
                <div
                  className="rounded-2xl bg-[#1A1D21] border border-[#282C33] p-3.5 transition-all duration-200"
                  style={{
                    opacity: dmCardExpanded ? 1 : 0.22,
                    transform: dmCardExpanded ? 'scale(1) translateY(0px)' : 'scale(0.95) translateY(8px)',
                  }}
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#282C33]">
                    <span className="font-mono text-[9px] tracking-wider uppercase px-1.5 py-0.5 rounded bg-[#C4956A]/15 border border-[#C4956A] text-[#C4956A]">
                      ENVIO AUTOMÁTICO · DM
                    </span>
                    <span className="font-mono text-[9px] text-[#8C8F94]">PDF + .PY</span>
                  </div>
                  <p className="text-[11.5px] font-semibold text-[#F2F2ED] mb-1.5">
                    {run.request.ctaResource}
                  </p>
                  <ul className="space-y-1 text-[10px] text-[#8C8F94]">
                    {(currentScene.dmDeliverableBullets ?? run.masterPlan.dmPreviewTopics).map(
                      (item) => (
                        <li key={item} className="truncate text-[#D5D7DC]">
                          {item}
                        </li>
                      )
                    )}
                  </ul>
                </div>

                {/* Barra Minimalista de Comentário + Cursor Vetorial */}
                <div className="relative rounded-xl bg-[#14171A] border border-[#282C33] px-3 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <span className="text-[#8C8F94]">Comentário:</span>
                    <span className="text-[#F2F2ED] font-semibold tracking-wider">
                      {typedSubstring || '...'}
                    </span>
                    <span className="w-1.5 h-3.5 bg-[#C4956A] inline-block" />
                  </div>
                  <span
                    className="px-2.5 py-1 rounded text-[10px] font-semibold bg-[#C4956A] text-[#090B0D] transition-transform duration-150"
                    style={{
                      transform: buttonClicked ? 'scale(0.88)' : 'scale(1)',
                    }}
                  >
                    Publicar
                  </span>

                  {/* Cursor Vetorial Deslizante */}
                  <svg
                    viewBox="0 0 16 16"
                    className="w-4 h-4 absolute pointer-events-none transition-all duration-200"
                    style={{
                      right: effectiveElapsed > 1.35 ? '18px' : '110px',
                      bottom: effectiveElapsed > 1.35 ? '-4px' : '-10px',
                    }}
                  >
                    <path
                      d="M2 1 L13 7 L8 8.5 L10 14 L7.5 15 L5.5 9.5 L2 12 Z"
                      fill="#F2F2ED"
                      stroke="#090B0D"
                      strokeWidth="1"
                    />
                  </svg>
                </div>
              </div>
            ) : currentScene.rigType === 'odometer_queue_roll' ? (
              /* RIG ODÔMETRO Z-SPACE (Roleta Vertical de Lotes na Fila FIFO) */
              <div className="rounded-2xl bg-[#1A1D21] border border-[#282C33] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9.5px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#C4956A]/15 border border-[#C4956A] text-[#C4956A]">
                    {run.request.assetLabel}
                  </span>
                  <span className="font-mono text-[9px] text-[#8C8F94] uppercase">
                    LIVRO CENTRAL · FIFO
                  </span>
                </div>

                {/* Slot Machine Rectangular Mask */}
                <div className="rounded-xl bg-[#14171A] border border-[#282C33] py-3.5 px-3 text-center">
                  <div className="font-mono text-[32px] leading-none font-semibold tabular-nums text-[#F2F2ED] tracking-tight flex items-center justify-center gap-1.5">
                    <span>{currentOdometerVal}</span>
                    <span className="w-2 h-2 rounded-full bg-[#C4956A]" />
                  </div>
                  <p className="font-mono text-[9.5px] tracking-wider text-[#8C8F94] mt-1.5 uppercase">
                    {currentScene.odometerUnit || 'CONTRATOS NA SUA FRENTE'}
                  </p>
                </div>

                {/* Queue Depletion Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[9px] text-[#8C8F94] tabular-nums">
                    <span>CONSUMIDO: {odoFrom - currentOdometerVal} LOTES</span>
                    <span className="text-[#C4956A]">EXAUSTÃO VENDEDORA</span>
                  </div>
                  <div className="h-2 rounded bg-[#090B0D] border border-[#282C33] overflow-hidden">
                    <div
                      className="h-full bg-[#C4956A]"
                      style={{
                        width: `${Math.min(100, Math.round(((odoFrom - currentOdometerVal) / Math.max(1, odoFrom)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : currentScene.rigType === 'validity_matrix_dual' ? (
              /* RIG MATRIZ DE VALIDADE & CONTRAEXEMPLO */
              <div className="rounded-2xl bg-[#1A1D21] border border-[#282C33] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9.5px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#C4956A]/15 border border-[#C4956A] text-[#C4956A]">
                    CONDIÇÃO DE VALIDADE
                  </span>
                  <span className="font-mono text-[9px] text-[#8C8F94]">REGRA +1 TICK</span>
                </div>

                <div className="rounded-xl bg-[#14171A] border border-[#282C33] p-2.5 space-y-1">
                  <div className="flex items-center justify-between font-mono text-[9.5px]">
                    <span className="text-[#F2F2ED] font-semibold">LIVRO FIFO PURO</span>
                    <span className="text-[#C4956A]">ES · NQ · WIN · WDO</span>
                  </div>
                  <p className="text-[10.5px] text-[#8C8F94] leading-snug">
                    Prioridade estrita preço-tempo. Exige negociar 1 tick além no backtest.
                  </p>
                </div>

                <div
                  className="rounded-xl bg-[#14171A] border border-[#282C33] p-2.5 space-y-1 transition-opacity duration-200"
                  style={{ opacity: effectiveElapsed >= 1.1 ? 1 : 0.45 }}
                >
                  <div className="flex items-center justify-between font-mono text-[9.5px]">
                    <span className="text-[#8C8F94] font-semibold">EXCEÇÃO · PRO-RATA</span>
                    <span className="text-[#8C8F94]">SOFR · TAXAS CURTAS</span>
                  </div>
                  <p className="text-[10.5px] text-[#8C8F94] leading-snug">
                    Tamanho do lote altera o rateio mesmo chegando depois na fila.
                  </p>
                </div>
              </div>
            ) : (
              /* PALCO PADRÃO DE CANDLES INSTITUCIONAIS + TRIM STRIKE OPCIONAL */
              <div className="rounded-2xl bg-[#1A1D21] border border-[#282C33] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.06em] px-2 py-0.5 rounded bg-[#C4956A]/16 border border-[#C4956A] text-[#C4956A]">
                    {run.request.assetLabel}
                  </span>
                  <span className="font-mono text-[9px] text-[#8C8F94]">
                    VELAS #F2F2ED / #383D47
                  </span>
                </div>

                {currentScene.strikeOutText && (
                  <div className="relative rounded-lg bg-[#14171A] border border-[#282C33] px-2.5 py-1.5 text-center overflow-hidden">
                    <span className="font-mono text-[9.5px] text-[#8C8F94]">
                      {currentScene.strikeOutText}
                    </span>
                    {/* Trim Paths Copper Strike-Through */}
                    <span
                      className="absolute left-2 right-2 top-1/2 h-[2px] bg-[#C4956A] origin-left"
                      style={{
                        transform: `scaleX(${easeOutCobre(Math.min(1, Math.max(0, (effectiveElapsed - 0.65) / 0.35)))})`,
                      }}
                    />
                  </div>
                )}

                <InstitutionalCandlestickSvg
                  scene={currentScene}
                  sceneElapsedSec={effectiveElapsed}
                />
              </div>
            )}
          </div>
        )}

        {/* CAMADA Z3: Objeto-Âncora Persistente 100% Nítido (NUNCA recebe desfoque!) */}
        {isLayerVisible('Z3') && (
          <div
            className="absolute inset-x-5 z-30 pointer-events-none transition-all duration-300"
            style={{
              top:
                currentScene.rigType === 'diegetic_comment_dm_rig' ? '132px' : '432px',
              transform: `scale(${currentScene.anchorState.scale})`,
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div className="rounded-xl bg-[#14171A]/95 border border-[#C4956A]/65 px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-xs bg-[#C4956A] shrink-0" />
                  <span className="font-mono text-[9.5px] font-semibold text-[#F2F2ED] truncate">
                    {run.masterPlan.persistentAnchor.title}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {currentScene.anchorState.attachedStickers.map((st) => (
                    <span
                      key={st}
                      className="font-mono text-[8px] px-1 py-0.2 rounded bg-[#1A1D21] border border-[#282C33] text-[#8C8F94]"
                    >
                      {st}
                    </span>
                  ))}
                </div>
              </div>
              <span className="font-mono text-[9px] font-semibold text-[#C4956A] whitespace-nowrap tabular-nums">
                {currentScene.anchorState.statusBadge}
              </span>
            </div>
          </div>
        )}

        {/* CAMADA Z4: HUD Superior + Karaokê Técnico 4-Estados + Marca d'Água Diagonal Anti-Cópia */}
        {isLayerVisible('Z4') && (
          <>
            {/* Faixa 1: HUD Superior Fixo (Y=110–170px equiv) */}
            <div className="absolute top-4 inset-x-4 z-40 flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#8C8F94] font-medium">
                {run.request.brandName}
              </span>
              <span className="font-mono text-[9.5px] tracking-[0.06em] uppercase px-2 py-0.5 rounded border border-[#282C33] bg-[#14171A]/90 text-[#8C8F94]">
                [ {currentScene.credibilityStamp} ]
              </span>
            </div>

            {/* Faixa 2: Zona de Legenda "Karaokê Técnico" (4 Estados de Palavra) */}
            <div className="absolute top-[52px] inset-x-4 h-[108px] z-40 flex items-center justify-center text-center px-2">
              <p className="font-reel text-[21px] leading-[1.16] tracking-[-0.02em] flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
                {words.map((word, wIdx) => {
                  const cleanWord = word.replace(/[.,?!:;]/g, '').toLowerCase();
                  const cleanHighlight = currentScene.highlightWord
                    .replace(/[.,?!:;]/g, '')
                    .toLowerCase();
                  const isKeyword =
                    cleanHighlight.length > 0 && cleanWord === cleanHighlight;

                  const isFuture = wIdx > activeWordIdx;
                  const isCurrent = wIdx === activeWordIdx;

                  if (isFuture) {
                    return (
                      <span
                        key={`${currentScene.sceneNumber}-${wIdx}`}
                        className="opacity-0 pointer-events-none select-none"
                      >
                        {word}
                      </span>
                    );
                  }

                  if (isKeyword) {
                    return (
                      <span
                        key={`${currentScene.sceneNumber}-${wIdx}-kw`}
                        className="relative inline-block px-2 py-0.5 mx-0.5 font-extrabold text-[#C4956A] animate-copper-snap"
                        style={{
                          border: '2px solid #C4956A',
                          backgroundColor: 'rgba(196, 149, 106, 0.14)',
                        }}
                      >
                        {twoCirclesMode ? (
                          <>
                            <span className="absolute -top-1.5 -left-1.5 w-2.5 h-2.5 rounded-full bg-[#C4956A] border-[1.5px] border-[#F2F2ED]" />
                            <span className="absolute -bottom-1.5 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#C4956A] border-[1.5px] border-[#F2F2ED]" />
                          </>
                        ) : (
                          <>
                            <span className="absolute -top-1 -left-1 w-2 h-2 bg-[#C4956A]" />
                            <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#C4956A]" />
                            <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#C4956A]" />
                            <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#C4956A]" />
                          </>
                        )}
                        {word}
                      </span>
                    );
                  }

                  if (isCurrent) {
                    return (
                      <span
                        key={`${currentScene.sceneNumber}-${wIdx}`}
                        className="font-extrabold text-[#F2F2ED]"
                      >
                        {word}
                      </span>
                    );
                  }

                  // Estado 3: Palavra que já passou -> cai para cinza #6E7178 / #8C8F94 (45% opacidade, peso Regular)
                  return (
                    <span
                      key={`${currentScene.sceneNumber}-${wIdx}`}
                      className="font-normal text-[#8C8F94]/50 transition-colors duration-75"
                    >
                      {word}
                    </span>
                  );
                })}
              </p>
            </div>

            {/* Marca d'Água Anti-Cópia Dinâmica (~22% opacidade em trajetória diagonal contínua) */}
            <div
              aria-hidden="true"
              className="absolute z-40 pointer-events-none font-mono text-[8.5px] tracking-[0.2em] uppercase text-[#F2F2ED]/22 whitespace-nowrap"
              style={{
                left: `${watermarkPos.xPct}%`,
                top: `${watermarkPos.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              [C] {run.request.brandName}
            </div>
          </>
        )}

        {/* Faixa 4: Zona Morta da Plataforma (Y = 1480–1920px equiv) + Guia Técnico Opcional */}
        {showSafeZones && (
          <div className="absolute inset-0 z-50 pointer-events-none font-mono text-[8px]">
            <div className="absolute top-3 inset-x-3 h-8 border border-dashed border-[#C4956A]/45 flex items-end justify-end px-1 text-[#C4956A]">
              FAIXA 1 · HUD (Y 110–170)
            </div>
            <div className="absolute top-[50px] inset-x-3 h-[110px] border border-dashed border-[#C4956A]/45 flex items-end justify-end px-1 text-[#C4956A]">
              FAIXA 2 · KARAOKÊ (Y 220–500)
            </div>
            <div className="absolute bottom-0 inset-x-0 h-[84px] bg-[#DC2626]/15 border-t border-dashed border-[#F87171]/60 flex items-center justify-center text-[#FCA5A5]">
              FAIXA 4 · ZONA MORTA UI REELS/TIKTOK (LIVRE DE DADOS)
            </div>
          </div>
        )}

        {/* Scrubber Fino na Base Extrema */}
        <div className="absolute bottom-2 inset-x-4 z-40 space-y-1">
          <div className="flex items-center justify-between font-mono text-[8.5px] text-[#8C8F94]/80 tabular-nums">
            <span>Z-SPACE 60FPS</span>
            <span>
              {playheadSec.toFixed(1)}s / {totalSec.toFixed(0)}s ({Math.round(sceneProgress * 100)}%)
            </span>
          </div>
          <div className="h-1 w-full bg-[#1A1D21] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#C4956A] origin-left"
              style={{ transform: `scaleX(${Math.min(1, playheadSec / totalSec)})` }}
            />
          </div>
        </div>
      </div>

      {/* Controles Profissionais do Monitor Z-Space */}
      <div className="w-[316px] mt-3 space-y-2.5">
        {/* Isolador de Camadas Z0-Z4 + Guia Safe Zone */}
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 bg-[#14171A] border border-[#282C33] rounded-lg p-0.5">
            {(['ALL', 'Z1', 'Z2', 'Z3', 'Z4'] as const).map((layerKey) => (
              <button
                key={layerKey}
                type="button"
                onClick={() => setIsolatedLayer(layerKey)}
                className={`px-2 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isolatedLayer === layerKey
                    ? 'bg-[#C4956A] text-[#090B0D] font-semibold'
                    : 'text-[#8C8F94] hover:text-[#F2F2ED]'
                }`}
                title={`Isolar camada ${layerKey}`}
              >
                {layerKey === 'ALL' ? 'Z0–Z4' : layerKey}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSafeZones((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[10.5px] font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              showSafeZones
                ? 'border-[#C4956A] text-[#C4956A] bg-[#C4956A]/10'
                : 'border-[#282C33] text-[#8C8F94] hover:text-[#F2F2ED]'
            }`}
            title="Exibir margens de segurança 1080x1920"
          >
            <Eye className="w-3 h-3" />
            Margens
          </button>
        </div>

        {/* Transport Play / Reset / Foley */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#C4956A] text-[#090B0D] hover:bg-[#d2a57c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pausar Master' : 'Rodar Preview 60fps'}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              aria-label="Reiniciar em 00:00"
              className="p-2 rounded-lg border border-[#282C33] text-[#8C8F94] hover:text-[#F2F2ED] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSfxEnabled((v) => !v)}
              aria-label="Alternar SFX secos"
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                sfxEnabled
                  ? 'border-[#C4956A]/60 text-[#C4956A]'
                  : 'border-[#282C33] text-[#8C8F94]'
              }`}
              title="Foley & UI SFX Secos"
            >
              {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>

          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#8C8F94] tabular-nums">
            <Layers className="w-3 h-3 text-[#C4956A]" />
            DOF {currentBlurPx.toFixed(0)}px
          </span>
        </div>

        {/* Seletor das 6 Cenas */}
        <div className="grid grid-cols-6 gap-1">
          {run.scenes.map((sc, idx) => {
            const active = idx === activeSceneIndex;
            return (
              <button
                key={sc.sceneNumber}
                type="button"
                onClick={() => handleJumpScene(idx)}
                className={`py-1.5 rounded text-[11px] font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1A1D21] text-[#C4956A] border border-[#C4956A] font-semibold'
                    : 'bg-[#14171A] text-[#8C8F94] border border-[#282C33] hover:text-[#F2F2ED]'
                }`}
              >
                C{sc.sceneNumber}
              </button>
            );
          })}
        </div>

        {/* Botão Síntese Locução Dry Gemini TTS */}
        <button
          type="button"
          onClick={onRequestSynthesizeReelVoice}
          disabled={isSynthesizingVoice}
          className="w-full py-2 px-3 rounded-lg border border-[#282C33] bg-[#14171A] hover:border-[#C4956A]/60 text-xs font-medium text-[#F2F2ED] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
        >
          {isSynthesizingVoice
            ? 'Sintetizando Locução Dry 24kHz...'
            : reelAudioUrl
              ? `Locução Dry Pronta (${run.narration.voiceName}) · Regerar`
              : `Sintetizar Locução Dry (${run.narration.voiceName} · Gemini TTS)`}
        </button>
      </div>
    </div>
  );
};
