# Laboratório Cobre — Motor 100% Python (LangGraph + Z-Space 5 Camadas)

Motor oficial em **Python 3.11+** usando `langgraph`, `pydantic`, `google-genai`, `pillow` (`ImageFilter.GaussianBlur`), `numpy` e `ffmpeg` para planejar, validar e renderizar reels verticais (`1080x1920` a `60fps`) sob o sistema fixo **Laboratório Cobre** (regra cromática 90/8/2, zero verde/vermelho varejo).

## Arquitetura do Projeto (12 Nós LangGraph + 5 Camadas Z-Space)

```text
python_engine/
├── main.py                        # CLI principal com streaming nó a nó do StateGraph
├── requirements.txt               # Dependências Python (langgraph, pydantic, google-genai, pillow, numpy)
├── pyproject.toml                 # Configuração compatível com uv / pip
└── cobre_squad/
    ├── __init__.py
    ├── identities.py              # Tokens oficiais 90/8/2, 5 Pilares Editoriais e Prompts Mestres
    ├── state.py                   # Contratos Pydantic v2 (Karaokê 4-Estados, Z0–Z4, Foley) + SquadGraphState
    ├── gemini_service.py          # Cliente oficial google-genai (JSON estruturado + Dry TTS WAV 24kHz)
    ├── meta_agents.py             # Camada 1: Orquestrador -> Plano Mestre (Âncora Z3) -> 6 Subplanos -> Fábrica
    ├── error_handler.py           # Quality Gate condicional (<= 7 palavras + léxico) + Error Handler c/ retry
    ├── audiovisual_squad.py       # Camada 2: Copywriter 4-Estados, Diretor OHLC, Compositor Z-Space, Foley NumPy, Dry TTS, Editor Pillow/FFmpeg
    └── graph.py                   # Compilação do StateGraph de 12 nós com arestas condicionais
```

## Arquitetura Visual Z-Space Renderizada pelo `editor_agent`

- **Z0 (`#090B0D`)**: Background fixo com micro-grade `28px` (~5% opacidade) + régua institucional lateral (`X=32px`).
- **Z1 (`#1A1D21`)**: Cartões de gráfico institucional (`#F2F2ED` alta / `#383D47` baixa), odômetro vertical, matriz de validade e rig diegético DM — recebe `PIL.ImageFilter.GaussianBlur` real nas entradas em Whip Pan DOF.
- **Z2**: Partículas de ponte (`Carry-Over`) que atravessam o corte entre cenas.
- **Z3**: Objeto-Âncora 100% nítido (zero blur mesmo quando `Z1` desfoca ao fundo) em curva `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Z4**: HUD superior (`[MARCA]` + `[SELO]`), Legenda Karaokê de 4 Estados com Seletor Cobre `#C4956A` travado, e Marca d'Água diagonal anti-cópia em movimento contínuo.

## Como Rodar Localmente

1. Crie o ambiente virtual e instale os pacotes:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

2. Defina sua chave `GEMINI_API_KEY`:

```bash
export GEMINI_API_KEY="sua_chave_aqui"
```

3. Execute uma produção completa via linha de comando:

```bash
python main.py \
  --tema "O preço tocou sua ordem limite no ES. Por que não executou?" \
  --pilar microestrutura_execucao \
  --alcas four_squares_cobre \
  --marca "COBRE.LAB" \
  --ativo "ES · 1M" \
  --selo SIMULADO \
  --voz Charon \
  --cta-palavra "FILA" \
  --cta-recurso "Ficha Técnica de Fila FIFO & Execução Limite"
```

Para testar o circuito condicional de resiliência (`quality_gate -> error_handler -> copywriter_agent`):

```bash
python main.py \
  --tema "Dois gráficos idênticos na abertura. Duas condições de liquidez opostas." \
  --pilar dados_backtests_contraexemplos \
  --selo BACKTEST \
  --simular-falha copywriter_agent
```
