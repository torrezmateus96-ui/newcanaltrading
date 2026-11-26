from dataclasses import dataclass
from typing import Dict, Tuple


@dataclass(frozen=True)
class CobreTokens:
    """Design Tokens fixos da identidade oficial Laboratório Cobre (Regra 90/8/2)."""

    bg_primary: str = "#090B0D"
    card_surface: str = "#1A1D21"
    card_elevated: str = "#14171A"
    border_subtle: str = "#282C33"
    text_primary: str = "#F2F2ED"
    text_secondary: str = "#8C8F94"
    candle_neutral: str = "#383D47"
    accent_copper: str = "#C4956A"

    @staticmethod
    def rgb(hex_code: str) -> Tuple[int, int, int]:
        clean = hex_code.lstrip("#")
        return (int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16))


TOKENS = CobreTokens()

EDITORIAL_PILLARS: Dict[str, str] = {
    "microestrutura_execucao": "01. Microestrutura e Execução (30%)",
    "ia_aplicada_processo": "02. IA Aplicada ao Processo (30%)",
    "dados_backtests_contraexemplos": "03. Dados, Backtests e Contraexemplos (20%)",
    "ferramentas_recursos": "04. Ferramentas e Códigos Práticos (10%)",
    "psicologia_processo": "05. Psicologia Operacional sob Ótica de Processo (10%)",
}
