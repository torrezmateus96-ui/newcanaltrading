import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Layers, Pause, Play, RotateCcw, Volume2, VolumeX, Zap } from 'lucide-react';
import type {
  ProductionRunResult,
  ReelScene,
  SfxType,
  TransitionType,
} from '../types/production.ts';
import { labSoundEngine } from '../utils/soundEngine.ts';

interface ReelPlayer916Props {
  run: ProductionRunResult;
  activeSceneIndex: number;
  onSelectScene: (index: number) => void;
  reelAudioUrl: string | null;
  onRequestSynthesizeReelVoice: () => void;
  isSynthesizingVoice: boolean;
}

const LOGICAL_W = 316;
const LOGICAL_H = 562;

const TRANSITION_LABELS: Record<TransitionType, string> = {
  snap_zoom_cold_open: 'SNAP COLD OPEN',
  whip_pan_vertical_dof: 'WHIP VERTICAL DOF',
  zoom_zspace_odometer: 'HYPER-ZOOM Z-SPACE',
  whip_pan_lateral_laser: 'WHIP LASER LATERAL',
  shutter_flash_dissolve: 'LEICA SHUTTER CUT',
  ui_rig_perspective_dock: 'DOCK PERSPECTIVA Z3',
  cut_clean_anchor: 'CORTE ÂNCORA Z3',
  particle_bridge_dissolve: 'PARTICLE BRIDGE',
  ui_rig_expand: 'UI RIG EXPAND',
};

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function easeOutCobre(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3.8);
}

function easeInQuad(t: number): number {
  const c = clamp01(t);
  return c * c;
}

function springOvershoot(t: number, tension = 1.24): number {
  const c = clamp01(t);
  const s = c - 1;
  return 1 + s * s * ((tension + 1) * s + tension);
}

function transitionSfxFor(transition: TransitionType): SfxType {
  switch (transition) {
    case 'snap_zoom_cold_open':
      return 'impact_cold_open';
    case 'zoom_zspace_odometer':
      return 'zoom_zspace_punch';
    case 'shutter_flash_dissolve':
      return 'shutter_flash_cut';
    case 'ui_rig_perspective_dock':
    case 'ui_rig_expand':
      return 'ui_dock_transition';
    case 'whip_pan_vertical_dof':
    case 'whip_pan_lateral_laser':
    default:
      return 'whip_whoosh_dof';
  }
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawSceneRigZ1(
  ctx: CanvasRenderingContext2D,
  run: ProductionRunResult,
  scene: ReelScene,
  sceneElapsed: number
): void {
  const cardX = 16;
  const cardY = 172;
  const cardW = LOGICAL_W - 32;
  const cardH = 242;

  if (scene.rigType === 'diegetic_comment_dm_rig') {
    // Cena 6: Diegetic Comment Bar + Vector Cursor + Spring-Expanding DM Preview Card
    const ctaWord = run.request.ctaKeyword || 'FILA';
    const typeProgress = clamp01((sceneElapsed - 0.18) / 0.95);
    const typedCount = Math.min(ctaWord.length, Math.floor(typeProgress * (ctaWord.length + 0.8)));
    const typedStr = ctaWord.slice(0, typedCount);

    const clickElapsed = sceneElapsed - 1.95;
    const isClicking = clickElapsed >= 0 && clickElapsed <= 0.22;
    const dmExpandT = clamp01((sceneElapsed - 2.05) / 0.34);
    const dmScale = dmExpandT > 0 ? 0.92 + 0.08 * springOvershoot(dmExpandT, 1.45) : 0.92;
    const dmAlpha = dmExpandT > 0 ? clamp01(0.24 + dmExpandT * 0.76) : 0.22;

    // 1. Upper DM Automatic Preview Card (#1A1D21)
    ctx.save();
    const dmCenterX = cardX + cardW / 2;
    const dmCenterY = 278;
    ctx.translate(dmCenterX, dmCenterY);
    ctx.scale(dmScale, dmScale);
    ctx.translate(-dmCenterX, -dmCenterY);
    ctx.globalAlpha = dmAlpha;

    drawRoundedRect(ctx, cardX, 208, cardW, 146, 14);
    ctx.fillStyle = '#1A1D21';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = dmExpandT > 0.2 && dmExpandT < 0.85 ? '#C4956A' : '#282C33';
    ctx.stroke();

    // Header badge
    drawRoundedRect(ctx, cardX + 12, 220, 126, 17, 4);
    ctx.fillStyle = 'rgba(196, 149, 106, 0.16)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#C4956A';
    ctx.stroke();

    ctx.fillStyle = '#C4956A';
    ctx.font = '600 8.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ENVIO AUTOMÁTICO · DM', cardX + 18, 231.5);

    ctx.fillStyle = '#8C8F94';
    ctx.textAlign = 'right';
    ctx.fillText('PDF + .PY', cardX + cardW - 12, 231.5);

    ctx.strokeStyle = '#282C33';
    ctx.beginPath();
    ctx.moveTo(cardX + 12, 244);
    ctx.lineTo(cardX + cardW - 12, 244);
    ctx.stroke();

    // Resource Title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F2F2ED';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    const titleStr =
      run.request.ctaResource.length > 36
        ? `${run.request.ctaResource.slice(0, 35)}…`
        : run.request.ctaResource;
    ctx.fillText(titleStr, cardX + 12, 261);

    // 3 Concrete DM Deliverables
    const bullets = scene.dmDeliverableBullets ?? run.masterPlan.dmPreviewTopics;
    bullets.slice(0, 3).forEach((b, idx) => {
      const by = 281 + idx * 21;
      const bulletReveal = clamp01((sceneElapsed - (2.12 + idx * 0.14)) / 0.24);
      ctx.save();
      ctx.globalAlpha = dmAlpha * (0.35 + 0.65 * bulletReveal);
      ctx.fillStyle = '#C4956A';
      ctx.fillRect(cardX + 12, by - 5, 4, 4);

      ctx.fillStyle = '#D5D7DC';
      ctx.font = '400 9.6px "Plus Jakarta Sans", sans-serif';
      const clipped = b.length > 40 ? `${b.slice(0, 39)}…` : b;
      ctx.fillText(clipped, cardX + 22, by);
      ctx.restore();
    });
    ctx.restore();

    // 2. Lower Diegetic Comment Input Bar (#14171A)
    const barY = 366;
    const barH = 42;
    drawRoundedRect(ctx, cardX, barY, cardW, barH, 11);
    ctx.fillStyle = '#14171A';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#282C33';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#8C8F94';
    ctx.fillText('Comentário:', cardX + 12, barY + 24.5);

    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F2F2ED';
    const displayTyped = typedStr || '';
    ctx.fillText(displayTyped, cardX + 86, barY + 24.5);
    const typedWidth = ctx.measureText(displayTyped).width;

    // Blinking Copper Block Cursor
    if (Math.floor(sceneElapsed * 4.5) % 2 === 0 || typedCount < ctaWord.length) {
      ctx.fillStyle = '#C4956A';
      ctx.fillRect(cardX + 88 + typedWidth, barY + 14, 5, 13);
    }

    // Copper "Publicar" Button with tactile depression on click
    const btnW = 62;
    const btnH = 24;
    const btnX = cardX + cardW - btnW - 9;
    const btnY = barY + 9;
    const btnScale = isClicking ? 0.86 : 1;

    ctx.save();
    ctx.translate(btnX + btnW / 2, btnY + btnH / 2);
    ctx.scale(btnScale, btnScale);
    ctx.translate(-(btnX + btnW / 2), -(btnY + btnH / 2));

    drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 6);
    ctx.fillStyle = '#C4956A';
    ctx.fill();

    ctx.fillStyle = '#090B0D';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Publicar', btnX + btnW / 2, btnY + 15.5);
    ctx.restore();

    // Click ripple ring when Publicar is clicked
    if (clickElapsed > 0 && clickElapsed < 0.42) {
      const rp = clickElapsed / 0.42;
      ctx.save();
      ctx.beginPath();
      ctx.arc(btnX + btnW / 2, btnY + btnH / 2, 8 + rp * 22, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(196, 149, 106, ${(1 - rp) * 0.85})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Smooth Bezier Vector Pointer Cursor gliding to "Publicar"
    const cursorMoveT = easeOutCobre(clamp01((sceneElapsed - 1.2) / 0.68));
    const curX = cardX + 135 + (btnX + 34 - (cardX + 135)) * cursorMoveT;
    const curY = barY + 38 + (btnY + 15 - (barY + 38)) * cursorMoveT;

    ctx.save();
    ctx.translate(curX, curY);
    if (isClicking) ctx.scale(0.88, 0.88);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(11, 6.2);
    ctx.lineTo(6.3, 7.6);
    ctx.lineTo(8.4, 13.2);
    ctx.lineTo(6.1, 14.1);
    ctx.lineTo(4.0, 8.6);
    ctx.lineTo(0.4, 11.2);
    ctx.closePath();
    ctx.fillStyle = '#F2F2ED';
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = '#090B0D';
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Standard Outer Institutional Card (#1A1D21)
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = '#1A1D21';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#282C33';
  ctx.stroke();

  // Subtle top specular hairline
  ctx.strokeStyle = 'rgba(242, 242, 237, 0.06)';
  ctx.beginPath();
  ctx.moveTo(cardX + 16, cardY + 1);
  ctx.lineTo(cardX + cardW - 16, cardY + 1);
  ctx.stroke();

  // Asset Copper Pill + Technical Tag
  const pillText = run.request.assetLabel || 'ES · 1M';
  ctx.font = '600 9px "JetBrains Mono", monospace';
  const pillW = Math.max(54, ctx.measureText(pillText).width + 16);
  drawRoundedRect(ctx, cardX + 14, cardY + 13, pillW, 18, 4);
  ctx.fillStyle = 'rgba(196, 149, 106, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#C4956A';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#C4956A';
  ctx.textAlign = 'left';
  ctx.fillText(pillText, cardX + 22, cardY + 25);

  if (scene.rigType === 'odometer_queue_roll') {
    // Cena 3: Mechanical Split-Flap 3-Drum Odometer Vault
    ctx.fillStyle = '#8C8F94';
    ctx.textAlign = 'right';
    ctx.font = '500 8.8px "JetBrains Mono", monospace';
    ctx.fillText('LIVRO CENTRAL · FIFO', cardX + cardW - 14, cardY + 25);

    const odoFrom = scene.odometerFrom ?? 640;
    const odoTo = scene.odometerTo ?? 412;
    const rollT = easeOutCobre(clamp01((sceneElapsed - 0.25) / 1.35));
    const continuousVal = odoFrom + (odoTo - odoFrom) * rollT;
    const displayInt = Math.round(continuousVal);

    // Recessed Vault Frame (#14171A)
    const vaultX = cardX + 14;
    const vaultY = cardY + 42;
    const vaultW = cardW - 28;
    const vaultH = 122;
    drawRoundedRect(ctx, vaultX, vaultY, vaultW, vaultH, 12);
    ctx.fillStyle = '#14171A';
    ctx.fill();
    ctx.strokeStyle = '#282C33';
    ctx.stroke();

    // 3 Individual Vertical Rolling Digit Drums (Hundreds, Tens, Ones)
    const drumW = 44;
    const drumH = 62;
    const drumGap = 8;
    const totalDrumsW = drumW * 3 + drumGap * 2;
    const startDrumX = vaultX + (vaultW - totalDrumsW) / 2;
    const drumY = vaultY + 16;

    const absVal = Math.max(0, continuousVal);
    const digitPositions = [
      Math.floor(absVal / 100) + ((absVal % 100) > 99 ? (absVal % 1) : 0),
      (absVal / 10) % 10,
      absVal % 10,
    ];

    digitPositions.forEach((pos, dIdx) => {
      const dx = startDrumX + dIdx * (drumW + drumGap);
      ctx.save();
      drawRoundedRect(ctx, dx, drumY, drumW, drumH, 7);
      ctx.fillStyle = '#090B0D';
      ctx.fill();
      ctx.strokeStyle = rollT > 0.02 && rollT < 0.98 ? 'rgba(196,149,106,0.55)' : '#282C33';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.clip();

      const baseDigit = Math.floor(pos);
      const frac = dIdx === 0 ? clamp01((Math.abs(odoFrom - continuousVal) < 2 ? 0 : (pos % 1))) : pos - baseDigit;

      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let offset = -1; offset <= 2; offset++) {
        const digitNum = (((baseDigit + offset) % 10) + 10) % 10;
        const dy = drumY + drumH / 2 + (offset - frac) * 40;
        const distRatio = Math.min(1, Math.abs(dy - (drumY + drumH / 2)) / 32);
        ctx.fillStyle =
          distRatio < 0.35
            ? '#F2F2ED'
            : `rgba(140, 143, 148, ${Math.max(0.15, 0.65 - distRatio * 0.5)})`;
        ctx.fillText(String(digitNum), dx + drumW / 2, dy + 1);
      }

      // Split-flap horizontal center hairline
      ctx.strokeStyle = 'rgba(9, 11, 13, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(dx, drumY + drumH / 2);
      ctx.lineTo(dx + drumW, drumY + drumH / 2);
      ctx.stroke();

      // Cylindrical Top & Bottom Depth Vignette
      const grad = ctx.createLinearGradient(0, drumY, 0, drumY + drumH);
      grad.addColorStop(0, 'rgba(9, 11, 13, 0.82)');
      grad.addColorStop(0.24, 'rgba(9, 11, 13, 0)');
      grad.addColorStop(0.76, 'rgba(9, 11, 13, 0)');
      grad.addColorStop(1, 'rgba(9, 11, 13, 0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(dx, drumY, drumW, drumH);
      ctx.restore();
    });

    // Copper mechanical lock indicator dot
    ctx.beginPath();
    ctx.arc(startDrumX + totalDrumsW + 12, drumY + drumH / 2, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = rollT >= 0.98 ? '#C4956A' : 'rgba(196, 149, 106, 0.45)';
    ctx.fill();

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8C8F94';
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillText(
      (scene.odometerUnit || 'CONTRATOS NA SUA FRENTE').toUpperCase(),
      vaultX + vaultW / 2,
      vaultY + 102
    );

    // Queue Depletion Bar
    const consumed = Math.max(0, odoFrom - displayInt);
    const pct = clamp01(consumed / Math.max(1, odoFrom));
    const barY = cardY + 184;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8C8F94';
    ctx.font = '500 8.8px "JetBrains Mono", monospace';
    ctx.fillText(`CONSUMIDO: ${consumed} LOTES`, vaultX, barY);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#C4956A';
    ctx.fillText('EXAUSTÃO VENDEDORA', vaultX + vaultW, barY);

    drawRoundedRect(ctx, vaultX, barY + 8, vaultW, 9, 4);
    ctx.fillStyle = '#090B0D';
    ctx.fill();
    ctx.strokeStyle = '#282C33';
    ctx.stroke();

    if (pct > 0.01) {
      drawRoundedRect(ctx, vaultX + 1, barY + 9, Math.max(6, (vaultW - 2) * pct), 7, 3);
      ctx.fillStyle = '#C4956A';
      ctx.fill();
    }
    return;
  }

  if (scene.rigType === 'validity_matrix_dual') {
    // Cena 5: Validity Condition + Counter-Example Dual Matrix
    ctx.fillStyle = '#8C8F94';
    ctx.textAlign = 'right';
    ctx.font = '500 8.8px "JetBrains Mono", monospace';
    ctx.fillText('REGRA +1 TICK', cardX + cardW - 14, cardY + 25);

    const card1T = springOvershoot(clamp01((sceneElapsed - 0.12) / 0.34), 1.2);
    const card2T = springOvershoot(clamp01((sceneElapsed - 0.92) / 0.36), 1.25);

    // Row 1: Pure FIFO Book
    ctx.save();
    const r1Y = cardY + 44 + (1 - clamp01(card1T)) * 12;
    ctx.globalAlpha = clamp01(sceneElapsed / 0.22);
    drawRoundedRect(ctx, cardX + 14, r1Y, cardW - 28, 86, 10);
    ctx.fillStyle = '#14171A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(196, 149, 106, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F2F2ED';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillText('LIVRO FIFO PURO', cardX + 24, r1Y + 21);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#C4956A';
    ctx.fillText('ES · NQ · WIN · WDO', cardX + cardW - 24, r1Y + 21);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#D5D7DC';
    ctx.font = '400 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Prioridade estrita preço-tempo na fila.', cardX + 24, r1Y + 44);
    ctx.fillStyle = '#8C8F94';
    ctx.fillText('Exige negociar 1 tick além no backtest.', cardX + 24, r1Y + 62);
    ctx.restore();

    // Row 2: Pro-Rata Exception
    ctx.save();
    const r2Alpha = sceneElapsed >= 0.88 ? clamp01((sceneElapsed - 0.88) / 0.25) : 0.32;
    const r2Y = cardY + 140 + (1 - clamp01(card2T)) * 10;
    ctx.globalAlpha = r2Alpha;
    drawRoundedRect(ctx, cardX + 14, r2Y, cardW - 28, 84, 10);
    ctx.fillStyle = '#14171A';
    ctx.fill();
    ctx.strokeStyle = '#282C33';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#D5D7DC';
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillText('EXCEÇÃO · PRO-RATA', cardX + 24, r2Y + 21);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C8F94';
    ctx.fillText('SOFR · TAXAS CURTAS', cardX + cardW - 24, r2Y + 21);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8C8F94';
    ctx.font = '400 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Tamanho do lote altera o rateio mesmo', cardX + 24, r2Y + 44);
    ctx.fillText('chegando depois na fila de ofertas.', cardX + 24, r2Y + 62);
    ctx.restore();
    return;
  }

  // Standard Institutional Candlestick Stage (Cenas 1, 2, 4) + Optional Trim-Paths Myth Strike
  ctx.fillStyle = '#8C8F94';
  ctx.textAlign = 'right';
  ctx.font = '500 8.5px "JetBrains Mono", monospace';
  ctx.fillText('OHLC · ZERO VERDE/VERMELHO', cardX + cardW - 14, cardY + 25);

  let chartTop = cardY + 42;
  let chartBottom = cardY + cardH - 22;

  if (scene.strikeOutText) {
    // Cena 2: Trim-Paths Ruling-Pen Copper Strike-Through Box
    const mythBoxX = cardX + 14;
    const mythBoxY = cardY + 40;
    const mythBoxW = cardW - 28;
    const mythBoxH = 30;
    drawRoundedRect(ctx, mythBoxX, mythBoxY, mythBoxW, mythBoxH, 7);
    ctx.fillStyle = '#14171A';
    ctx.fill();
    ctx.strokeStyle = '#282C33';
    ctx.stroke();

    const strikeProgress = easeOutCobre(clamp01((sceneElapsed - 0.48) / 0.32));
    ctx.fillStyle = strikeProgress > 0.6 ? 'rgba(140, 143, 148, 0.52)' : '#D5D7DC';
    ctx.textAlign = 'center';
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillText(scene.strikeOutText, mythBoxX + mythBoxW / 2, mythBoxY + 18.5);

    if (strikeProgress > 0.01) {
      const lineStartX = mythBoxX + 12;
      const lineEndX = lineStartX + (mythBoxW - 24) * strikeProgress;
      const lineY = mythBoxY + mythBoxH / 2;

      ctx.strokeStyle = '#C4956A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lineStartX, lineY);
      ctx.lineTo(lineEndX, lineY);
      ctx.stroke();

      // Glowing Ruling-Pen Tip while drawing
      if (strikeProgress < 0.99) {
        ctx.beginPath();
        ctx.arc(lineEndX, lineY, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#F2F2ED';
        ctx.fill();
      }
    }

    chartTop = cardY + 80;
  }

  const candles = scene.candles.length
    ? scene.candles
    : [
        { timeLabel: '09:31', open: 5985.0, high: 5985.5, low: 5984.25, close: 5984.5 },
        {
          timeLabel: '09:32',
          open: 5984.5,
          high: 5984.75,
          low: 5984.0,
          close: 5984.75,
          isFocus: true,
        },
        { timeLabel: '09:33', open: 5984.75, high: 5986.25, low: 5984.75, close: 5986.0 },
      ];

  const allPrices = [
    ...candles.flatMap((c) => [c.high, c.low]),
    ...scene.levels.map((l) => l.price),
  ];
  const minP = Math.min(...allPrices);
  const maxP = Math.max(...allPrices);
  const pad = Math.max(0.4, (maxP - minP) * 0.22);
  const domMin = minP - pad;
  const domMax = maxP + pad;
  const domRange = Math.max(0.01, domMax - domMin);

  const plotLeft = cardX + 16;
  const plotRight = cardX + cardW - 28;
  const plotW = plotRight - plotLeft;
  const plotH = chartBottom - chartTop;
  const yForPrice = (p: number) => chartBottom - ((p - domMin) / domRange) * plotH;

  // Subtle horizontal institutional gridlines
  [0.25, 0.5, 0.75].forEach((r) => {
    const gy = chartTop + plotH * r;
    ctx.strokeStyle = 'rgba(242, 242, 237, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotLeft, gy);
    ctx.lineTo(plotRight + 12, gy);
    ctx.stroke();
  });

  // Right-margin live DOM Liquidity Depth Micro-Bars (subtle institutional motion)
  for (let i = 0; i < 6; i++) {
    const ry = chartTop + 10 + (i / 5) * (plotH - 20);
    const pulse = 0.55 + 0.45 * Math.sin(sceneElapsed * 4.2 + i * 1.4);
    const bw = (i === 3 ? 13 : 7) * pulse;
    ctx.fillStyle = i === 3 ? 'rgba(196, 149, 106, 0.42)' : 'rgba(140, 143, 148, 0.22)';
    ctx.fillRect(cardX + cardW - 14 - bw, ry - 1.5, bw, 3);
  }

  // Copper Laser Trigger / Sweep Price Levels
  const levelReveal0 = easeOutCobre(clamp01((sceneElapsed - 0.12) / 0.45));
  const levelReveal1 = easeOutCobre(clamp01((sceneElapsed - 0.82) / 0.42));

  scene.levels.forEach((lv, idx) => {
    const rev = idx === 0 ? levelReveal0 : levelReveal1;
    if (rev <= 0.01) return;
    const ly = yForPrice(lv.price);
    const lxEnd = plotLeft + plotW * rev;

    ctx.save();
    ctx.strokeStyle = '#C4956A';
    ctx.lineWidth = 1.6;
    if (lv.style === 'dashed') {
      ctx.setLineDash([4, 4]);
    }
    ctx.beginPath();
    ctx.moveTo(plotLeft, ly);
    ctx.lineTo(lxEnd, ly);
    ctx.stroke();
    ctx.setLineDash([]);

    if (rev > 0.45) {
      ctx.globalAlpha = clamp01((rev - 0.45) / 0.4);
      ctx.fillStyle = '#C4956A';
      ctx.textAlign = 'right';
      ctx.font = '600 7.8px "JetBrains Mono", monospace';
      ctx.fillText(lv.label, plotRight + 6, Math.max(chartTop + 9, ly - 5));
    }
    ctx.restore();
  });

  // Animated Institutional Candlesticks (#F2F2ED Bullish / #383D47 Bearish / #C4956A Focus)
  const step = (plotW - 18) / Math.max(1, candles.length);
  candles.forEach((c, idx) => {
    const growT = springOvershoot(clamp01((sceneElapsed - idx * 0.09) / 0.36), 1.15);
    const cx = plotLeft + 16 + idx * step + step * 0.32;
    const midP = (c.open + c.close) / 2;
    const yMid = yForPrice(midP);

    const yH = yMid + (yForPrice(c.high) - yMid) * growT;
    const yL = yMid + (yForPrice(c.low) - yMid) * growT;
    const yO = yMid + (yForPrice(c.open) - yMid) * growT;
    const yC = yMid + (yForPrice(c.close) - yMid) * growT;

    const isBull = c.close >= c.open;
    const bodyTop = Math.min(yO, yC);
    const bodyH = Math.max(3.5, Math.abs(yC - yO));

    const strokeCol = c.isFocus ? '#C4956A' : isBull ? '#F2F2ED' : '#8C8F94';
    const fillCol = c.isFocus
      ? 'rgba(196, 149, 106, 0.28)'
      : isBull
        ? '#F2F2ED'
        : '#383D47';

    // Wick
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, yH);
    ctx.lineTo(cx, yL);
    ctx.stroke();

    // Body
    drawRoundedRect(ctx, cx - 7.5, bodyTop, 15, bodyH, 2);
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = strokeCol;
    ctx.stroke();

    // Pulsing Copper Sonar Ring on Focus Wick Touch / Sweep
    if (c.isFocus && sceneElapsed >= 0.42) {
      const cycle = ((sceneElapsed - 0.42) * 1.15) % 1;
      const sonarR = 3.5 + cycle * 14;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, yL, sonarR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(196, 149, 106, ${(1 - cycle) * 0.78})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, yL, 3.3, 0, Math.PI * 2);
      ctx.fillStyle = '#090B0D';
      ctx.fill();
      ctx.strokeStyle = '#C4956A';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Time X-axis label
    ctx.fillStyle = '#8C8F94';
    ctx.textAlign = 'center';
    ctx.font = '500 7.4px "JetBrains Mono", monospace';
    ctx.fillText(c.timeLabel, cx, chartBottom + 13);
  });
}

export const ReelPlayer916: React.FC<ReelPlayer916Props> = ({
  run,
  activeSceneIndex,
  onSelectScene,
  reelAudioUrl,
  onRequestSynthesizeReelVoice,
  isSynthesizingVoice,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [uiPlayheadSec, setUiPlayheadSec] = useState(0);
  const [uiBlurPx, setUiBlurPx] = useState(0);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [isolatedLayer, setIsolatedLayer] = useState<'ALL' | 'Z1' | 'Z2' | 'Z3' | 'Z4'>('ALL');
  const [isScrubbing, setIsScrubbing] = useState(false);

  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const z1CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrubberSvgRef = useRef<SVGSVGElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playheadRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const sfxEnabledRef = useRef<boolean>(true);
  const firedCuesRef = useRef<Set<string>>(new Set());
  const lastWordKeyRef = useRef<string>('');
  const manualPreviewStartRef = useRef<number | null>(null);
  const lastUiSyncRef = useRef<number>(0);

  const totalSec = run.editing.totalDurationSec || 35;
  const currentScene = run.scenes[activeSceneIndex] ?? run.scenes[0];

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    playheadRef.current = 0;
    setUiPlayheadSec(0);
    setUiBlurPx(0);
    firedCuesRef.current.clear();
    lastWordKeyRef.current = '';
    manualPreviewStartRef.current = null;
  }, [run.runId]);

  const renderCompositorFrame = useCallback(
    (sec: number, playingNow: boolean, manualTransElapsed: number | null) => {
      const canvas = mainCanvasRef.current;
      if (!canvas) return;

      const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
      const targetW = LOGICAL_W * dpr;
      const targetH = LOGICAL_H * dpr;

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      if (!z1CanvasRef.current) {
        z1CanvasRef.current = document.createElement('canvas');
      }
      const z1Canvas = z1CanvasRef.current;
      if (z1Canvas.width !== targetW || z1Canvas.height !== targetH) {
        z1Canvas.width = targetW;
        z1Canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      const z1Ctx = z1Canvas.getContext('2d');
      if (!ctx || !z1Ctx) return;

      // Determine active scene & neighboring scenes for J-Cut / Cross-Whip choreography
      let sIdx = run.scenes.findIndex((s) => sec >= s.startSec && sec < s.endSec);
      if (sIdx === -1) sIdx = sec >= totalSec ? run.scenes.length - 1 : activeSceneIndex;
      const scene = run.scenes[sIdx] ?? run.scenes[0];
      const prevScene = sIdx > 0 ? run.scenes[sIdx - 1] : null;

      const sceneDuration = Math.max(0.5, scene.endSec - scene.startSec);
      const rawElapsed = Math.max(0, sec - scene.startSec);

      // Cover state at 0.00s when paused vs live playback / manual transition preview
      const isInitialCoverRest = !playingNow && sec === 0 && manualTransElapsed === null;
      const effectiveElapsed = isInitialCoverRest
        ? sceneDuration * 0.88
        : manualTransElapsed !== null
          ? manualTransElapsed
          : rawElapsed;

      const timeRemaining = Math.max(0, scene.endSec - sec);
      const isLayerOn = (layer: 'Z1' | 'Z2' | 'Z3' | 'Z4') =>
        isolatedLayer === 'ALL' || isolatedLayer === layer;

      // Damped camera impact micro-shake on every scene cut (0..0.14s)
      const cutElapsed = manualTransElapsed !== null ? manualTransElapsed : rawElapsed;
      const shakeActive = !isInitialCoverRest && cutElapsed >= 0 && cutElapsed < 0.15;
      const shakeAmp = shakeActive ? 2.4 * Math.exp(-cutElapsed * 24) : 0;
      const shakeX = shakeAmp * Math.sin(cutElapsed * 115);
      const shakeY = shakeAmp * Math.cos(cutElapsed * 92);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // =========================================================================
      // CAMADA Z0: Deep #090B0D Lab Canvas + 28px Dot Grid + Left X=32 Axis Ruler
      // =========================================================================
      ctx.fillStyle = '#090B0D';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      ctx.fillStyle = 'rgba(242, 242, 237, 0.05)';
      for (let gx = 14; gx < LOGICAL_W; gx += 18) {
        for (let gy = 14; gy < LOGICAL_H; gy += 18) {
          ctx.fillRect(gx, gy, 1, 1);
        }
      }

      // Subtle institutional ruler on left margin
      ctx.strokeStyle = 'rgba(242, 242, 237, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(9, 46);
      ctx.lineTo(9, LOGICAL_H - 64);
      ctx.stroke();
      for (let ty = 56; ty <= LOGICAL_H - 72; ty += 64) {
        ctx.beginPath();
        ctx.moveTo(9, ty);
        ctx.lineTo(14, ty);
        ctx.stroke();
      }

      ctx.translate(shakeX, shakeY);

      // =========================================================================
      // CAMADA Z1: Dual-Buffer Offscreen Motion Compositor + Camera Lens Blur DOF
      // =========================================================================
      const transDur = 0.28;
      const inTransition = !isInitialCoverRest && cutElapsed < transDur;
      const transP = clamp01(cutElapsed / transDur);
      const transEase = easeOutCobre(transP);
      const transSpring = springOvershoot(transP, 1.28);

      // Pre-Cut J-Anticipation in final 0.18s before cut
      const preCutT =
        playingNow && sIdx < run.scenes.length - 1 && timeRemaining < 0.18
          ? easeInQuad(1 - timeRemaining / 0.18)
          : 0;

      const maxDofBlur = Math.max(10, (scene.lensBlurStartPx || 36) * 0.34);
      const inBlur = inTransition ? (1 - transEase) * maxDofBlur : 0;
      const preBlur = preCutT * 8.5;
      const totalZ1BlurPx = Number((inBlur + preBlur).toFixed(1));

      if (isLayerOn('Z1')) {
        z1Ctx.save();
        z1Ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        z1Ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

        const cx = LOGICAL_W / 2;
        const cy = 292;

        // 1A. Outgoing Previous Scene during Cross-Whip / Hyper-Zoom / Dock
        if (inTransition && prevScene && manualTransElapsed === null) {
          const prevDur = Math.max(0.5, prevScene.endSec - prevScene.startSec);
          z1Ctx.save();
          let outAlpha = 1 - transEase;
          let outTx = 0;
          let outTy = 0;
          let outScale = 1.028;

          switch (scene.transitionIn) {
            case 'whip_pan_vertical_dof':
              outTy = -transEase * 290;
              break;
            case 'zoom_zspace_odometer':
              outScale = 1.028 + transEase * 0.68;
              break;
            case 'whip_pan_lateral_laser':
              outTx = -transEase * 285;
              break;
            case 'ui_rig_perspective_dock':
              outScale = 1.028 - transEase * 0.16;
              outTy = -transEase * 95;
              break;
            case 'shutter_flash_dissolve':
            default:
              outScale = 1.028 + transEase * 0.14;
              outAlpha = Math.max(0, 1 - transP * 1.4);
              break;
          }

          z1Ctx.globalAlpha = clamp01(outAlpha);
          z1Ctx.translate(cx + outTx, cy + outTy);
          z1Ctx.scale(outScale, outScale);
          z1Ctx.translate(-cx, -cy);
          drawSceneRigZ1(z1Ctx, run, prevScene, prevDur);
          z1Ctx.restore();
        }

        // 1B. Incoming Current Scene with Kinetic Transition + Continuous Ken Burns Drift
        z1Ctx.save();
        const kenBurnsScale = 1 + clamp01(effectiveElapsed / sceneDuration) * 0.028;
        let inTx = 0;
        let inTy = 0;
        let inScale = kenBurnsScale;
        let inAlpha = 1;

        if (inTransition) {
          switch (scene.transitionIn) {
            case 'snap_zoom_cold_open':
              inScale = 1.26 - 0.26 * transSpring;
              inAlpha = clamp01(transP * 2.4);
              break;
            case 'whip_pan_vertical_dof':
              inTy = (1 - transSpring) * 295;
              inAlpha = clamp01(transP * 2.1);
              break;
            case 'zoom_zspace_odometer':
              inScale = 0.62 + 0.38 * transSpring;
              inAlpha = clamp01(transP * 2.2);
              break;
            case 'whip_pan_lateral_laser':
              inTx = (1 - transSpring) * 285;
              inAlpha = clamp01(transP * 2.1);
              break;
            case 'shutter_flash_dissolve':
              inScale = 1.15 - 0.15 * transEase;
              inAlpha = clamp01(transP * 2.6);
              break;
            case 'ui_rig_perspective_dock':
              inTy = (1 - transSpring) * 180;
              inAlpha = clamp01(transP * 2.0);
              break;
            default:
              inTy = (1 - transEase) * 40;
              break;
          }
        } else if (preCutT > 0) {
          // Subtle pre-cut wind-up right as J-Cut SFX begins (-40ms)
          inScale = kenBurnsScale + preCutT * 0.032;
          inTy = -preCutT * 8;
        }

        z1Ctx.globalAlpha = inAlpha;
        z1Ctx.translate(cx + inTx, cy + inTy);
        z1Ctx.scale(inScale, inScale);
        z1Ctx.translate(-cx, -cy);
        drawSceneRigZ1(z1Ctx, run, scene, effectiveElapsed);
        z1Ctx.restore();
        z1Ctx.restore();

        // Composite Z1 onto Main Canvas WITH Camera Lens Blur (leaving Z3 & Z4 sharp!)
        ctx.save();
        if (totalZ1BlurPx > 0.35) {
          ctx.filter = `blur(${totalZ1BlurPx}px)`;
        }
        ctx.drawImage(z1Canvas, 0, 0, LOGICAL_W, LOGICAL_H);
        ctx.filter = 'none';
        ctx.restore();

        // Optical Transition Accents (Anamorphic Copper Streak / Leica Shutter Flash)
        if (inTransition) {
          const flashFade = Math.pow(1 - transP, 2.2);
          if (scene.transitionIn === 'shutter_flash_dissolve') {
            ctx.save();
            ctx.fillStyle = `rgba(242, 242, 237, ${flashFade * 0.16})`;
            ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
            ctx.restore();
          } else if (scene.transitionIn === 'snap_zoom_cold_open') {
            // Precision Corner Calibration Brackets locking inward on Cold Open
            const inset = 14 + (1 - transEase) * 14;
            ctx.save();
            ctx.strokeStyle = `rgba(196, 149, 106, ${flashFade * 0.75})`;
            ctx.lineWidth = 1.5;
            const bLen = 10;
            // TL & BR brackets
            ctx.beginPath();
            ctx.moveTo(inset, 166 + bLen);
            ctx.lineTo(inset, 166);
            ctx.lineTo(inset + bLen, 166);
            ctx.moveTo(LOGICAL_W - inset - bLen, 420);
            ctx.lineTo(LOGICAL_W - inset, 420);
            ctx.lineTo(LOGICAL_W - inset, 420 - bLen);
            ctx.stroke();
            ctx.restore();
          }

          // Anamorphic Horizontal Copper Light-Streak across Z1 cut
          const streakGrad = ctx.createLinearGradient(0, 0, LOGICAL_W, 0);
          streakGrad.addColorStop(0, 'rgba(196, 149, 106, 0)');
          streakGrad.addColorStop(0.5, `rgba(196, 149, 106, ${flashFade * 0.42})`);
          streakGrad.addColorStop(1, 'rgba(196, 149, 106, 0)');
          ctx.fillStyle = streakGrad;
          ctx.fillRect(0, 286 - flashFade * 8, LOGICAL_W, 3 + flashFade * 12);
        }
      }

      // =========================================================================
      // CAMADA Z2: Carry-Over Particle Bridge (Accelerates across cuts!)
      // =========================================================================
      if (isLayerOn('Z2') && (scene.particleBridgeActive || inTransition || preCutT > 0)) {
        const particles = [
          { x: 46, base: 440, speed: 34, size: 2.4, copper: true },
          { x: 96, base: 410, speed: 46, size: 1.9, copper: false },
          { x: 164, base: 455, speed: 39, size: 2.2, copper: true },
          { x: 224, base: 425, speed: 52, size: 2.6, copper: true },
          { x: 274, base: 395, speed: 42, size: 1.8, copper: false },
          { x: 132, base: 380, speed: 48, size: 2.0, copper: false },
        ];
        const warpBoost = inTransition ? (1 - transP) * 26 : preCutT * 14;

        ctx.save();
        particles.forEach((p, idx) => {
          const travel = (sec * p.speed + idx * 47) % 270;
          const py = p.base - travel;
          const streakH = p.size + warpBoost;
          ctx.globalAlpha = inTransition ? 0.55 : 0.32;
          ctx.fillStyle = p.copper ? '#C4956A' : '#F2F2ED';
          drawRoundedRect(ctx, p.x, py - streakH / 2, p.size, streakH, p.size / 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // =========================================================================
      // CAMADA Z3: Persistent Razor-Sharp Anchor (100% IMMUNE to Lens Blur!)
      // =========================================================================
      if (isLayerOn('Z3')) {
        const targetAnchorY = scene.rigType === 'diegetic_comment_dm_rig' ? 156 : 426;
        const prevAnchorY =
          prevScene?.rigType === 'diegetic_comment_dm_rig' ? 156 : 426;
        const anchorY =
          inTransition && prevScene
            ? prevAnchorY + (targetAnchorY - prevAnchorY) * transSpring
            : targetAnchorY;

        const baseScale = scene.anchorState.scale || 1;
        const stampPulse =
          !isInitialCoverRest && cutElapsed > 0.04 && cutElapsed < 0.28
            ? 1 + 0.035 * Math.sin(((cutElapsed - 0.04) / 0.24) * Math.PI)
            : 1;
        const finalScale = baseScale * stampPulse;

        const ancX = 18;
        const ancW = LOGICAL_W - 36;
        const ancH = 44;

        ctx.save();
        ctx.filter = 'none'; // Invariant: Z3 NEVER blurs
        ctx.translate(ancX + ancW / 2, anchorY + ancH / 2);
        ctx.scale(finalScale, finalScale);
        ctx.translate(-(ancX + ancW / 2), -(anchorY + ancH / 2));

        drawRoundedRect(ctx, ancX, anchorY, ancW, ancH, 11);
        ctx.fillStyle = 'rgba(20, 23, 26, 0.96)';
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = 'rgba(196, 149, 106, 0.78)';
        ctx.stroke();

        // Copper anchor square pin
        ctx.fillStyle = '#C4956A';
        ctx.fillRect(ancX + 11, anchorY + 11, 5, 5);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#F2F2ED';
        ctx.font = '700 9.4px "JetBrains Mono", monospace';
        const anchorTitle = run.masterPlan.persistentAnchor.title;
        ctx.fillText(
          anchorTitle.length > 24 ? `${anchorTitle.slice(0, 23)}…` : anchorTitle,
          ancX + 21,
          anchorY + 16.5
        );

        // Status badge right-aligned
        ctx.textAlign = 'right';
        ctx.fillStyle = '#C4956A';
        ctx.font = '700 8.6px "JetBrains Mono", monospace';
        ctx.fillText(scene.anchorState.statusBadge, ancX + ancW - 10, anchorY + 16.5);

        // Validation stickers row
        let stickerX = ancX + 11;
        scene.anchorState.attachedStickers.slice(0, 3).forEach((st) => {
          ctx.font = '500 7.6px "JetBrains Mono", monospace';
          const sw = ctx.measureText(st).width + 10;
          if (stickerX + sw > ancX + ancW - 8) return;
          drawRoundedRect(ctx, stickerX, anchorY + 23, sw, 14, 3);
          ctx.fillStyle = '#1A1D21';
          ctx.fill();
          ctx.strokeStyle = '#282C33';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.fillStyle = '#8C8F94';
          ctx.fillText(st, stickerX + 5, anchorY + 32.5);
          stickerX += sw + 5;
        });

        ctx.restore();
      }

      // =========================================================================
      // CAMADA Z4: HUD + Live RMS Meter + 4-State Karaoke + Diagonal Watermark
      // =========================================================================
      if (isLayerOn('Z4')) {
        ctx.save();
        ctx.filter = 'none';

        // 1. Top HUD Bar (Faixa 1)
        ctx.textAlign = 'left';
        ctx.fillStyle = '#8C8F94';
        ctx.font = '600 9.8px "JetBrains Mono", monospace';
        ctx.fillText(run.request.brandName.toUpperCase(), 16, 26);

        // Live 6-Segment Audio Transient Meter (WebAudio Analyser + Voice Cadence)
        const sfxRms = labSoundEngine.getLiveMeterLevel();
        const voiceEnvelope =
          playingNow && rawElapsed < sceneDuration - scene.breathPauseAfterSec
            ? 0.25 + 0.22 * Math.abs(Math.sin(sec * 13.5))
            : 0;
        const meterLevel = clamp01(Math.max(sfxRms, voiceEnvelope));

        const meterStartX = 152;
        for (let m = 0; m < 6; m++) {
          const threshold = (m + 1) / 6;
          const lit = meterLevel >= threshold * 0.72;
          const barH = 4 + m * 1.4;
          ctx.fillStyle = lit
            ? m >= 4
              ? '#C4956A'
              : '#F2F2ED'
            : 'rgba(140, 143, 148, 0.22)';
          ctx.fillRect(meterStartX + m * 4.5, 25 - barH, 2.6, barH);
        }

        // Credibility Stamp [ SIMULADO / REAL / BACKTEST ]
        const stampStr = `[ ${scene.credibilityStamp} ]`;
        ctx.font = '600 8.8px "JetBrains Mono", monospace';
        const stampW = ctx.measureText(stampStr).width + 12;
        drawRoundedRect(ctx, LOGICAL_W - 16 - stampW, 14, stampW, 17, 4);
        ctx.fillStyle = 'rgba(20, 23, 26, 0.9)';
        ctx.fill();
        ctx.strokeStyle = '#282C33';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#8C8F94';
        ctx.fillText(stampStr, LOGICAL_W - 16 - stampW / 2, 25.5);

        // 2. 4-State Technical Karaoke Caption Engine (Faixa 2: Y = 48..154px)
        const words = scene.captionWords;
        const spokenWindow = Math.max(0.45, sceneDuration - scene.breathPauseAfterSec);
        const wordFloat = (effectiveElapsed / spokenWindow) * words.length;
        const activeWordIdx = Math.min(words.length - 1, Math.floor(wordFloat));
        const wordIntraProgress = clamp01(wordFloat - Math.floor(wordFloat));

        // Fire subtle felt micro-tick when a new non-keyword Karaoke word pops in during playback
        const cleanHighlight = scene.highlightWord.replace(/[.,?!:;]/g, '').toLowerCase();
        if (playingNow && sfxEnabledRef.current && activeWordIdx >= 0) {
          const wordKey = `${scene.sceneNumber}:${activeWordIdx}`;
          if (lastWordKeyRef.current !== wordKey) {
            lastWordKeyRef.current = wordKey;
            const currentClean = (words[activeWordIdx] || '')
              .replace(/[.,?!:;]/g, '')
              .toLowerCase();
            if (currentClean !== cleanHighlight) {
              labSoundEngine.triggerSfx('word_tick', -28);
            }
          }
        }

        // Measure & wrap words cleanly into balanced centered lines
        const fontSize = words.join(' ').length > 34 ? 19 : 21;
        const lineHeight = fontSize * 1.26;
        const spaceW = 6;
        const maxLineW = LOGICAL_W - 38;

        interface MeasuredToken {
          text: string;
          idx: number;
          width: number;
          isKeyword: boolean;
        }

        const measured: MeasuredToken[] = words.map((w, idx) => {
          const clean = w.replace(/[.,?!:;]/g, '').toLowerCase();
          const isKw = cleanHighlight.length > 0 && clean === cleanHighlight;
          ctx.font = `800 ${fontSize}px "Outfit", "Plus Jakarta Sans", sans-serif`;
          const wPx = ctx.measureText(w).width + (isKw ? 12 : 0);
          return { text: w, idx, width: wPx, isKeyword: isKw };
        });

        const lines: MeasuredToken[][] = [];
        let currLine: MeasuredToken[] = [];
        let currW = 0;
        for (const tok of measured) {
          const nextW = currLine.length === 0 ? tok.width : currW + spaceW + tok.width;
          if (nextW > maxLineW && currLine.length > 0) {
            lines.push(currLine);
            currLine = [tok];
            currW = tok.width;
          } else {
            currLine.push(tok);
            currW = nextW;
          }
        }
        if (currLine.length > 0) lines.push(currLine);

        const totalBlockH = lines.length * lineHeight;
        const blockStartY = 98 - totalBlockH / 2 + fontSize * 0.82;
        const twoCircles = run.request.handleStyle === 'two_diagonal_circles';

        lines.forEach((lineTokens, lIdx) => {
          const lineW =
            lineTokens.reduce((acc, t) => acc + t.width, 0) +
            Math.max(0, lineTokens.length - 1) * spaceW;
          let cursorX = (LOGICAL_W - lineW) / 2;
          const baselineY = blockStartY + lIdx * lineHeight;

          lineTokens.forEach((tok) => {
            const isFuture = tok.idx > activeWordIdx;
            const isCurrent = tok.idx === activeWordIdx;

            if (isFuture) {
              // Estado 1: Palavra futura -> 0% opacidade
              cursorX += tok.width + spaceW;
              return;
            }

            if (tok.isKeyword) {
              // Estado 4: Palavra-Chave com Seletor Cobre Travado + Alças Mecânicas
              const kwStartSec = (tok.idx / Math.max(1, words.length)) * spokenWindow;
              const clampT = isInitialCoverRest
                ? 1
                : clamp01((effectiveElapsed - kwStartSec) / 0.19);
              const clampSpring = springOvershoot(clampT, 1.45);
              const handleFlyDist = (1 - clamp01(clampT)) * 9;

              const boxX = cursorX;
              const boxY = baselineY - fontSize * 0.86;
              const boxW = tok.width;
              const boxH = fontSize * 1.12;

              ctx.save();
              ctx.translate(boxX + boxW / 2, boxY + boxH / 2);
              const popScale = isInitialCoverRest ? 1 : 0.92 + 0.08 * clampSpring;
              ctx.scale(popScale, popScale);
              ctx.translate(-(boxX + boxW / 2), -(boxY + boxH / 2));

              ctx.fillStyle = 'rgba(196, 149, 106, 0.15)';
              ctx.fillRect(boxX, boxY, boxW, boxH);
              ctx.lineWidth = 1.9;
              ctx.strokeStyle = '#C4956A';
              ctx.strokeRect(boxX, boxY, boxW, boxH);

              if (twoCircles) {
                const corners = [
                  [boxX - handleFlyDist, boxY - handleFlyDist],
                  [boxX + boxW + handleFlyDist, boxY + boxH + handleFlyDist],
                ];
                corners.forEach(([hx, hy]) => {
                  ctx.beginPath();
                  ctx.arc(hx, hy, 3.6, 0, Math.PI * 2);
                  ctx.fillStyle = '#C4956A';
                  ctx.fill();
                  ctx.lineWidth = 1.4;
                  ctx.strokeStyle = '#F2F2ED';
                  ctx.stroke();
                });
              } else {
                const hs = 5.4;
                const corners = [
                  [boxX - hs / 2 - handleFlyDist, boxY - hs / 2 - handleFlyDist],
                  [boxX + boxW - hs / 2 + handleFlyDist, boxY - hs / 2 - handleFlyDist],
                  [boxX - hs / 2 - handleFlyDist, boxY + boxH - hs / 2 + handleFlyDist],
                  [boxX + boxW - hs / 2 + handleFlyDist, boxY + boxH - hs / 2 + handleFlyDist],
                ];
                ctx.fillStyle = '#C4956A';
                corners.forEach(([hx, hy]) => {
                  ctx.fillRect(hx, hy, hs, hs);
                });
              }

              ctx.font = `800 ${fontSize}px "Outfit", "Plus Jakarta Sans", sans-serif`;
              ctx.fillStyle = '#C4956A';
              ctx.textAlign = 'center';
              ctx.fillText(tok.text, boxX + boxW / 2, baselineY);
              ctx.restore();
            } else if (isCurrent) {
              // Estado 2: Palavra ativa agora -> #F2F2ED ExtraBold + micro-spring pop
              const popT = isInitialCoverRest ? 1 : easeOutCobre(clamp01(wordIntraProgress / 0.35));
              const yLift = (1 - popT) * 5.5;
              const wScale = 1 + (1 - popT) * 0.05;

              ctx.save();
              ctx.translate(cursorX + tok.width / 2, baselineY + yLift);
              ctx.scale(wScale, wScale);
              ctx.font = `800 ${fontSize}px "Outfit", "Plus Jakarta Sans", sans-serif`;
              ctx.fillStyle = '#F2F2ED';
              ctx.textAlign = 'center';
              ctx.fillText(tok.text, 0, 0);
              ctx.restore();
            } else {
              // Estado 3: Palavra que já passou -> Cinza #8C8F94 ~46% opacidade, peso Regular
              ctx.font = `400 ${fontSize}px "Outfit", "Plus Jakarta Sans", sans-serif`;
              ctx.fillStyle = 'rgba(140, 143, 148, 0.48)';
              ctx.textAlign = 'left';
              ctx.fillText(tok.text, cursorX, baselineY);
            }

            cursorX += tok.width + spaceW;
          });
        });

        // 3. Anti-Copy Moving Diagonal Watermark (~22% opacity)
        const wm = interpolateWatermark(sec, run.editing.watermarkWaypoints);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '500 8.4px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(242, 242, 237, 0.22)';
        ctx.fillText(
          `[C] ${run.request.brandName.toUpperCase()}`,
          (wm.xPct / 100) * LOGICAL_W,
          (wm.yPct / 100) * LOGICAL_H
        );
        ctx.restore();
        ctx.restore();
      }

      // =========================================================================
      // OPTIONAL SAFE ZONE BROADCAST OVERLAY (1080x1920 Faixas 1–4)
      // =========================================================================
      if (showSafeZones) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(196, 149, 106, 0.55)';
        ctx.strokeRect(12, 11, LOGICAL_W - 24, 24);
        ctx.strokeRect(12, 42, LOGICAL_W - 24, 118);

        ctx.fillStyle = 'rgba(220, 38, 38, 0.14)';
        ctx.fillRect(0, LOGICAL_H - 82, LOGICAL_W, 82);
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.65)';
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_H - 82);
        ctx.lineTo(LOGICAL_W, LOGICAL_H - 82);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '600 7.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#C4956A';
        ctx.textAlign = 'right';
        ctx.fillText('FAIXA 1 · HUD', LOGICAL_W - 16, 32);
        ctx.fillText('FAIXA 2 · KARAOKÊ 4-ESTADOS', LOGICAL_W - 16, 155);

        ctx.fillStyle = '#FCA5A5';
        ctx.textAlign = 'center';
        ctx.fillText('FAIXA 4 · ZONA MORTA REELS/TIKTOK (LIVRE)', LOGICAL_W / 2, LOGICAL_H - 44);
        ctx.restore();
      }

      // =========================================================================
      // BOTTOM TELEMETRY FOOTER INSIDE MONITOR (Transition Mode + Timecode)
      // =========================================================================
      ctx.save();
      ctx.font = '500 8.2px "JetBrains Mono", monospace';
      ctx.fillStyle = inTransition ? '#C4956A' : 'rgba(140, 143, 148, 0.78)';
      ctx.textAlign = 'left';
      ctx.fillText(TRANSITION_LABELS[scene.transitionIn] || 'Z-SPACE 60FPS', 16, LOGICAL_H - 14);

      ctx.fillStyle = 'rgba(140, 143, 148, 0.82)';
      ctx.textAlign = 'right';
      ctx.fillText(`${sec.toFixed(2)}s / ${totalSec.toFixed(0)}s`, LOGICAL_W - 16, LOGICAL_H - 14);
      ctx.restore();

      ctx.restore();
      return totalZ1BlurPx;
    },
    [run, totalSec, activeSceneIndex, isolatedLayer, showSafeZones]
  );

  // Master 60fps Animation & Frame-Accurate SFX Scheduler
  useEffect(() => {
    let rafId: number | null = null;
    let prevPerfTime: number | null = null;

    const frameLoop = (now: number) => {
      if (prevPerfTime === null) prevPerfTime = now;
      const dt = Math.min(0.065, (now - prevPerfTime) / 1000);
      prevPerfTime = now;

      let manualElapsed: number | null = null;
      if (manualPreviewStartRef.current !== null) {
        manualElapsed = (now - manualPreviewStartRef.current) / 1000;
        if (manualElapsed > 0.55) {
          manualPreviewStartRef.current = null;
          manualElapsed = null;
        }
      }

      if (isPlayingRef.current) {
        const prevSec = playheadRef.current;
        const nextSec = prevSec + dt;

        if (nextSec >= totalSec) {
          playheadRef.current = 0;
          isPlayingRef.current = false;
          setIsPlaying(false);
          setUiPlayheadSec(0);
          setUiBlurPx(0);
          firedCuesRef.current.clear();
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
          renderCompositorFrame(0, false, null);
          return;
        }

        playheadRef.current = nextSec;

        // Frame-accurate Broadcast SFX Cue Detection (zero missed J-cuts or clamps)
        if (sfxEnabledRef.current) {
          for (const cue of run.sfxCues) {
            if (
              cue.triggerSec <= nextSec &&
              cue.triggerSec >= prevSec - 0.045 &&
              !firedCuesRef.current.has(cue.id)
            ) {
              firedCuesRef.current.add(cue.id);
              labSoundEngine.triggerSfx(cue.sfxType, cue.levelDb);
            }
          }
        }

        // Sync activeSceneIndex with parent table/inspector when crossing a scene cut
        const newIdx = run.scenes.findIndex(
          (s) => nextSec >= s.startSec && nextSec < s.endSec
        );
        if (newIdx !== -1 && newIdx !== activeSceneIndex) {
          onSelectScene(newIdx);
        }

        const blurNow = renderCompositorFrame(nextSec, true, null) ?? 0;

        // Sync UI labels at ~20Hz to keep React DOM ultra-light while Canvas runs at 60fps
        if (now - lastUiSyncRef.current > 48) {
          lastUiSyncRef.current = now;
          setUiPlayheadSec(nextSec);
          setUiBlurPx(blurNow);
        }

        rafId = requestAnimationFrame(frameLoop);
      } else if (manualElapsed !== null) {
        const blurNow = renderCompositorFrame(playheadRef.current, false, manualElapsed) ?? 0;
        setUiBlurPx(blurNow);
        rafId = requestAnimationFrame(frameLoop);
      } else {
        const blurNow = renderCompositorFrame(playheadRef.current, false, null) ?? 0;
        setUiBlurPx(blurNow);
      }
    };

    rafId = requestAnimationFrame(frameLoop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [
    isPlaying,
    activeSceneIndex,
    isolatedLayer,
    showSafeZones,
    run,
    totalSec,
    onSelectScene,
    renderCompositorFrame,
  ]);

  const seekToTime = useCallback(
    (targetSec: number, triggerPreviewSfx = false) => {
      const clamped = Math.min(totalSec - 0.02, Math.max(0, targetSec));
      playheadRef.current = clamped;
      setUiPlayheadSec(clamped);

      // Reset cues ahead of seek point so playing forward triggers them cleanly
      const nextFired = new Set<string>();
      for (const cue of run.sfxCues) {
        if (cue.triggerSec < clamped - 0.03) {
          nextFired.add(cue.id);
        }
      }
      firedCuesRef.current = nextFired;

      const idx = run.scenes.findIndex((s) => clamped >= s.startSec && clamped < s.endSec);
      if (idx !== -1 && idx !== activeSceneIndex) {
        onSelectScene(idx);
      }

      if (audioRef.current && reelAudioUrl) {
        audioRef.current.currentTime = Math.min(audioRef.current.duration || clamped, clamped);
      }

      if (triggerPreviewSfx && sfxEnabledRef.current && idx !== -1) {
        labSoundEngine.triggerSfx('word_tick', -22);
      }

      renderCompositorFrame(clamped, isPlayingRef.current, null);
    },
    [totalSec, run.sfxCues, run.scenes, activeSceneIndex, onSelectScene, reelAudioUrl, renderCompositorFrame]
  );

  const handleTogglePlay = () => {
    if (!isPlaying) {
      if (playheadRef.current >= totalSec - 0.15) {
        playheadRef.current = 0;
        setUiPlayheadSec(0);
        firedCuesRef.current.clear();
        onSelectScene(0);
      }
      if (playheadRef.current < 0.05) {
        firedCuesRef.current.clear();
      }
      if (audioRef.current && reelAudioUrl) {
        audioRef.current.currentTime = Math.min(
          audioRef.current.duration || 0,
          playheadRef.current
        );
        void audioRef.current.play().catch(() => {});
      }
      manualPreviewStartRef.current = null;
      isPlayingRef.current = true;
      setIsPlaying(true);
    } else {
      audioRef.current?.pause();
      isPlayingRef.current = false;
      setIsPlaying(false);
    }
  };

  const handleRestart = () => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    playheadRef.current = 0;
    setUiPlayheadSec(0);
    setUiBlurPx(0);
    firedCuesRef.current.clear();
    manualPreviewStartRef.current = null;
    onSelectScene(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    renderCompositorFrame(0, false, null);
  };

  const handleAuditionCut = () => {
    const target = run.scenes[activeSceneIndex] ?? run.scenes[0];
    // Rewind 0.28s before the scene cut so user hears & sees the J-Cut anticipation + transition!
    const preRollSec = target.sceneNumber === 1 ? 0 : Math.max(0, target.startSec - 0.28);
    seekToTime(preRollSec, false);

    if (audioRef.current && reelAudioUrl) {
      audioRef.current.currentTime = Math.min(audioRef.current.duration || 0, preRollSec);
      void audioRef.current.play().catch(() => {});
    }
    manualPreviewStartRef.current = null;
    isPlayingRef.current = true;
    setIsPlaying(true);
  };

  const handleJumpScene = (idx: number) => {
    const target = run.scenes[idx];
    if (!target) return;
    onSelectScene(idx);

    if (isPlayingRef.current) {
      // During playback, jump slightly before cut (-0.06s) so J-Cut transition SFX & whip fire live!
      seekToTime(Math.max(0, target.startSec - 0.06), false);
    } else {
      // When paused, position inside scene AND play a live 0.55s kinetic transition + SFX preview!
      const settledSec = Number(
        (target.startSec + (target.endSec - target.startSec) * 0.62).toFixed(2)
      );
      playheadRef.current = settledSec;
      setUiPlayheadSec(settledSec);
      manualPreviewStartRef.current = performance.now();

      if (sfxEnabledRef.current) {
        labSoundEngine.triggerSfx(transitionSfxFor(target.transitionIn), -14);
      }
      // Trigger RAF loop to animate manual transition preview cleanly
      setUiBlurPx((target.lensBlurStartPx || 36) * 0.34);
    }
  };

  const scrubFromPointer = (clientX: number, previewTick: boolean) => {
    const svg = scrubberSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const ratio = clamp01((clientX - rect.left) / Math.max(1, rect.width));
    seekToTime(ratio * totalSec, previewTick);
  };

  const playheadX = clamp01(uiPlayheadSec / totalSec) * LOGICAL_W;

  return (
    <div className="flex flex-col items-center w-full">
      {reelAudioUrl && <audio ref={audioRef} src={reelAudioUrl} preload="auto" />}

      {/* 9:16 HiDPI Z-Space Broadcast Canvas Monitor (Zero inline styles) */}
      <canvas
        ref={mainCanvasRef}
        onClick={handleTogglePlay}
        className="w-[316px] h-[562px] block rounded-[20px] border border-[#282C33] bg-[#090B0D] select-none cursor-pointer"
        aria-label={`Monitor Broadcast 9:16 Cena ${currentScene.sceneNumber}: ${currentScene.captionWords.join(' ')}`}
      />

      {/* Interactive Timeline Scrubber with 6 Cut Boundaries + 17 Broadcast SFX Ticks */}
      <div className="w-[316px] mt-2.5">
        <svg
          ref={scrubberSvgRef}
          viewBox={`0 0 ${LOGICAL_W} 24`}
          className="w-full h-6 block rounded-md bg-[#14171A] border border-[#282C33] cursor-ew-resize select-none touch-none"
          role="slider"
          aria-label="Linha do tempo 35 segundos com gatilhos de transição e SFX"
          aria-valuemin={0}
          aria-valuemax={totalSec}
          aria-valuenow={Number(uiPlayheadSec.toFixed(1))}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsScrubbing(true);
            scrubFromPointer(e.clientX, true);
          }}
          onPointerMove={(e) => {
            if (!isScrubbing) return;
            scrubFromPointer(e.clientX, false);
          }}
          onPointerUp={(e) => {
            if (isScrubbing) {
              e.currentTarget.releasePointerCapture(e.pointerId);
              setIsScrubbing(false);
            }
          }}
        >
          {/* Base timeline rail */}
          <rect x={6} y={10} width={LOGICAL_W - 12} height={4} rx={2} fill="#090B0D" />

          {/* Played copper progress bar */}
          <rect
            x={6}
            y={10}
            width={Math.max(2, (LOGICAL_W - 12) * clamp01(uiPlayheadSec / totalSec))}
            height={4}
            rx={2}
            fill="#C4956A"
          />

          {/* Scene Cut Markers (03s, 08s, 15s, 22s, 29s) */}
          {run.scenes.slice(1).map((sc) => {
            const sx = 6 + ((sc.startSec / totalSec) * (LOGICAL_W - 12));
            return (
              <line
                key={`cut-${sc.sceneNumber}`}
                x1={sx}
                y1={2}
                x2={sx}
                y2={22}
                stroke="#F2F2ED"
                strokeOpacity={0.32}
                strokeWidth={1}
              />
            );
          })}

          {/* All 17 Broadcast SFX Transient Ticks */}
          {run.sfxCues.map((cue) => {
            const cx = 6 + ((cue.triggerSec / totalSec) * (LOGICAL_W - 12));
            const isTransCue =
              cue.sfxType === 'impact_cold_open' ||
              cue.sfxType === 'whip_whoosh_dof' ||
              cue.sfxType === 'zoom_zspace_punch' ||
              cue.sfxType === 'shutter_flash_cut' ||
              cue.sfxType === 'ui_dock_transition';
            return (
              <line
                key={cue.id}
                x1={cx}
                y1={isTransCue ? 3 : 6}
                x2={cx}
                y2={isTransCue ? 9 : 9}
                stroke={isTransCue ? '#C4956A' : '#8C8F94'}
                strokeWidth={isTransCue ? 1.6 : 1.1}
              />
            );
          })}

          {/* Playhead Handle */}
          <circle
            cx={Math.min(LOGICAL_W - 6, Math.max(6, 6 + (playheadX / LOGICAL_W) * (LOGICAL_W - 12)))}
            cy={12}
            r={4.5}
            fill="#F2F2ED"
            stroke="#C4956A"
            strokeWidth={1.6}
          />
        </svg>
      </div>

      {/* Controles Profissionais do Monitor Broadcast Z-Space */}
      <div className="w-[316px] mt-2.5 space-y-2.5">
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

        {/* Transport Play / Audition Cut / Reset / Foley */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#C4956A] text-[#090B0D] hover:bg-[#d2a57c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pausar' : 'Play 60fps'}
            </button>

            <button
              type="button"
              onClick={handleAuditionCut}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#282C33] bg-[#14171A] hover:border-[#C4956A] text-[11px] font-mono text-[#F2F2ED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Testar transição J-Cut + SFX da cena atual"
            >
              <Zap className="w-3 h-3 text-[#C4956A]" />
              Corte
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
              aria-label="Alternar SFX broadcast"
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                sfxEnabled
                  ? 'border-[#C4956A]/60 text-[#C4956A]'
                  : 'border-[#282C33] text-[#8C8F94]'
              }`}
              title={`${run.sfxCues.length} Gatilhos SFX Broadcast Secos`}
            >
              {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>

          <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#8C8F94] tabular-nums whitespace-nowrap shrink-0">
            <Layers className="w-3 h-3 text-[#C4956A]" />
            DOF {uiBlurPx.toFixed(0)}px
          </span>
        </div>

        {/* Seletor das 6 Cenas (Dispara preview cinético + SFX de transição ao clicar!) */}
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
                title={`Cena ${sc.sceneNumber}: ${TRANSITION_LABELS[sc.transitionIn]}`}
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
