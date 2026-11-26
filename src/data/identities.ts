import type {
  EditorialPillarSpec,
  LangGraphNodeId,
  ProductionRunResult,
} from '../types/production.ts';

export const COBRE_DESIGN_TOKENS = [
  {
    token: 'BG_PRIMARY',
    role: 'Fundo Principal (Z0)',
    value: '#090B0D',
    rule: '90% Escuros — fundo absoluto com micro-grade 28px (~5% opacidade)',
  },
  {
    token: 'CARD_SURFACE',
    role: 'Janelas & Painéis (Z1)',
    value: '#1A1D21',
    rule: 'Molduras de gráficos, roletas, matrizes e cartão de prévia da DM',
  },
  {
    token: 'CARD_ELEVATED',
    role: 'Sub-blocos Internos',
    value: '#14171A',
    rule: ' Contraste interno controlado sem sombra pesada',
  },
  {
    token: 'BORDER_SUBTLE',
    role: 'Contornos Técnicos',
    value: '#282C33',
    rule: '1.5px em volta dos cartões (raio 16px) e divisórias',
  },
  {
    token: 'TEXT_PRIMARY',
    role: 'Palavra Ativa & Vela Alta',
    value: '#F2F2ED',
    rule: '8% Off-White — foco de leitura ativa no Karaokê e candles compradores',
  },
  {
    token: 'TEXT_SECONDARY',
    role: 'Passado/Apoio & Eixos',
    value: '#8C8F94',
    rule: 'Palavras já faladas (45% opacidade), rótulos de eixo e subtítulos',
  },
  {
    token: 'CANDLE_NEUTRAL',
    role: 'Velas de Baixa',
    value: '#383D47',
    rule: 'Zero verde ou vermelho varejo nos gráficos institucionais',
  },
  {
    token: 'ACCENT_COPPER',
    role: 'Ponto Focal Único (2%)',
    value: '#C4956A',
    rule: 'Seletor travado, linhas tracejadas de gatilho, pílula de ativo e cursor',
  },
] as const;

export const Z_SPACE_LAYERS_SPEC = [
  {
    zIndex: 'Z0',
    name: 'Background Fixo Técnico',
    detail:
      'Preto #090B0D com grade quadriculada finíssima (~4% opacidade) + régua institucional lateral (X=32px, 8% opacidade).',
  },
  {
    zIndex: 'Z1',
    name: 'Palco Principal c/ Lens Blur (DOF)',
    detail:
      'Cartões #1A1D21 (gráficos OHLC sem verde/vermelho, odômetro vertical, matrizes e UI Rig). Recebem Gaussian/Camera Lens Blur (35px → 0px em 8 frames) nas entradas/saídas em Whip Pan.',
  },
  {
    zIndex: 'Z2',
    name: 'Partículas de Ponte (Carry-Over)',
    detail:
      'Pontos vetoriais secundários em #C4956A / #F2F2ED que continuam subindo entre o corte de uma cena e a próxima para costurar a transição.',
  },
  {
    zIndex: 'Z3',
    name: 'Objeto-Âncora 100% Nítido',
    detail:
      'Mini-card persistente do trade/regra que nunca recebe blur mesmo quando Z1 desfoca inteiro, viajando em curva cubic-bezier(0.16, 1, 0.3, 1) e acumulando selos de validação.',
  },
  {
    zIndex: 'Z4',
    name: 'HUD + Karaokê 4-Estados + Marca Anti-Cópia',
    detail:
      'HUD superior (Y=110–170px), Legenda progressiva 4-estados (Y=220–500px) com Seletor Cobre travado, e Marca d’Água (~22% opacidade) em deriva diagonal contínua anti-crop.',
  },
] as const;

export const EDITORIAL_PILLARS: EditorialPillarSpec[] = [
  {
    id: 'microestrutura_execucao',
    name: '01. Microestrutura & Execução',
    sharePct: '30%',
    objective: 'Fila FIFO, Initial Balance (IB), primeira vela, liquidez e absorção vs. exaustão.',
    defaultKeyword: 'FILA',
    defaultResource: 'Ficha Visual da Fila FIFO & Execução Limite',
    sampleThemes: [
      'O preço tocou sua ordem limite no ES. Por que não executou?',
      'Rompimento do Initial Balance às 10:05 vs. às 12:30: expectativa oposta.',
      'Absorção real vs. exaustão na máxima do dia: como isolar no gráfico.',
    ],
  },
  {
    id: 'ia_aplicada_processo',
    name: '02. IA Aplicada ao Processo',
    sharePct: '30%',
    objective: 'Auditoria de diário com IA, checklists pré-mercado automatizados e estruturação de regras.',
    defaultKeyword: 'DIARIO',
    defaultResource: 'Prompt Estruturado de Auditoria + Planilha Modelo',
    sampleThemes: [
      'Seu diário de trades já tem os dados. Falta a pergunta certa para a IA.',
      'Como transformar uma regra subjetiva em checklist auditável por agente.',
      'Três vieses ocultos que um script encontra em 50 operações antigas.',
    ],
  },
  {
    id: 'dados_backtests_contraexemplos',
    name: '03. Dados, Backtests & Contraexemplos',
    sharePct: '20%',
    objective: 'Testar crenças populares, medir impacto de taxas e expor o dia em que a regra falha.',
    defaultKeyword: 'CUSTO',
    defaultResource: 'Checklist de Validação Estatística & Slippage',
    sampleThemes: [
      'Dois ticks de slippage por operação apagam a vantagem desse setup.',
      'Dois gráficos idênticos na abertura. Duas condições de liquidez opostas.',
      'Testamos fechamento de gap em N=250 sessões: veja onde a regra quebra.',
    ],
  },
  {
    id: 'ferramentas_recursos',
    name: '04. Ferramentas & Códigos Práticos',
    sharePct: '10%',
    objective: 'Planilhas quantitativas, scripts Python de medição e indicadores limpos sem ruído.',
    defaultKeyword: 'SCRIPT',
    defaultResource: 'Script Python de Medição de Amplitude do IB',
    sampleThemes: [
      'O script de 40 linhas em Python que mede a volatilidade antes do pregão.',
      'Planilha de expectativa matemática líquida após taxas de bolsa.',
    ],
  },
  {
    id: 'psicologia_processo',
    name: '05. Psicologia sob Ótica de Processo',
    sharePct: '10%',
    objective: 'Fadiga decisória, overtrading e assimetria matemática de mesas proprietárias.',
    defaultKeyword: 'RISCO',
    defaultResource: 'Calculadora de Drawdown Trailing vs. Estático',
    sampleThemes: [
      'Drawdown trailing intradiário vs. estático: o custo matemático oculto.',
      'Por que operar depois da 4ª decisão seguida degrada sua expectativa.',
    ],
  },
];

export const OFFICIAL_PROMPTS = {
  identityMaster: `Você atua como Diretor de Arte e Editor-Chefe da marca {{MARCA}}, um perfil técnico sobre trading sistemático, microestrutura e IA aplicada. Toda criação deve seguir rigorosamente o sistema "Laboratório Cobre":
- Paleta (90/8/2): Fundo #090B0D com grade de pontos discreta (6% opacidade); cartões #1A1D21 com borda #282C33; texto principal #F2F2ED; secundário #8C8F94; velas de baixa #383D47; cor de acento única Cobre #C4956A (zero verde ou vermelho varejo).
- Tipografia: Inter Tight Bold/ExtraBold nas legendas 4-estados; JetBrains Mono em caixa alta para ativos, eixos e selos.
- Z-Space (5 Camadas): Z0 Grade fixa, Z1 Palco com Lens Blur DOF nas transições, Z2 Partículas de ponte entre cenas, Z3 Objeto-Âncora sempre 100% nítido, Z4 HUD + Karaokê com 1 palavra travada na caixa cobre + Marca d'água diagonal anti-cópia.
- Voz Editorial: Operador sistemático. Frases curtas, condições de validade explícitas e selo obrigatório ({{SELO}}).`,

  cover916: `Vertical 9:16 Instagram Reel cover, minimalist "financial engineering laboratory" UI style. Near-black background (#090B0D) with a subtle faint dot grid pattern. Top header bar: tiny uppercase tracked wordmark "{{MARCA}}" on the left in muted gray (#8C8F94) and a small monospace badge "[{{SELO}}]" on the right. Upper-middle section: bold geometric sans-serif headline (Inter Tight Bold style) centered: "{{LINHA_1}}" in #F2F2ED, followed by "{{LINHA_2}}" where ONLY the single keyword "{{PALAVRA_CHAVE}}" is colored warm copper (#C4956A) and framed inside a thin copper bounding-box rectangle with four tiny solid square corner handles. Lower-middle section: one sleek dark app-window card (#1A1D21, thin #282C33 border, 16px rounded corners) displaying a clean institutional candlestick chart (off-white #F2F2ED bullish candles, dark slate #383D47 bearish candles, zero green or red), a dashed copper horizontal trigger line (#C4956A), and a small copper pill tag "{{ATIVO}}". Empty dark margin at the bottom 20% for UI safe zone. No human faces, ultra-crisp vector UI aesthetic.`,

  scriptDecupagem: `Usando a identidade fixa "Laboratório Cobre" da marca {{MARCA}}, crie roteiro e decupagem em 5 camadas Z-Space para um Reel de ~35s (1080x1920, 60fps):
- Tema: "{{TEMA}}"
- Selo de dados: [{{SELO}}] | Ativo: {{ATIVO}}
- Fechamento Diegético (29–35s): Campo de comentário digitando "{{CTA_PALAVRA}}" + clique em Publicar + Card DM exibindo os 3 tópicos de "{{CTA_RECURSO}}".
Respeite: máx. 6–7 palavras por bloco de legenda 4-estados, 1 única palavra com caixa cobre travada, micro-eventos a cada <= 1,3s, curvas cubic-bezier(0.16,1,0.3,1), Objeto-Âncora Z3 sempre nítido e zero promessa financeira.`,
};

export interface GraphNodeDescriptor {
  id: LangGraphNodeId;
  title: string;
  roleLabel: string;
  squad: 'orchestrator' | 'meta' | 'audiovisual' | 'resilience';
  x: number;
  y: number;
}

export const GRAPH_TOPOLOGY_NODES: GraphNodeDescriptor[] = [
  {
    id: 'orchestrator_init',
    title: 'Orquestrador',
    roleLabel: 'Tokens 90/8/2 & Zonas 9:16',
    squad: 'orchestrator',
    x: 45,
    y: 120,
  },
  {
    id: 'master_planner',
    title: 'Plano Mestre',
    roleLabel: 'Tese, Âncora Z3 & Validade',
    squad: 'meta',
    x: 220,
    y: 55,
  },
  {
    id: 'subplan_decomposer',
    title: 'Decompositor',
    roleLabel: 'Divisão em 6 Subplanos',
    squad: 'meta',
    x: 405,
    y: 55,
  },
  {
    id: 'agent_factory',
    title: 'Fábrica de Agentes',
    roleLabel: 'Instancia Especialistas',
    squad: 'meta',
    x: 590,
    y: 55,
  },
  {
    id: 'copywriter_agent',
    title: 'Copywriter 4-Estados',
    roleLabel: 'Karaokê + CTA Diegético',
    squad: 'audiovisual',
    x: 220,
    y: 200,
  },
  {
    id: 'quality_gate',
    title: 'Quality Gate',
    roleLabel: 'Auditoria Lexical & Rigor',
    squad: 'resilience',
    x: 405,
    y: 200,
  },
  {
    id: 'error_handler',
    title: 'Error Handler',
    roleLabel: 'Patch Corretivo & Retry',
    squad: 'resilience',
    x: 405,
    y: 320,
  },
  {
    id: 'visual_director_agent',
    title: 'Diretor Visual',
    roleLabel: 'Candles #F2F2ED/#383D47',
    squad: 'audiovisual',
    x: 590,
    y: 200,
  },
  {
    id: 'motion_compositor_agent',
    title: 'Compositor Z-Space',
    roleLabel: 'Z0–Z4, Blur DOF & 1.3s',
    squad: 'audiovisual',
    x: 775,
    y: 125,
  },
  {
    id: 'sfx_specialist_agent',
    title: 'Engenheiro Foley/SFX',
    roleLabel: 'UI Clacks, Whip & Roleta',
    squad: 'audiovisual',
    x: 775,
    y: 245,
  },
  {
    id: 'narrator_agent',
    title: 'Narrador Dry TTS',
    roleLabel: 'Voz Seca + Breath Cuts',
    squad: 'audiovisual',
    x: 960,
    y: 125,
  },
  {
    id: 'editor_agent',
    title: 'Editor NLE 60fps',
    roleLabel: 'Master 1080x1920 + MP4',
    squad: 'audiovisual',
    x: 960,
    y: 245,
  },
];

export const GRAPH_TOPOLOGY_EDGES: Array<{
  from: LangGraphNodeId;
  to: LangGraphNodeId;
  conditional?: boolean;
  label?: string;
}> = [
  { from: 'orchestrator_init', to: 'master_planner' },
  { from: 'master_planner', to: 'subplan_decomposer' },
  { from: 'subplan_decomposer', to: 'agent_factory' },
  { from: 'agent_factory', to: 'copywriter_agent' },
  { from: 'copywriter_agent', to: 'quality_gate' },
  { from: 'quality_gate', to: 'error_handler', conditional: true, label: 'violação' },
  { from: 'error_handler', to: 'copywriter_agent', conditional: true, label: 'retry' },
  { from: 'quality_gate', to: 'visual_director_agent', conditional: true, label: 'aprovado' },
  { from: 'visual_director_agent', to: 'motion_compositor_agent' },
  { from: 'motion_compositor_agent', to: 'sfx_specialist_agent' },
  { from: 'sfx_specialist_agent', to: 'narrator_agent' },
  { from: 'narrator_agent', to: 'editor_agent' },
];

export const INITIAL_SHOWCASE_RUN: ProductionRunResult = {
  runId: 'cobre-zspace-es-fifo-v2',
  createdAtIso: '2026-11-26T09:46:00.000Z',
  request: {
    theme: 'O preço tocou sua ordem limite no ES. Por que não executou?',
    brandName: 'COBRE.LAB',
    assetLabel: 'ES · 1M',
    pillarId: 'microestrutura_execucao',
    credibilityStamp: 'SIMULADO',
    handleStyle: 'four_squares_cobre',
    voiceName: 'Charon',
    ctaKeyword: 'FILA',
    ctaResource: 'Ficha Técnica de Fila FIFO & Execução Limite',
    simulateFaultOnNode: 'none',
  },
  masterPlan: {
    centralThesis:
      'Tocar o nível no gráfico registra apenas o último negócio impresso; em mercados FIFO como o Mini S&P na CME, sua ordem limite só preenche após o consumo integral dos lotes posicionados à sua frente na fila.',
    hookMechanism:
      'Pavio milimétrico tocando a linha tracejada cobre 5984.00 com caixa cobre travando em "EXECUTOU?" enquanto o Objeto-Âncora Z3 exibe status PENDENTE.',
    pedagogicalGoal:
      'Demonstrar visualmente a diferença mecânica entre toque raso no preço limite e limpeza completa do nível (+1 tick abaixo).',
    validityCondition:
      'Válido em livros centralizados com prioridade estrita Preço-Tempo (algoritmo FIFO puro: ES, NQ, WIN, WDO).',
    essentialLimitation:
      'Em contratos com rateio Pro-Rata (como futuros de juros curtos SOFR), o volume da ordem altera a alocação independentemente da chegada.',
    persistentAnchor: {
      title: 'ORDEM LIMITE #ES-5984',
      codeTag: 'BUY LMT @ 5984.00',
      metricLabel: 'POS. FILA: #612',
      description:
        'Mini-card âncora em Z3 (zero blur) que viaja nítido sobre os Whip Pans acumulando selos [TOQUE RASO] -> [FILA FIFO] -> [REGRA +1 TICK].',
    },
    dmPreviewTopics: [
      '01. Diagrama FIFO vs. Pro-Rata por classe de futuro',
      '02. Filtro de +1 tick para corrigir backtests otimistas',
      '03. Script Python para auditar execuções parciais no replay',
    ],
    targetDurationSec: 35,
    narrativeArcSummary:
      '0-3s Hook + Caixa Cobre -> 3-8s Risco Trim Path na crença errada -> 8-15s Odômetro 640->412 lotes na fila -> 15-22s Whip Pan DOF mostrando limpeza +1 tick -> 22-29s Matriz de validade FIFO vs Pro-Rata -> 29-35s UI Rig Diegético digitando FILA + Card DM.',
  },
  subPlans: [
    {
      id: 'sp-01',
      indexLabel: '01',
      title: 'Roteiro Karaokê 4-Estados & Fechamento Diegético',
      assignedNode: 'copywriter_agent',
      objective:
        'Quebrar os 35s em 6 blocos enxutos (máx. 6 palavras visíveis por vez), marcando 1 palavra-chave travada na caixa cobre e os 3 tópicos objetivos da DM.',
      inputsRequired: ['Plano Mestre', 'Regras de Linguagem §1.3'],
      expectedDeliverables: ['6 cenas cronometradas', 'Arrays de palavras para Karaokê', '3 bullets da DM'],
      validationRule: '<= 7 palavras por bloco; zero adjetivação hype; condição de validade explícita.',
    },
    {
      id: 'sp-02',
      indexLabel: '02',
      title: 'Palco Institucional Zero-Verde/Vermelho & Âncora Z3',
      assignedNode: 'visual_director_agent',
      objective:
        'Desenhar velas institucionais (#F2F2ED alta / #383D47 baixa), gatilho tracejado #C4956A, pílula do ativo e estados do Objeto-Âncora.',
      inputsRequired: ['6 cenas validadas', 'Tokens 90/8/2'],
      expectedDeliverables: ['Séries OHLC limpas', 'Selo [SIMULADO]', 'Keyframes do Objeto-Âncora'],
      validationRule: 'Zero cores varejo (verde/vermelho) e respeito à Zona Morta Y > 1480px.',
    },
    {
      id: 'sp-03',
      indexLabel: '03',
      title: 'Coreografia Z-Space (Z0–Z4) & Micro-Eventos <= 1,3s',
      assignedNode: 'motion_compositor_agent',
      objective:
        'Programar Lens Blur DOF (40px->0px) nas transições Z1, Particle Bridge em Z2, nitidez 100% em Z3, cadência de 1,3s e marca d’água diagonal anti-cópia em Z4.',
      inputsRequired: ['Objetos de cena Z1/Z3', 'Duração 35s a 60fps'],
      expectedDeliverables: ['Mapa de transições DOF', 'Beats <= 1,3s por cena', 'Rota anti-crop Z4'],
      validationRule: 'Curva estrita cubic-bezier(0.16, 1, 0.3, 1); zero frame estático > 1,3s.',
    },
    {
      id: 'sp-04',
      indexLabel: '04',
      title: 'Engenharia Foley & UI Sound Design Seco',
      assignedNode: 'sfx_specialist_agent',
      objective:
        'Cravar transientes secos (box snap, whip DOF, trim scratch, odometer roll, typewriter clacks e clique Publicar) sem música melódica competitiva.',
      inputsRequired: ['Keyframes de motion e micro-eventos'],
      expectedDeliverables: ['Cue sheet em milissegundos', 'Síntese WAV 24kHz mono'],
      validationRule: 'Zero trilha musical alta; picos secos entre -18 dBFS e -13 dBFS.',
    },
    {
      id: 'sp-05',
      indexLabel: '05',
      title: 'Locução Dry & Breath Cuts Sincronizados',
      assignedNode: 'narrator_agent',
      objective:
        'Gerar voz seca na frente com micro-pausas de 0,20s exatamente nos cortes de Whip Pan e síntese WAV do briefing executivo do squad.',
      inputsRequired: ['Texto das 6 cenas', 'Timestamps de transição'],
      expectedDeliverables: ['Áudio WAV 24kHz do Reel', 'Áudio WAV do Briefing dos Agentes'],
      validationRule: 'Pausas respiratórias alinhadas às trocas visuais (3,0s, 8,0s, 15,0s, 22,0s, 29,0s).',
    },
    {
      id: 'sp-06',
      indexLabel: '06',
      title: 'Masterização NLE 1080x1920 60fps & Pacote Python',
      assignedNode: 'editor_agent',
      objective:
        'Consolidar as 5 camadas Z0–Z4 + pistas A1/A2 em master vertical 60fps e exportar o kit completo auditável.',
      inputsRequired: ['Camadas Z0–Z4', 'Locução A1', 'SFX A2'],
      expectedDeliverables: ['Timeline 7 pistas', 'Prompts oficiais preenchidos', 'Master MP4 / JSON'],
      validationRule: 'Margens seguras respeitadas e sincronia frame-accurate em 35,0s.',
    },
  ],
  synthesizedAgents: [
    {
      id: 'ag-meta',
      nodeId: 'agent_factory',
      name: 'Arquiteto Chefe Meta-Squad',
      squadLayer: 'meta',
      specialty: 'Decomposição em 6 subplanos e instanciação de contratos Z-Space',
      systemDirective:
        'Garantir aderência integral ao Manual Laboratório Cobre (90/8/2, Z0–Z4 e cadência de 1,3s) em todos os especialistas.',
      inputContract: 'MasterPlan + 6 SubPlans',
      outputContract: '6 SynthesizedAgentSpecs',
      errorFallbackPolicy: 'Reinstancia diretivas específicas em caso de violação no Quality Gate.',
      spokenRoleSummary:
        'Eu sou o Arquiteto Meta-Agente. Dividi o projeto em seis subplanos técnicos e criei os especialistas de roteiro, palco, Z-Space, foley e edição.',
    },
    {
      id: 'ag-copy',
      nodeId: 'copywriter_agent',
      name: 'Copywriter Karaokê 4-Estados',
      squadLayer: 'audiovisual',
      specialty: 'Blocos enxutos de 5–6 palavras, seletor cobre travado e CTA diegético',
      systemDirective:
        'Escrever 6 blocos curtos de operador sistemático sem promessa fácil, travando 1 palavra-chave por cena e fechando com digitação diegética.',
      inputContract: 'MasterPlan + Subplano 01',
      outputContract: '6 cenas com arrays captionWords + highlightWord + 3 itens DM',
      errorFallbackPolicy: 'Poda lexical automática via Error Handler se ultrapassar 7 palavras.',
      spokenRoleSummary:
        'Eu sou o Copywriter Sistemático. Estruturei as legendas progressivas de quatro estados e o fechamento diegético com prévia real da DM.',
    },
    {
      id: 'ag-vis',
      nodeId: 'visual_director_agent',
      name: 'Diretor de Palco Institucional',
      squadLayer: 'audiovisual',
      specialty: 'Gráficos #F2F2ED / #383D47 (zero verde/vermelho) e Objeto-Âncora Z3',
      systemDirective:
        'Construir gráficos limpos com selo obrigatório [SIMULADO] no HUD superior e manter o Objeto-Âncora Z3 persistente.',
      inputContract: 'Roteiro validado + Tokens Cobre',
      outputContract: 'Geometria OHLC institucional + estados do Objeto-Âncora',
      errorFallbackPolicy: 'Normalização imediata de máximas e mínimas OHLC.',
      spokenRoleSummary:
        'Eu sou o Diretor Visual. Desenhei os candles off-white e grafite sem cores de varejo e criei o mini-card âncora da ordem em 5984.',
    },
    {
      id: 'ag-motion',
      nodeId: 'motion_compositor_agent',
      name: 'Engenheiro de Motion & Z-Space',
      squadLayer: 'audiovisual',
      specialty: '5 camadas Z0–Z4, Lens Blur DOF 40px, Odômetro e regra dos 1,3s',
      systemDirective:
        'Aplicar cubic-bezier(0.16, 1, 0.3, 1) em todos os deslocamentos, Particle Bridge nos cortes, micro-eventos <= 1,3s e marca d’água diagonal anti-crop.',
      inputContract: 'Cenas visuais + Objeto-Âncora Z3',
      outputContract: 'Rigs animados Z0–Z4 + trajetória anti-cópia',
      errorFallbackPolicy: 'Insere beat secundário automático se algum intervalo superar 1,3s.',
      spokenRoleSummary:
        'Eu sou o Compositor Z-Space. Empilhei cinco camadas de profundidade com desfoque de lente nas trocas, mantendo o objeto-âncora sempre cem por cento nítido.',
    },
    {
      id: 'ag-sfx',
      nodeId: 'sfx_specialist_agent',
      name: 'Especialista Foley & UI Sound',
      squadLayer: 'audiovisual',
      specialty: 'Pontuação rítmica por SFX secos cravados no frame (zero música alta)',
      systemDirective:
        'Sincronizar cliques do seletor cobre, whip DOF, risco Trim Paths, roleta de lotes e teclas do comentário.',
      inputContract: 'Keyframes Z-Space + Micro-eventos',
      outputContract: '8 cues acústicos secos em 24kHz WAV',
      errorFallbackPolicy: 'Evita colisão de transientes em janelas menores que 220ms.',
      spokenRoleSummary:
        'Eu sou o Especialista em Sound Design. Eliminei trilhas musicais competitivas e cravei cliques secos, roleta digital e digitação no frame exato.',
    },
    {
      id: 'ag-nar',
      nodeId: 'narrator_agent',
      name: 'Diretor de Locução Dry TTS',
      squadLayer: 'audiovisual',
      specialty: 'Voz seca na frente com breath-cuts de 0,20s nas transições',
      systemDirective:
        'Posicionar micro-pausas limpas de 0,20s exatamente nos cortes visuais fortes para destacar os SFX de transição.',
      inputContract: 'Script das 6 cenas + Resumo do Squad',
      outputContract: 'Locução 24kHz WAV + Briefing Executivo WAV',
      errorFallbackPolicy: 'Backoff exponencial na chamada gemini-3.8-flash-lite-tts.',
      spokenRoleSummary:
        'Eu sou o Diretor de Locução. Sintetizei voz seca e firme com cortes respiratórios exatos nos momentos de transição.',
    },
  ],
  scenes: [
    {
      sceneNumber: 1,
      phaseLabel: '00:00 – 00:03 · Hook & Seletor Cobre',
      startSec: 0,
      endSec: 3,
      narrationText: 'O preço tocou sua ordem limite. Por que não executou?',
      breathPauseAfterSec: 0.2,
      captionWords: ['O', 'preço', 'tocou', 'sua', 'ordem.', 'Não', 'EXECUTOU?'],
      highlightWord: 'EXECUTOU?',
      rigType: 'candlestick_fifo_hook',
      transitionIn: 'cut_clean_anchor',
      lensBlurStartPx: 0,
      particleBridgeActive: false,
      anchorState: {
        xPct: 50,
        yPct: 76,
        scale: 1,
        statusBadge: 'PENDENTE · 5984.00',
        attachedStickers: ['LMT BUY'],
      },
      microEvents: [
        { offsetSec: 0.25, label: 'Box Snap', visualAction: 'Seletor cobre trava em EXECUTOU? (0,26s)' },
        { offsetSec: 1.3, label: 'Wick Pulse', visualAction: 'Pavio da vela 09:32 toca linha tracejada 5984.00' },
        { offsetSec: 2.4, label: 'Anchor Lock', visualAction: 'Objeto-Âncora Z3 entra 100% nítido na base do palco' },
      ],
      visualDescription:
        'Gráfico institucional ES · 1M (velas #F2F2ED e #383D47) mostrando pavio exato em 5984.00 sem preenchimento.',
      credibilityStamp: 'SIMULADO',
      candles: [
        { timeLabel: '09:30', open: 5988.0, high: 5989.5, low: 5987.25, close: 5989.0 },
        { timeLabel: '09:31', open: 5989.0, high: 5989.25, low: 5985.5, close: 5986.0 },
        { timeLabel: '09:32', open: 5986.0, high: 5987.5, low: 5984.0, close: 5987.0, isFocus: true },
        { timeLabel: '09:33', open: 5987.0, high: 5990.0, low: 5986.75, close: 5989.5 },
      ],
      levels: [{ price: 5984.0, label: 'BUY LMT · 5984.00', style: 'dashed' }],
    },
    {
      sceneNumber: 2,
      phaseLabel: '00:03 – 00:08 · Crença Riscada (Trim Paths)',
      startSec: 3,
      endSec: 8,
      narrationText:
        'Muita gente acha que tocar o nível garante entrada. Mas o gráfico mostra apenas o último negócio.',
      breathPauseAfterSec: 0.22,
      captionWords: ['O', 'gráfico', 'mostra', 'só', 'o', 'último', 'NEGÓCIO'],
      highlightWord: 'NEGÓCIO',
      rigType: 'trim_strike_belief',
      transitionIn: 'whip_pan_vertical_dof',
      lensBlurStartPx: 38,
      particleBridgeActive: true,
      strikeOutText: 'MITO: "TOCOU NA LINHA = EXECUTOU"',
      anchorState: {
        xPct: 50,
        yPct: 77,
        scale: 0.96,
        statusBadge: 'TOQUE RASO · 0 FILL',
        attachedStickers: ['LMT BUY', 'ÚLT. TRADE'],
      },
      microEvents: [
        { offsetSec: 0.2, label: 'Whip DOF', visualAction: 'Entrada vertical com Lens Blur 38px -> 0px (8 frames)' },
        { offsetSec: 1.25, label: 'Trim Strike', visualAction: 'Linha cobre (Trim Paths 0->100%) risca a crença errada' },
        { offsetSec: 2.6, label: 'Dual Sticker', visualAction: 'Selo ÚLT. TRADE cola simultâneo no Objeto-Âncora Z3' },
        { offsetSec: 3.9, label: 'Candle Zoom', visualAction: 'Destaque sutil no fechamento comprador sem você' },
      ],
      visualDescription:
        'Banner com hipótese superficial riscada por linha cobre animada (Trim Paths) + gráfico mostrando subida até 5991.',
      credibilityStamp: 'SIMULADO',
      candles: [
        { timeLabel: '09:31', open: 5989.0, high: 5989.25, low: 5985.5, close: 5986.0 },
        { timeLabel: '09:32', open: 5986.0, high: 5987.5, low: 5984.0, close: 5987.0, isFocus: true },
        { timeLabel: '09:33', open: 5987.0, high: 5990.0, low: 5986.75, close: 5989.5 },
        { timeLabel: '09:34', open: 5989.5, high: 5991.75, low: 5989.0, close: 5991.25 },
      ],
      levels: [{ price: 5984.0, label: 'MÍNIMA IMPRESSA · 5984.00', style: 'dashed' }],
    },
    {
      sceneNumber: 3,
      phaseLabel: '00:08 – 00:15 · Odômetro Z-Space (Fila FIFO)',
      startSec: 8,
      endSec: 15,
      narrationText:
        'No livro central existe fila de chegada. Haviam seiscentos e quarenta lotes antes do seu, e só duzentos saíram.',
      breathPauseAfterSec: 0.2,
      captionWords: ['640', 'lotes', 'na', 'frente', 'na', 'FILA'],
      highlightWord: 'FILA',
      rigType: 'odometer_queue_roll',
      transitionIn: 'zoom_zspace_odometer',
      lensBlurStartPx: 42,
      particleBridgeActive: true,
      odometerFrom: 640,
      odometerTo: 412,
      odometerUnit: 'LOTES RESTANTES À FRENTE',
      anchorState: {
        xPct: 50,
        yPct: 77,
        scale: 1,
        statusBadge: 'POS. #612 → #384',
        attachedStickers: ['LMT BUY', 'FIFO CME'],
      },
      microEvents: [
        { offsetSec: 0.2, label: 'DOF Focus', visualAction: 'Gráfico anterior desfoca; Odômetro entra em foco nítido' },
        { offsetSec: 1.2, label: 'Slot Roll', visualAction: 'Dígitos rolam verticalmente 640 -> 412 em máscara retangular' },
        { offsetSec: 2.5, label: 'Queue Bar', visualAction: 'Barra de progresso FIFO estanca em 35% consumido' },
        { offsetSec: 3.8, label: 'Anchor Update', visualAction: 'Objeto-Âncora Z3 atualiza posição #612 -> #384 sem desfocar' },
        { offsetSec: 5.1, label: 'Liquidity Exhaust', visualAction: 'Indicador mostra exaustão da agressão vendedora' },
      ],
      visualDescription:
        'Odômetro mecânico/digital rolando de 640 para 412 contratos restantes na fila de 5984.00 enquanto partículas Z2 flutuam.',
      credibilityStamp: 'SIMULADO',
      candles: [
        { timeLabel: '09:30', open: 5987.5, high: 5988.0, low: 5986.0, close: 5986.5 },
        { timeLabel: '09:31', open: 5986.5, high: 5987.0, low: 5984.5, close: 5985.0 },
        { timeLabel: '09:32', open: 5985.0, high: 5986.25, low: 5984.0, close: 5985.75, isFocus: true },
        { timeLabel: '09:33', open: 5985.75, high: 5988.5, low: 5985.5, close: 5988.25 },
      ],
      levels: [{ price: 5984.0, label: 'FILA PARCIAL · 228/640', style: 'dashed' }],
    },
    {
      sceneNumber: 4,
      phaseLabel: '00:15 – 00:22 · Limpeza de Nível (+1 Tick)',
      startSec: 15,
      endSec: 22,
      narrationText:
        'A execução limite só fica garantida quando o preço negocia um tick abaixo, limpando toda a fila.',
      breathPauseAfterSec: 0.22,
      captionWords: ['Garantia', 'exige', 'negócio', 'abaixo', 'do', 'NÍVEL'],
      highlightWord: 'NÍVEL',
      rigType: 'whip_dof_sweep_chart',
      transitionIn: 'whip_pan_vertical_dof',
      lensBlurStartPx: 45,
      particleBridgeActive: true,
      anchorState: {
        xPct: 50,
        yPct: 77,
        scale: 1.02,
        statusBadge: 'EXECUTADA @ 5984.00',
        attachedStickers: ['LMT BUY', 'FIFO CME', '+1 TICK OK'],
      },
      microEvents: [
        { offsetSec: 0.2, label: 'Whip Pan 45px', visualAction: 'Troca rápida vertical com Camera Lens Blur 45px -> 0px' },
        { offsetSec: 1.3, label: 'Sweep Line', visualAction: 'Segunda linha cobre surge em 5983.75 (-1 tick)' },
        { offsetSec: 2.6, label: 'Fill Stamp', visualAction: 'Carimbo +1 TICK OK cola no Objeto-Âncora Z3 com leve giro' },
        { offsetSec: 3.9, label: 'Arc Vector', visualAction: 'Curva Bezier liga o trade em 5983.75 à alta subsequente' },
      ],
      visualDescription:
        'Comparação direta: vela perfura até 5983.75, limpa integralmente o nível 5984.00 e valida preenchimento no Objeto-Âncora.',
      credibilityStamp: 'SIMULADO',
      candles: [
        { timeLabel: '10:02', open: 5987.0, high: 5987.5, low: 5985.0, close: 5985.25 },
        { timeLabel: '10:03', open: 5985.25, high: 5985.75, low: 5983.75, close: 5985.5, isFocus: true },
        { timeLabel: '10:04', open: 5985.5, high: 5988.75, low: 5985.25, close: 5988.5 },
        { timeLabel: '10:05', open: 5988.5, high: 5991.0, low: 5988.25, close: 5990.75 },
      ],
      levels: [
        { price: 5984.0, label: 'ORDEM PREENCHIDA · 5984.00', style: 'solid' },
        { price: 5983.75, label: 'NEGÓCIO IMPRESSO · 5983.75', style: 'dashed' },
      ],
    },
    {
      sceneNumber: 5,
      phaseLabel: '00:22 – 00:29 · Condição de Validade & Limite',
      startSec: 22,
      endSec: 29,
      narrationText:
        'Essa regra vale em livros FIFO como ES e mini-índice. Em backtest de vela, exija sempre um tick além.',
      breathPauseAfterSec: 0.25,
      captionWords: ['No', 'backtest,', 'exija', 'um', 'tick', 'ALÉM'],
      highlightWord: 'ALÉM',
      rigType: 'validity_matrix_dual',
      transitionIn: 'particle_bridge_dissolve',
      lensBlurStartPx: 32,
      particleBridgeActive: true,
      anchorState: {
        xPct: 50,
        yPct: 77,
        scale: 1,
        statusBadge: 'VALIDADO · REGRA FIFO',
        attachedStickers: ['FIFO: SIM', 'PRO-RATA: NÃO'],
      },
      microEvents: [
        { offsetSec: 0.25, label: 'Matrix Pop', visualAction: 'Grade comparativa FIFO vs. Pro-Rata entra com overshoot 108%' },
        { offsetSec: 1.35, label: 'Row 1 Check', visualAction: 'Destaca validade em ES / NQ / WIN / WDO' },
        { offsetSec: 2.7, label: 'Row 2 Limit', visualAction: 'Expõe exceção honesta em contratos Pro-Rata (Taxas/DI)' },
        { offsetSec: 4.1, label: 'Backtest Rule', visualAction: 'Fixa regra prática de +1 tick no filtro de simulação' },
      ],
      visualDescription:
        'Matriz limpa de engenharia expondo onde a regra funciona (FIFO puro) e sua limitação essencial (livros Pro-Rata).',
      credibilityStamp: 'BACKTEST',
      candles: [
        { timeLabel: 'BT-1', open: 5985.0, high: 5986.0, low: 5984.0, close: 5985.75 },
        { timeLabel: 'BT-2', open: 5985.75, high: 5986.25, low: 5983.75, close: 5986.0, isFocus: true },
        { timeLabel: 'BT-3', open: 5986.0, high: 5989.25, low: 5985.75, close: 5989.0 },
      ],
      levels: [{ price: 5983.75, label: 'FILTRO REALISTA · +1 TICK', style: 'solid' }],
    },
    {
      sceneNumber: 6,
      phaseLabel: '00:29 – 00:35 · Fechamento Diegético (UI Rig + DM)',
      startSec: 29,
      endSec: 35,
      narrationText:
        'Comente FILA aqui embaixo para receber na DM a ficha visual de execução e o filtro de backtest.',
      breathPauseAfterSec: 0.15,
      captionWords: ['Comente', 'FILA', 'e', 'receba', 'a', 'ficha'],
      highlightWord: 'FILA',
      rigType: 'diegetic_comment_dm_rig',
      transitionIn: 'ui_rig_expand',
      lensBlurStartPx: 30,
      particleBridgeActive: false,
      dmDeliverableBullets: [
        '01. Diagrama FIFO vs. Pro-Rata por ativo futuro',
        '02. Filtro de +1 tick para calibrar backtests',
        '03. Script Python para auditar ordens no replay',
      ],
      anchorState: {
        xPct: 50,
        yPct: 28,
        scale: 0.9,
        statusBadge: 'KIT PRONTO NA DM',
        attachedStickers: ['PDF + PY'],
      },
      microEvents: [
        { offsetSec: 0.3, label: 'Typewriter', visualAction: 'Campo de comentário digita F-I-L-A letra por letra' },
        { offsetSec: 1.5, label: 'Bezier Cursor', visualAction: 'Cursor desliza em curva suave até o botão cobre Publicar' },
        { offsetSec: 2.3, label: 'Click Scale', visualAction: 'Clique tátil (100% -> 85% -> 100%) dispara envio' },
        { offsetSec: 2.8, label: 'DM Card Pop', visualAction: 'Abre Cartão #1A1D21 acima listando os 3 tópicos da entrega' },
      ],
      visualDescription:
        'Simulação diegética: barra de comentário digitando FILA, clique do cursor em Publicar e abertura do card de prévia da DM.',
      credibilityStamp: 'ILUSTRATIVO',
      candles: [
        { timeLabel: '01', open: 5984.0, high: 5986.5, low: 5983.75, close: 5986.0, isFocus: true },
        { timeLabel: '02', open: 5986.0, high: 5988.5, low: 5985.75, close: 5988.25 },
      ],
      levels: [{ price: 5984.0, label: 'RECURSO · FILA', style: 'dashed' }],
    },
  ],
  sfxCues: [
    {
      id: 'sfx-01',
      sceneNumber: 1,
      triggerSec: 0.22,
      sfxType: 'ui_box_snap',
      label: 'Snap Mecânico Seletor Cobre',
      acousticProfile: 'Duplo clique metálico seco em 2.7 kHz (zero reverb)',
      levelDb: -14,
      purpose: 'Travar a caixa cobre com alças sobre "EXECUTOU?".',
    },
    {
      id: 'sfx-02',
      sceneNumber: 2,
      triggerSec: 3.05,
      sfxType: 'whip_whoosh_dof',
      label: 'Whip Pan + Desfoque de Lente',
      acousticProfile: 'Passagem filtrada curta (180 Hz -> 640 Hz, 190ms)',
      levelDb: -16,
      purpose: 'Acompanhar o Camera Lens Blur 38px -> 0px na troca para Cena 2.',
    },
    {
      id: 'sfx-03',
      sceneNumber: 2,
      triggerSec: 4.25,
      sfxType: 'trim_scratch',
      label: 'Risco Trim Paths no Mito',
      acousticProfile: 'Traço tátil seco de grafite/régua em 3.4 kHz (140ms)',
      levelDb: -15,
      purpose: 'Pontuar a linha cobre riscando a crença superficial.',
    },
    {
      id: 'sfx-04',
      sceneNumber: 3,
      triggerSec: 9.15,
      sfxType: 'odometer_roll',
      label: 'Roleta Digital 640 → 412 Lotes',
      acousticProfile: 'Série rápida de 6 micro-cliques mecânicos de contador',
      levelDb: -15,
      purpose: 'Materializar a rolagem vertical dos contratos na fila FIFO.',
    },
    {
      id: 'sfx-05',
      sceneNumber: 4,
      triggerSec: 15.05,
      sfxType: 'whip_whoosh_dof',
      label: 'Whip Pan Vertical Cena 4',
      acousticProfile: 'Transiente aerodinâmico abafado sincronizado ao DOF 45px',
      levelDb: -16,
      purpose: 'Costurar o corte mantendo o Objeto-Âncora Z3 nítido.',
    },
    {
      id: 'sfx-06',
      sceneNumber: 4,
      triggerSec: 17.6,
      sfxType: 'stamp_thud',
      label: 'Carimbo +1 TICK no Objeto-Âncora',
      acousticProfile: 'Impacto grave-médio curto (92 Hz + clique em 1.8 kHz)',
      levelDb: -14,
      purpose: 'Confirmar validação colada no Objeto-Âncora Z3.',
    },
    {
      id: 'sfx-07',
      sceneNumber: 6,
      triggerSec: 29.4,
      sfxType: 'key_typewriter',
      label: 'Digitação Mecânica F-I-L-A',
      acousticProfile: '4 clacks secos de switch tátil sem cauda de sala',
      levelDb: -15,
      purpose: 'Acompanhar o efeito Typewriter no campo de comentário.',
    },
    {
      id: 'sfx-08',
      sceneNumber: 6,
      triggerSec: 31.3,
      sfxType: 'cursor_click_dm',
      label: 'Clique em Publicar + Pop Card DM',
      acousticProfile: 'Clique de mouse preciso + pop grave suave em 140 Hz',
      levelDb: -13,
      purpose: 'Acionar a expansão do Cartão de Prévia do Recurso na DM.',
    },
  ],
  narration: {
    voiceName: 'Charon',
    vocalStyleDirective:
      'Locução dry & compressed na frente, operador sistemático em português brasileiro, sem eco de sala, respeitando micro-pausas de 0,20s nas transições.',
    reelFullTranscript:
      'O preço tocou sua ordem limite. Por que não executou? Muita gente acha que tocar o nível garante entrada. Mas o gráfico mostra apenas o último negócio. No livro central existe fila de chegada. Haviam seiscentos e quarenta lotes antes do seu, e só duzentos saíram. A execução limite só fica garantida quando o preço negocia um tick abaixo, limpando toda a fila. Essa regra vale em livros FIFO como ES e mini-índice. Em backtest de vela, exija sempre um tick além. Comente FILA aqui embaixo para receber na DM a ficha visual de execução e o filtro de backtest.',
    agentBriefingTranscript:
      'Relatório de engenharia do Squad Laboratório Cobre. Dividimos o plano mestre em seis subplanos. O Copywriter estruturou legendas progressivas de quatro estados e o fechamento diegético. O Diretor Visual aplicou velas institucionais sem verde ou vermelho e fixou o objeto-âncora nítido em Z3. O Compositor Z-Space programou desfoque de lente nas trocas, micro-eventos a cada um vírgula três segundo e marca d’água diagonal anti-cópia.',
    estimatedWpm: 148,
    breathCutTimestampsSec: [3.0, 8.0, 15.0, 22.0, 29.0],
  },
  editing: {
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
      .replaceAll('{{MARCA}}', 'COBRE.LAB')
      .replaceAll('{{SELO}}', 'SIMULADO'),
    coverPromptReady: OFFICIAL_PROMPTS.cover916
      .replaceAll('{{MARCA}}', 'COBRE.LAB')
      .replaceAll('{{SELO}}', 'SIMULADO')
      .replaceAll('{{ATIVO}}', 'ES · 1M')
      .replaceAll('{{LINHA_1}}', 'O preço tocou sua ordem.')
      .replaceAll('{{LINHA_2}}', 'Por que não EXECUTOU?')
      .replaceAll('{{PALAVRA_CHAVE}}', 'EXECUTOU?'),
    scriptDecupagemPromptReady: OFFICIAL_PROMPTS.scriptDecupagem
      .replaceAll('{{MARCA}}', 'COBRE.LAB')
      .replaceAll('{{TEMA}}', 'O preço tocou sua ordem limite no ES. Por que não executou?')
      .replaceAll('{{SELO}}', 'SIMULADO')
      .replaceAll('{{ATIVO}}', 'ES · 1M')
      .replaceAll('{{CTA_PALAVRA}}', 'FILA')
      .replaceAll('{{CTA_RECURSO}}', 'Ficha Técnica de Fila FIFO & Execução Limite'),
    zLayerBlocks: [
      {
        id: 'z4-hud',
        layer: 'Z4_HUD_KARAOKÊ_WATERMARK',
        label: 'HUD [COBRE.LAB | SIMULADO] + Karaokê 4-Estados + Watermark Diagonal',
        startSec: 0,
        endSec: 35,
        detail: 'Deriva anti-crop contínua 22% opacidade + 6 caixas cobre travadas',
      },
      {
        id: 'z3-anchor',
        layer: 'Z3_ANCORA_NITIDA',
        label: 'Objeto-Âncora: ORDEM #ES-5984 (Zero Blur)',
        startSec: 0.4,
        endSec: 35,
        detail: 'Viaja 100% nítido por cima dos Lens Blurs acumulando 3 selos',
      },
      {
        id: 'z2-bridge',
        layer: 'Z2_PARTICLE_BRIDGE',
        label: 'Partículas Vetoriais Carry-Over nos Cortes',
        startSec: 2.8,
        endSec: 29.2,
        detail: 'Costura visual contínua nas trocas de 03s, 08s, 15s e 22s',
      },
      {
        id: 'z1-s1',
        layer: 'Z1_PALCO_LENS_BLUR',
        label: 'C1–C2: Candle 5984 + Risco Trim Path',
        startSec: 0,
        endSec: 8,
        detail: 'Whip Pan DOF 38px em 03.0s',
      },
      {
        id: 'z1-s2',
        layer: 'Z1_PALCO_LENS_BLUR',
        label: 'C3–C4: Odômetro 640→412 + Limpeza 5983.75',
        startSec: 8,
        endSec: 22,
        detail: 'Slot Roll + Whip Pan DOF 45px em 15.0s',
      },
      {
        id: 'z1-s3',
        layer: 'Z1_PALCO_LENS_BLUR',
        label: 'C5–C6: Matriz FIFO + UI Rig Comentário/DM',
        startSec: 22,
        endSec: 35,
        detail: 'Typewriter FILA + Clique Publicar + Card 3 Tópicos',
      },
      {
        id: 'z0-bg',
        layer: 'Z0_GRID_FIXO',
        label: 'Fundo #090B0D + Micro-Grade 28px + Régua X=32',
        startSec: 0,
        endSec: 35,
        detail: 'Proporção cromática estrita 90 / 8 / 2',
      },
      {
        id: 'a1-vox',
        layer: 'A1_VOZ_DRY_BREATHCUTS',
        label: 'Locução Dry (Charon · 24kHz WAV) c/ 5 Breath Cuts',
        startSec: 0,
        endSec: 34.7,
        detail: 'Micro-pausas de 0,20s em 3s, 8s, 15s, 22s, 29s',
      },
      {
        id: 'a2-sfx',
        layer: 'A2_SFX_FOLEY_UI',
        label: '8 Gatilhos Foley Secos (Zero Música Competitiva)',
        startSec: 0.2,
        endSec: 32.5,
        detail: 'Snap, Whip DOF, Scratch, Odometer, Stamp, Typewriter, Click',
      },
    ],
    exportChecklist: [
      'Regra cromática 90% Escuros / 8% Off-White / 2% Cobre respeitada (zero verde/vermelho)',
      '5 camadas Z-Space ativas: Z3 Objeto-Âncora jamais recebe desfoque nas transições Z1',
      'Legenda Karaokê operando nos 4 estados (0% futuro, #F2F2ED ativo, #8C8F94 45% passado, caixa cobre travada)',
      'Cadência de micro-eventos <= 1,3s e curvas cubic-bezier(0.16, 1, 0.3, 1)',
      'Marca d’água anti-cópia em trajetória diagonal contínua e Zona Morta (Y > 1480px) livre',
      'Fechamento diegético (29–35s) com digitação da palavra-chave + Card de 3 tópicos da DM',
    ],
  },
  errorIncidents: [],
  traceEvents: [
    {
      stepIndex: 1,
      nodeId: 'orchestrator_init',
      status: 'completed',
      durationMs: 36,
      summary: 'Tokens 90/8/2, Zonas Seguras 1080x1920 e Pilar 01 (Microestrutura) carregados.',
      timestampIso: '2026-11-26T09:46:01.000Z',
    },
    {
      stepIndex: 2,
      nodeId: 'master_planner',
      status: 'completed',
      durationMs: 840,
      summary: 'Tese FIFO definida + Objeto-Âncora Z3 (ORDEM #ES-5984) + 3 tópicos de entrega na DM.',
      timestampIso: '2026-11-26T09:46:01.840Z',
    },
    {
      stepIndex: 3,
      nodeId: 'subplan_decomposer',
      status: 'completed',
      durationMs: 620,
      summary: 'Plano Mestre fatiado em 6 subplanos de engenharia audiovisual e motion.',
      timestampIso: '2026-11-26T09:46:02.460Z',
    },
    {
      stepIndex: 4,
      nodeId: 'agent_factory',
      status: 'completed',
      durationMs: 790,
      summary: '6 agentes especialistas instanciados com contratos Z-Space e fallback.',
      timestampIso: '2026-11-26T09:46:03.250Z',
    },
    {
      stepIndex: 5,
      nodeId: 'copywriter_agent',
      status: 'completed',
      durationMs: 980,
      summary: '6 cenas redigidas com arrays Karaokê 4-estados e fechamento diegético.',
      timestampIso: '2026-11-26T09:46:04.230Z',
    },
    {
      stepIndex: 6,
      nodeId: 'quality_gate',
      status: 'completed',
      durationMs: 29,
      summary: 'Aprovado: <= 7 palavras/bloco, zero termos proibidos e 3 tópicos DM verificados.',
      timestampIso: '2026-11-26T09:46:04.259Z',
    },
    {
      stepIndex: 7,
      nodeId: 'visual_director_agent',
      status: 'completed',
      durationMs: 910,
      summary: 'Candles institucionais (#F2F2ED/#383D47), selo [SIMULADO] e Objeto-Âncora gerados.',
      timestampIso: '2026-11-26T09:46:05.169Z',
    },
    {
      stepIndex: 8,
      nodeId: 'motion_compositor_agent',
      status: 'completed',
      durationMs: 740,
      summary: 'Camadas Z0–Z4, Lens Blur 38–45px, Odômetro, beats <= 1,3s e rota anti-crop montados.',
      timestampIso: '2026-11-26T09:46:05.909Z',
    },
    {
      stepIndex: 9,
      nodeId: 'sfx_specialist_agent',
      status: 'completed',
      durationMs: 560,
      summary: '8 transientes secos de UI/foley cravados nos keyframes sem música competitiva.',
      timestampIso: '2026-11-26T09:46:06.469Z',
    },
    {
      stepIndex: 10,
      nodeId: 'narrator_agent',
      status: 'completed',
      durationMs: 530,
      summary: 'Locução dry Charon estruturada com 5 breath-cuts de 0,20s nas transições.',
      timestampIso: '2026-11-26T09:46:06.999Z',
    },
    {
      stepIndex: 11,
      nodeId: 'editor_agent',
      status: 'completed',
      durationMs: 420,
      summary: 'Master 1080x1920 60fps consolidada em 7 pistas (Z0–Z4 + A1 + A2).',
      timestampIso: '2026-11-26T09:46:07.419Z',
    },
  ],
};
