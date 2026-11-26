import React from 'react';
import { ArrowUpRight, FileText, Layers } from 'lucide-react';
import {
  COBRE_DESIGN_TOKENS,
  EDITORIAL_PILLARS,
  Z_SPACE_LAYERS_SPEC,
} from '../data/identities.ts';
import type { EditorialPillarId, EditorialPillarSpec } from '../types/production.ts';

interface CobreManualSpecViewProps {
  activePillarId: EditorialPillarId;
  onApplyPillarTheme: (pillar: EditorialPillarSpec, themeText: string) => void;
}

export const CobreManualSpecView: React.FC<CobreManualSpecViewProps> = ({
  activePillarId,
  onApplyPillarTheme,
}) => {
  return (
    <div className="space-y-8">
      {/* Header + Attached Official Manual Link */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#282C33]">
        <div>
          <h2 className="text-lg font-semibold text-[#F2F2ED]">
            Manual Canônico Fixo — Laboratório Cobre & Engenharia Z-Space
          </h2>
          <p className="text-xs text-[#8C8F94] mt-0.5">
            Sistema visual único (regra cromática 90/8/2, zero verde/vermelho varejo), 5 camadas de profundidade e 5 pilares editoriais.
          </p>
        </div>

        <a
          href="/assets/aistudio/manual_de_identidade_completa_laborat_rio_cobre_5f0430d9.md"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#282C33] bg-[#14171A] text-[#F2F2ED] hover:border-[#C4956A] transition-colors whitespace-nowrap shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-[#C4956A]" />
          Abrir Manual Original (.md)
          <ArrowUpRight className="w-3.5 h-3.5 text-[#8C8F94]" />
        </a>
      </div>

      {/* Section 1: 90 / 8 / 2 Chromatic Architecture */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#F2F2ED]">
            01. Tokens Cromáticos Oficiais (Proporção 90% Escuros · 8% Off-White · 2% Cobre)
          </h3>
          <span className="text-xs font-mono text-[#C4956A]">
            Zero Verde/Vermelho em Candles
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {COBRE_DESIGN_TOKENS.map((item) => (
            <div
              key={item.token}
              className="rounded-xl border border-[#282C33] bg-[#14171A] p-3.5 flex items-start gap-3"
            >
              <svg
                width="34"
                height="34"
                viewBox="0 0 34 34"
                className="shrink-0 mt-0.5"
                aria-hidden="true"
              >
                <rect
                  x="1"
                  y="1"
                  width="32"
                  height="32"
                  rx="7"
                  fill={item.value}
                  stroke="#282C33"
                  strokeWidth="1.5"
                />
              </svg>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-[#F2F2ED]">{item.token}</span>
                  <span className="text-[#C4956A]">{item.value}</span>
                </div>
                <p className="text-xs font-medium text-[#D5D7DC]">{item.role}</p>
                <p className="text-[11px] text-[#8C8F94] leading-relaxed">{item.rule}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: 5-Layer Z-Space + 4-State Captions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-[#282C33] bg-[#14171A] p-5 space-y-3.5">
          <div className="pb-2.5 border-b border-[#282C33] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#C4956A]" />
            <h3 className="text-base font-semibold text-[#F2F2ED]">
              02. Empilhamento Z-Space (Z0 → Z4)
            </h3>
          </div>

          <div className="divide-y divide-[#20242B]">
            {Z_SPACE_LAYERS_SPEC.map((layer) => (
              <div key={layer.zIndex} className="py-2.5 flex items-start gap-3 text-xs">
                <span className="font-mono font-semibold text-[#C4956A] w-8 shrink-0 pt-0.5">
                  {layer.zIndex}
                </span>
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#F2F2ED]">{layer.name}</p>
                  <p className="text-[#8C8F94] leading-relaxed">{layer.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#282C33] bg-[#14171A] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="pb-2.5 border-b border-[#282C33]">
              <h3 className="text-base font-semibold text-[#F2F2ED]">
                03. Mecânica das Legendas (4 Estados) & Cadência
              </h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <p className="font-mono text-[#F2F2ED]">1. Palavra Futura (Opacidade 0%)</p>
                <p className="text-[#8C8F94]">
                  Invisível até o instante fonético exato da locução, revelando a linha progressivamente.
                </p>
              </div>
              <div>
                <p className="font-mono text-[#F2F2ED]">2. Palavra Ativa (#F2F2ED ExtraBold)</p>
                <p className="text-[#8C8F94]">
                  Acende em off-white quente com micro-escala 103% enquanto pronunciada.
                </p>
              </div>
              <div>
                <p className="font-mono text-[#8C8F94]">3. Palavra Passada (#8C8F94 · 45%)</p>
                <p className="text-[#8C8F94]">
                  Recua imediatamente no frame seguinte para liberar o foco cognitivo.
                </p>
              </div>
              <div>
                <p className="font-mono text-[#C4956A]">
                  4. Seletor Cobre Travado (Bounding Box)
                </p>
                <p className="text-[#8C8F94]">
                  Borda 2px #C4956A + fundo 14% opacidade + alças vetoriais, permanecendo travado na palavra-chave até o fim da cena.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#282C33] text-[11px] font-mono text-[#8C8F94] space-y-1">
            <p>Speed Graph: cubic-bezier(0.16, 1, 0.3, 1)</p>
            <p>Regra Anti-Estagnação: micro-evento &le; 1,3s</p>
            <p>Zona Morta UI Reels: Y &gt; 1480px livre</p>
          </div>
        </div>
      </div>

      {/* Section 3: 5 Editorial Pillars */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-[#F2F2ED]">
            04. Matriz dos 5 Pilares Editoriais (Manual §5)
          </h3>
          <p className="text-xs text-[#8C8F94] mt-0.5">
            Clique em qualquer gancho abaixo para carregar automaticamente o pilar, a palavra-chave de CTA, o recurso da DM e o tema no estúdio.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EDITORIAL_PILLARS.map((pillar) => {
            const isSelected = pillar.id === activePillarId;
            return (
              <div
                key={pillar.id}
                className={`rounded-xl border p-4 space-y-3 transition-colors ${
                  isSelected
                    ? 'border-[#C4956A] bg-[#1A1D21]'
                    : 'border-[#282C33] bg-[#14171A]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#282C33]">
                  <div>
                    <p className="text-sm font-semibold text-[#F2F2ED]">{pillar.name}</p>
                    <p className="text-xs text-[#8C8F94] mt-0.5">{pillar.objective}</p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#C4956A] shrink-0">
                    {pillar.sharePct}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {pillar.sampleThemes.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => onApplyPillarTheme(pillar, sample)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg border border-[#282C33] bg-[#090B0D] text-xs text-[#D5D7DC] hover:border-[#C4956A] hover:text-[#F2F2ED] transition-colors cursor-pointer"
                    >
                      → {sample}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#8C8F94]">
                  <span>CTA: [{pillar.defaultKeyword}]</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{pillar.defaultResource}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
