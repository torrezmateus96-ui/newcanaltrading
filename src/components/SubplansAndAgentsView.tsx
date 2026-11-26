import React, { useRef, useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import type { ProductionRunResult } from '../types/production.ts';

interface SubplansAndAgentsViewProps {
  run: ProductionRunResult;
  squadBriefingAudioUrl: string | null;
  onSynthesizeSquadBriefing: () => void;
  isSynthesizingBriefing: boolean;
}

export const SubplansAndAgentsView: React.FC<SubplansAndAgentsViewProps> = ({
  run,
  squadBriefingAudioUrl,
  onSynthesizeSquadBriefing,
  isSynthesizingBriefing,
}) => {
  const [isPlayingBriefing, setIsPlayingBriefing] = useState(false);
  const briefingAudioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlayBriefing = () => {
    if (!briefingAudioRef.current) return;
    if (isPlayingBriefing) {
      briefingAudioRef.current.pause();
      setIsPlayingBriefing(false);
    } else {
      void briefingAudioRef.current.play();
      setIsPlayingBriefing(true);
    }
  };

  return (
    <div className="space-y-8">
      {squadBriefingAudioUrl && (
        <audio
          ref={briefingAudioRef}
          src={squadBriefingAudioUrl}
          onEnded={() => setIsPlayingBriefing(false)}
        />
      )}

      {/* Section 1: Master Plan + Executive Spoken Briefing of Agents */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-[#282C33] bg-[#14171A] p-5 space-y-4">
          <div className="pb-3 border-b border-[#282C33]">
            <p className="text-xs font-mono text-[#C4956A]">01. Plano Mestre · Laboratório Cobre</p>
            <h2 className="text-lg font-semibold text-[#F2F2ED] mt-0.5">
              Tese Central, Validade & Objeto-Âncora Z3
            </h2>
          </div>

          <p className="text-sm text-[#F2F2ED] leading-relaxed">
            {run.masterPlan.centralThesis}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#282C33] text-xs">
            <div className="space-y-1">
              <p className="font-medium text-[#8C8F94]">Mecanismo do Gancho (0–3s)</p>
              <p className="text-[#D5D7DC] leading-relaxed">{run.masterPlan.hookMechanism}</p>
            </div>
            <div className="space-y-1">
              <p className="font-medium text-[#8C8F94]">Objetivo Pedagógico</p>
              <p className="text-[#D5D7DC] leading-relaxed">{run.masterPlan.pedagogicalGoal}</p>
            </div>
            <div className="space-y-1">
              <p className="font-medium text-[#8C8F94]">Condição de Validade</p>
              <p className="text-[#D5D7DC] leading-relaxed">{run.masterPlan.validityCondition}</p>
            </div>
            <div className="space-y-1">
              <p className="font-medium text-[#8C8F94]">Limitação Essencial</p>
              <p className="text-[#D5D7DC] leading-relaxed">{run.masterPlan.essentialLimitation}</p>
            </div>
          </div>

          {/* Z3 Persistent Anchor + Diegetic DM Topics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#282C33] text-xs">
            <div className="rounded-lg border border-[#282C33] bg-[#1A1D21] p-3 space-y-1">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="text-[#C4956A]">Z3 · ÂNCORA 100% NÍTIDA</span>
                <span className="text-[#8C8F94]">{run.masterPlan.persistentAnchor.codeTag}</span>
              </div>
              <p className="font-semibold text-[#F2F2ED]">
                {run.masterPlan.persistentAnchor.title}
              </p>
              <p className="text-[11px] text-[#8C8F94] leading-relaxed">
                {run.masterPlan.persistentAnchor.description}
              </p>
            </div>

            <div className="rounded-lg border border-[#282C33] bg-[#1A1D21] p-3 space-y-1.5">
              <p className="font-mono text-[11px] text-[#C4956A]">
                RIG DIEGÉTICO DM (29–35s) · [{run.request.ctaKeyword}]
              </p>
              <ul className="space-y-1 text-[11px] text-[#D5D7DC]">
                {run.masterPlan.dmPreviewTopics.map((topic) => (
                  <li key={topic} className="truncate" title={topic}>
                    {topic}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Spoken Briefing of the Agents ("narração dos agentes") */}
        <div className="lg:col-span-5 rounded-xl border border-[#282C33] bg-[#14171A] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="pb-3 border-b border-[#282C33] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-[#C4956A]">Narração Executiva do Squad</p>
                <h3 className="text-base font-semibold text-[#F2F2ED] mt-0.5">
                  Relatório Falado dos Agentes (Dry TTS)
                </h3>
              </div>
              <Volume2 className="w-4 h-4 text-[#C4956A] shrink-0" />
            </div>

            <p className="text-xs text-[#D5D7DC] leading-relaxed">
              “{run.narration.agentBriefingTranscript}”
            </p>
          </div>

          <div className="pt-3 border-t border-[#282C33] flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSynthesizeSquadBriefing}
              disabled={isSynthesizingBriefing}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#C4956A] text-[#090B0D] hover:bg-[#d1a47b] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              {isSynthesizingBriefing
                ? 'Sintetizando Briefing WAV...'
                : squadBriefingAudioUrl
                  ? 'Regerar Narração do Squad'
                  : 'Ouvir Narração dos Agentes (Gemini TTS)'}
            </button>

            {squadBriefingAudioUrl && (
              <button
                type="button"
                onClick={togglePlayBriefing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#282C33] text-[#F2F2ED] hover:border-[#C4956A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlayingBriefing ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Pausar Áudio
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Reproduzir Briefing
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Decomposition into 6 Subplans */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-[#F2F2ED]">
            02. Decomposição do Plano Mestre em {run.subPlans.length} Subplanos Independentes
          </h3>
          <p className="text-xs text-[#8C8F94] mt-0.5">
            Cada subplano isola entradas, entregáveis verificáveis e regras de validação antes de acionar o agente correspondente.
          </p>
        </div>

        <div className="rounded-xl border border-[#282C33] bg-[#14171A] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#22262C] text-xs font-medium text-[#8C8F94]">
                <th className="py-3 px-4 font-mono">#</th>
                <th className="py-3 px-4">Subplano</th>
                <th className="py-3 px-4">Objetivo Operacional</th>
                <th className="py-3 px-4">Entregáveis</th>
                <th className="py-3 px-4">Critério de Validação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2127] text-xs">
              {run.subPlans.map((sp) => (
                <tr key={sp.id} className="hover:bg-[#161A20] transition-colors">
                  <td className="py-3.5 px-4 font-mono tabular-nums text-[#C4956A] align-top">
                    {sp.indexLabel}
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <p className="font-medium text-[#F2F2ED]">{sp.title}</p>
                    <p className="font-mono text-[11px] text-[#8C8F94] mt-0.5">
                      {sp.assignedNode}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-[#D5D7DC] max-w-xs leading-relaxed align-top">
                    {sp.objective}
                  </td>
                  <td className="py-3.5 px-4 text-[#8C8F94] align-top">
                    {sp.expectedDeliverables.join(' · ')}
                  </td>
                  <td className="py-3.5 px-4 text-[#8C8F94] max-w-xs align-top">
                    {sp.validationRule}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: Synthesized Specialist Agents ("criação dos agentes") */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-[#F2F2ED]">
            03. Agentes Especialistas Instanciados pela Fábrica de Agentes
          </h3>
          <p className="text-xs text-[#8C8F94] mt-0.5">
            Prompts de sistema, contratos de I/O e políticas de recuperação gerados sob medida para este tema.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {run.synthesizedAgents.map((ag, idx) => (
            <div
              key={ag.id}
              className="rounded-xl border border-[#22262C] bg-[#121519] p-4 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#22262C]">
                  <div>
                    <p className="text-sm font-semibold text-[#F2F2ED]">
                      0{idx + 1}. {ag.name}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-[#8C8F94] mt-0.5">
                      <span className="font-mono">{ag.nodeId}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {ag.squadLayer === 'meta' ? 'Camada Meta-Arquitetura' : 'Squad Audiovisual'}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#D5D7DC] leading-relaxed">{ag.systemDirective}</p>
                <p className="text-xs text-[#8C8F94] italic">“{ag.spokenRoleSummary}”</p>
              </div>

              <div className="pt-2 border-t border-[#1D2127] text-[11px] font-mono text-[#8C8F94] space-y-0.5">
                <p>Saída: {ag.outputContract}</p>
                <p>Fallback: {ag.errorFallbackPolicy}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
