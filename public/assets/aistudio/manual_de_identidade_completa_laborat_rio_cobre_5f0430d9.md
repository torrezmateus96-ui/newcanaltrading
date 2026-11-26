# MANUAL DE IDENTIDADE VISUAL, EDITORIAL E MOTION
**Conceito Central:** Laboratório Cobre  
**Formato Principal:** Vídeo Curto Vertical ($1080 \times 1920\text{ px}$) & Carrosséis Técnicos ($1080 \times 1350\text{ px}$)  
**Placeholder de Marca:** `[SUA MARCA]` *(substituir pelo nome definitivo do perfil)*

---

## 1. ESSÊNCIA, POSICIONAMENTO E TOM DE VOZ

### 1.1 Conceito da Marca ("Laboratório Financeiro")
O perfil opera visualmente e narrativamente como um **laboratório de engenharia aplicada ao mercado**, unindo execução técnica, dados verificáveis e inteligência artificial. Em vez da estética ruidosa do varejo financeiro (cores neon, fotos ostentação, setas verdes/vermelhas exageradas e promessas de ganho fácil), a marca comunica **controle, método, clareza mecânica e redução de esforço manual**.

### 1.2 Cartão Estratégico de Posicionamento
* **Persona Central:** Operador ou investidor interessado em processo, leitura técnica, dados e automação/IA.
* **Desejo Dominante:** Ganhar controle sobre decisões operacionais e eliminar trabalho manual repetitivo ou emocional.
* **Promessa Editorial:** Transformar mecanismos complexos, dados e ferramentas de IA em sistemas visuais imediatamente compreensíveis.
* **Razão para Acreditar:** Demonstração visual limpa, condições de validade explícitas, exposição honesta de falhas/limites e identificação rigorosa dos dados (`REAL`, `SIMULADO`, `BACKTEST` ou `ILUSTRATIVO`).
* **Arquétipo e Voz:** Engenheiro / Operador Sistemático. Frases curtas, vocabulário concreto, zero adjetivação exagerada, zero promessa de rentabilidade.

### 1.3 Regras de Ouro de Linguagem
* **Nunca usar:** "Segredo revelado", "Estratégia infalível", "Dinheiro fácil", "100% de acerto", pontos de exclamação em excesso.
* **Sempre usar:** Condições claras ("Nesta amostra...", "Quando esta condição falha...", "O custo oculto aqui é..."), verbos de verificação ("Testar", "Medir", "Isolar", "Comparar", "Automatizar").

---

## 2. SISTEMA DE CORES (DESIGN TOKENS & REGRA 90 / 8 / 2)

A identidade obedece rigorosamente à proporção cromática **90% Escuros / 8% Off-White / 2% Cobre**. O cobre nunca deve pintar fundos grandes; ele existe apenas para guiar o olho humano ao ponto focal exato de cada segundo do vídeo.

| Token | Papel no Sistema | Código HEX / RGBA | Regra de Aplicação |
| :--- | :--- | :--- | :--- |
| `BG_PRIMARY` | Fundo Principal | `#090B0D` | Fundo absoluto de todas as capas, vídeos e stories. |
| `CARD_SURFACE` | Janelas e Painéis | `#1A1D21` | Fundo de molduras de aplicativo, gráficos, caixas de DM e tabelas. |
| `CARD_ELEVATED` | Sub-blocos Internos | `#14171A` | Áreas internas de contraste sutil dentro de um cartão. |
| `BORDER_SUBTLE` | Contornos de UI | `#282C33` | Bordas finas ($1.5\text{ px}$) em volta dos cartões e divisórias. |
| `TEXT_PRIMARY` | Foco e Leitura Ativa | `#F2F2ED` | Títulos principais, palavra ativa na narração e velas de alta. |
| `TEXT_SECONDARY` | Apoio e Contexto | `#8C8F94` | Palavras já faladas/futuras na legenda, eixos, subtítulos e notas. |
| `CANDLE_NEUTRAL` | Baixa / Comparação | `#383D47` | Velas de baixa no gráfico e barras comparativas secundárias. |
| `ACCENT_COPPER` | Acento Principal | `#C4956A` | Caixa de seleção, linhas de nível no gráfico, pílulas de ativo e cursores. |
| `ACCENT_GLOW` | Destaque Translúcido | `rgba(196, 149, 106, 0.14)` | Preenchimento interno suave dentro de zonas de preço ou caixas selecionadas. |

### Regra de Gráficos Institucionais (Zero Verde/Vermelho)
* **Velas de Alta (Bullish):** Preenchimento sólido em `#F2F2ED` (Off-White).
* **Velas de Baixa (Bearish):** Preenchimento sólido em `#383D47` (Grafite) ou vazadas com contorno `#8C8F94`.
* **Nível, Gatilho, Liquidez ou Ordem Explicada:** Linha tracejada ou sólida em `#C4956A` (Cobre) com espessura de $2\text{ px}$ a $3\text{ px}$.

---

## 3. SISTEMA TIPOGRÁFICO E HIERARQUIA

Combinação de três pesos funcionais que separam **narrativa**, **explicação** e **metadado técnico**:

1. **Títulos de Capa e Legendas Dinâmicas (Voz Principal):**
   * **Fonte:** `Inter Tight` — Pesos **Bold (700)** ou **ExtraBold (800)**
   * **Tamanho (em $1080 \times 1920\text{ px}$):** $56\text{ px}$ a $68\text{ px}$ nos vídeos; $72\text{ px}$ a $84\text{ px}$ nas capas.
   * **Espaçamento:** Tracking em $-0.02\text{ em}$ ($-2\%$); Altura de linha (*line-height*) em $112\%$.

2. **Textos Internos de Cartões, Listas e Subtítulos:**
   * **Fonte:** `Inter` — Pesos **Regular (400)** e **Medium (500)**
   * **Tamanho:** $30\text{ px}$ a $38\text{ px}$.
   * **Espaçamento:** Tracking em $0\text{ em}$; Altura de linha em $130\%$.

3. **Rótulos Técnicos, Ativos, Eixos e Selos de Transparência:**
   * **Fonte:** `JetBrains Mono` — Peso **Medium (500)**
   * **Tamanho:** $20\text{ px}$ a $26\text{ px}$ (sempre em CAIXA ALTA).
   * **Espaçamento:** Tracking aberto em $+0.06\text{ em}$ ($+6\%$).
   * **Exemplos:** `ES · 1M` | `WIN · 5M` | `BTC · 15M` | `SIMULADO` | `BACKTEST N=250`

---

## 4. ARQUITETURA DE TELA E MARGENS DE SEGURANÇA ($1080 \times 1920\text{ px}$)

Todo frame do vídeo deve respeitar rigorosamente o fatiamento vertical abaixo para evitar sobreposição com os botões do Instagram Reels, TikTok e YouTube Shorts:

* **Faixa 1 — HUD Superior Fixo ($Y = 110\text{ px}$ a $170\text{ px}$):**
  * Esquerda ($X = 80\text{ px}$): Wordmark discreto `[SUA MARCA]` em `Inter` ou `JetBrains Mono` ($22\text{ px}$, cor `#8C8F94`, tracking $+12\%$).
  * Direita ($X = 1000\text{ px}$, alinhado à direita): Selo técnico fixo `[ REAL ]`, `[ SIMULADO ]` ou `[ ILUSTRATIVO ]` em `JetBrains Mono` ($20\text{ px}$, borda `#282C33`).
* **Faixa 2 — Zona de Legenda "Karaokê Técnico" ($Y = 220\text{ px}$ a $500\text{ px}$):**
  * Bloco centralizado horizontalmente, largura máxima de $900\text{ px}$.
  * Máximo de **2 a 3 linhas simultâneas** (até 7 palavras por bloco).
* **Faixa 3 — Palco Visual / Objeto de Cena ($Y = 540\text{ px}$ a $1460\text{ px}$):**
  * Área nobre onde vivem os cartões de aplicativo, gráficos, fluxogramas de IA e comparações lado a lado.
  * Largura padrão dos cartões: $920\text{ px}$ (margem de $80\text{ px}$ de cada lado), raio de borda de $16\text{ px}$, contorno de $1.5\text{ px}$ em `#282C33`.
* **Faixa 4 — Zona Morta da Plataforma ($Y = 1480\text{ px}$ a $1920\text{ px}$ e lateral direita $X > 940\text{ px}$ abaixo do meio):**
  * **Proibido** posicionar textos essenciais, números ou conclusões nesta área (coberta por nome de usuário, legenda do post, barra de áudio e ícones de engajamento).

---

## 5. ASSINATURAS VISUAIS PROPRIETÁRIAS (ELEMENTOS DE CENA)

### 5.1 Textura de Fundo de Laboratório
* Fundo `#090B0D` com uma **grade de pontos sutil** (*dot grid* espaçada a cada $28\text{ px}$, pontos de $2\text{ px}$ em branco com opacidade entre $5\%$ e $7\%$).
* Diferencial opcional de terminal: micro-marcações de régua vertical discreta na margem esquerda ($X = 32\text{ px}$, opacidade $8\%$), remetendo a um eixo institucional de preço.

### 5.2 A Caixa de Seleção Cobre (Assinatura Principal)
* Em cada bloco importante de texto (e obrigatoriamente na capa e nos primeiros $3\text{ segundos}$), **apenas UMA palavra-chave** recebe a cor `#C4956A` envolta por um retângulo fino ($2\text{ px}$) em `#C4956A` com **4 alças quadradas sólidas** ($8 \times 8\text{ px}$) nos vértices e fundo `rgba(196, 149, 106, 0.14)`.
* **Regra de contenção:** Nunca selecionar frases inteiras nem aplicar duas caixas de seleção no mesmo texto.

### 5.3 Pílula de Identificação e Selo de Rigor Obrigatório
* Todo gráfico ou janela de dados carrega no canto superior esquerdo uma pílula cobre (fundo `rgba(196, 149, 106, 0.16)`, borda `#C4956A`, texto `#C4956A` em `JetBrains Mono`): ex. `NQ · 5M` ou `CLAUDE · LOG`.
* Todo gráfico ou simulação carrega no canto superior direito ou no HUD a etiqueta de natureza do dado:
  * `REAL`: captura ou reprodução fiel de pregão/execução histórica auditável.
  * `BACKTEST`: resultado estatístico com amostra e custos declarados.
  * `SIMULADO`: execução em conta demo/replay ou projeção controlada.
  * `ILUSTRATIVO`: diagrama didático criado apenas para explicar a mecânica.

### 5.4 Objeto-Âncora Persistente
* Para evitar vídeos com cortes desconexos, defina um **objeto-âncora** por roteiro (ex.: um mini-card da operação, um bloco de regra, ou o ícone do diário de trade) que permanece na tela entre as cenas, mudando suavemente de tamanho e posição enquanto acumula status ou validações até o final do vídeo.

### 5.5 Fechamento Diegético (CTA Visual nos Últimos 5s)
* O vídeo nunca termina com um pedido verbal abstrato. Nos segundos finais ($29\text{ s}$ a $35\text{ s}$):
  1. Surge na metade inferior uma barra minimalista escura simulando o campo de comentários do Instagram.
  2. Um cursor vetorial clica, digita a palavra-chave em letras maiúsculas (ex.: `DIARIO`, `FILA`, `TESTE`) e aciona o botão cobre `Publicar`.
  3. Imediatamente acima, abre-se o **Cartão de Prévia do Material** (em `#1A1D21`) mostrando exatamente os 3 tópicos objetivos do PDF, planilha, prompt ou indicador que a pessoa vai receber na DM.

---

## 6. DIREÇÃO DE MOTION DESIGN, EDIÇÃO E SOUND DESIGN

### 6.1 Legenda Progressiva ("Karaokê Técnico")
* O bloco da frase aparece inteiro de forma sutil em cinza `#8C8F94` (opacidade $45\%$).
* Conforme o locutor pronuncia cada palavra, ela acende instantaneamente para `#F2F2ED` ($100\%$).
* Quando chega na palavra-chave da frase, a **caixa de seleção cobre se desenha ao redor dela em $0.25\text{ s}$ a $0.30\text{ s}$** com leve elasticidade.

### 6.2 Curvas de Animação e Micro-Pacing
* **Proibido movimento linear:** Todos os deslocamentos de cartões, zooms e entradas gráficas devem usar curvas de desaceleração acentuada (*Cubic Bezier* equivalente a `0.16, 1, 0.3, 1` — saída rápida e pouso suave).
* **Ritmo de Retenção (Regra de $1.5\text{ s}$):** A cada $1.2\text{ s}$ a $1.8\text{ s}$ deve ocorrer uma micro-mudança visual na tela (acendimento de linha tracejada, destaque de vela, surgimento de pílula, risco descartando uma hipótese errada ou transição espacial), mantendo no máximo **3 unidades visuais** simultâneas para não gerar sobrecarga cognitiva.

### 6.3 Arquitetura de Áudio e Sound Design
* **Locução:** Voz limpa, próxima, firme, sem reverberação de sala, velocidade levemente cadenciada com micro-pausas de $0.2\text{ s}$ exatamente quando entra um dado importante no gráfico.
* **Trilha Musical:** Ausente ou *drone/ambient* escuro quase inaudível ($-28\text{ dB}$ a $-32\text{ dB}$), sem bateria marcada nem melodias distraídas.
* **Efeitos Sonoros (SFX Táteis e de UI):** O ritmo vem de sons secos e precisos cravados nos *keyframes*:
  * cliques mecânicos sutis de teclado/mouse ao abrir caixas de seleção;
  * som curto de traço/papel ao desenhar linhas tracejadas de nível;
  * *pops* graves e abafados na entrada de cartões;
  * som de contador digital ao rodar números ou percentuais.

---

## 7. ESTRUTURA EDITORIAL, PILARES E FUNIL DO PERFIL

### 7.1 Configuração de Perfil (Bio e Destaques)
* **Nome Exibido:** `[Seu Nome ou Marca] | Trading Sistemático & IA`
* **Estrutura de Bio (3 linhas):**
  * Linha 1 (O que faz): `Mecanismos de mercado, dados e IA aplicada à execução.`
  * Linha 2 (Autoridade/Método): `Regras testáveis. Sem adivinhação, sem promessa fácil.`
  * Linha 3 (Ação): `Ferramentas, estudos e recursos dos vídeos 👇`
* **Destaques Padronizados (Capas `#090B0D` com ícone fino em `#C4956A`):**
  1. `Comece Aqui` (Manifesto do laboratório + como usar o perfil)
  2. `Sistema / IA` (Demonstrações práticas de automação e prompts)
  3. `Testes` (Backtests, dados e validações com premissas abertas)
  4. `Recursos` (Guias, checklists e indicadores entregues)
  5. `Comunidade` (Acesso ao ambiente fechado / programa principal)

### 7.2 Os 5 Pilares Editoriais
1. **Microaulas de Microestrutura e Execução (30%):** Fila de ordens, *initial balance*, primeira vela, liquidez, absorção vs. exaustão. *(Atrai operadores qualificados).*
2. **IA Aplicada ao Processo (30%):** Auditoria de diário com IA, checklists pré-mercado automatizados, estruturação de regras objetivas. *(Gera alta retenção, salvamentos e percepção de vanguarda).*
3. **Dados, Backtests e Contraexemplos (20%):** Testar crenças populares (ex.: fechamento de *gaps*), mostrar o impacto das taxas e **expor o dia em que a regra falhou**. *(Constrói confiança máxima).*
4. **Ferramentas e Recursos Práticos (10%):** Planilhas, templates de registro, códigos em Python, indicadores limpos. *(Gera comentários de palavra-chave e leads).*
5. **Psicologia Operacional sob Ótica de Processo (10%):** Fadiga decisória, *overtrading*, custo matemático de contas de avaliação. *(Gera identificação e compartilhamento).*

### 7.3 Coerência Estrita Pauta $\rightarrow$ Entrega (Regra de Funil)
A recompensa oferecida por comentário/DM deve ser uma **extensão direta** do vídeo:
* Vídeo sobre ordem limite que não executou $\rightarrow$ Entrega ficha visual da fila de execução (`"FILA"`).
* Vídeo sobre auditar histórico com IA $\rightarrow$ Entrega o prompt estruturado + planilha modelo (`"DIARIO"`).
* Vídeo sobre armadilha de custos no backtest $\rightarrow$ Entrega checklist de validação de estratégia (`"CUSTO"`).

### 7.4 Molde Oficial de Roteiro ($\approx 35\text{ segundos}$)
* **$0\text{ s}$ – $3\text{ s}$ | Hook de Lacuna Específica:** Frase curta que abre um conflito concreto + caixa de seleção cobre na palavra central + objeto visual já visível.
* **$3\text{ s}$ – $8\text{ s}$ | Situação ou Crença Examinada:** Mostra o erro comum ou a interpretação superficial no painel escuro.
* **$8\text{ s}$ – $22\text{ s}$ | Demonstração Mecânica (2 a 3 passos):** Uma ideia visual por cena mostrando causa, mudança de estado e consequência nos dados.
* **$22\text{ s}$ – $29\text{ s}$ | Resposta + Condição de Validade + Limite:** Entrega a conclusão técnica deixando explícito onde a regra funciona e onde ela **não** se aplica.
* **$29\text{ s}$ – $35\text{ s}$ | Próximo Passo Diegético:** Simulação do comentário com a palavra-chave + cartão mostrando o conteúdo exato do recurso gratuito.

---

## 8. KIT DE PROMPTS OFICIAIS (COPIAR E COLAR)

### 8.1 Prompt Mestre de Identidade Visual (Contexto Fixo para IAs)
> Você atua como Diretor de Arte e Editor-Chefe da marca `[SUA MARCA]`, um perfil técnico sobre trading sistemático, microestrutura e IA aplicada. Toda criação deve seguir rigorosamente o sistema **"Laboratório Cobre"**:
> - **Paleta:** Fundo `#090B0D` com grade de pontos discreta ($6\%$ opacidade); cartões de interface `#1A1D21` com borda `#282C33`; texto principal `#F2F2ED`; texto secundário `#8C8F94`; velas de baixa `#383D47`; cor de acento única Cobre `#C4956A` (regra cromática 90/8/2 — zero verde ou vermelho varejo).
> - **Tipografia:** `Inter Tight Bold` nos títulos e legendas; `Inter Regular` em textos de apoio; `JetBrains Mono` em caixa alta para ativos, métricas e selos.
> - **Assinaturas:** Apenas UMA palavra-chave por bloco recebe destaque em `#C4956A` envolta por caixa de seleção cobre com 4 alças quadradas nos vértices. Todo gráfico ou painel exibe pílula cobre do ativo (ex.: `WIN · 5M` ou `ES · 1M`) e selo obrigatório de transparência (`REAL`, `SIMULADO`, `BACKTEST` ou `ILUSTRATIVO`).
> - **Voz Editorial:** Operador sistemático. Frases curtas, diretas, sem gírias, sem hype e sem promessa financeira. Sempre explicitar condições de validade e limitações.

### 8.2 Prompt Gerador de Capas de Reels ($9:16$)
> Vertical 9:16 Instagram Reel cover, minimalist "financial engineering laboratory" UI style. Near-black background (`#090B0D`) with a subtle faint dot grid pattern. Top header bar: tiny uppercase tracked wordmark `"[SUA MARCA]"` on the left in muted gray (`#8C8F94`) and a small monospace badge `"[SIMULADO]"` on the right. Upper-middle section: bold geometric sans-serif headline (`Inter Tight Bold` style) centered: `"[LINHA 1 EM OFF-WHITE]"` in `#F2F2ED`, followed by `"[LINHA 2]"` where ONLY the single keyword `"[PALAVRA-CHAVE]"` is colored warm copper (`#C4956A`) and framed inside a thin copper bounding-box rectangle with four tiny solid square corner handles. Lower-middle section: one sleek dark app-window card (`#1A1D21`, thin `#282C33` border, 16px rounded corners) displaying a clean institutional candlestick chart (off-white `#F2F2ED` bullish candles, dark slate `#383D47` bearish candles, zero green or red), a dashed copper horizontal trigger line (`#C4956A`), and a small copper pill tag `"[ATIVO · TEMPO]"`. Empty dark margin at the bottom 20% for UI safe zone. No human faces, ultra-crisp vector UI aesthetic.

### 8.3 Prompt Gerador de Roteiro + Decupagem de Edição ($\approx 35\text{ s}$)
> Usando a identidade **"Laboratório Cobre"** da marca `[SUA MARCA]`, crie um roteiro completo e decupagem técnica de edição para um Reel de aproximadamente $35\text{ segundos}$ ($1080 \times 1920\text{ px}$).
> - **Tema:** `[INSERIR TEMA]`
> - **Natureza dos dados:** `[REAL / SIMULADO / BACKTEST / ILUSTRATIVO]`
> - **Recurso final e palavra-chave:** `[NOME DO RECURSO]` | Palavra: `"[PALAVRA]"`
>
> Divida nos 5 blocos temporais ($0\text{–}3\text{ s}$, $3\text{–}8\text{ s}$, $8\text{–}22\text{ s}$, $22\text{–}29\text{ s}$, $29\text{–}35\text{ s}$) e entregue em tabela para cada cena:
> 1. **Tempo exato**
> 2. **Locução** (frases curtas e concretas, sem promessa fácil)
> 3. **Legenda no topo** (máx. 7 palavras por tela, indicando entre colchetes `[assim]` a ÚNICA palavra que recebe a caixa de seleção cobre com 4 alças)
> 4. **Palco Visual & Objeto-Âncora** (o que aparece dentro do card `#1A1D21`, rótulo `JetBrains Mono` e selo de transparência)
> 5. **Motion & SFX** (qual elemento se move em curva suave e qual efeito sonoro sutil acompanha o keyframe).
> Regra estrita: nunca invente estatísticas; se usar números ilustrativos para explicar a lógica, rotule explicitamente como exemplo didático.