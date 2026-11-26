import os
import random
import time
from pathlib import Path
from typing import Type, TypeVar
from google import genai
from google.genai import types
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)

_client_instance: genai.Client | None = None


def get_gemini_client() -> genai.Client:
    global _client_instance
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError(
            "Variável de ambiente GEMINI_API_KEY não encontrada. "
            "Exporte sua chave antes de iniciar o motor Python."
        )
    if _client_instance is None:
        _client_instance = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(headers={"User-Agent": "aistudio-build"}),
        )
    return _client_instance


def generate_structured(
    prompt: str,
    system_instruction: str,
    schema_cls: Type[T],
    max_attempts: int = 3,
) -> T:
    """Chama gemini-4-hydrogen retornando instância validada do modelo Pydantic."""
    client = get_gemini_client()
    last_err: Exception | None = None

    for attempt in range(1, max_attempts + 1):
        try:
            response = client.models.generate_content(
                model="gemini-4-hydrogen",
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    response_schema=schema_cls,
                    thinking_config=types.ThinkingConfig(thinking_level="LOW"),
                ),
            )
            if not response.text:
                raise ValueError("Resposta vazia retornada pelo modelo.")
            return schema_cls.model_validate_json(response.text)
        except Exception as exc:
            last_err = exc
            if attempt == max_attempts:
                break
            sleep_sec = (0.5 * (2 ** (attempt - 1))) + random.uniform(0.05, 0.25)
            time.sleep(sleep_sec)

    raise RuntimeError(f"Falha na chamada estruturada Gemini após {max_attempts} tentativas: {last_err}")


def synthesize_tts_wav(
    text: str,
    voice_name: str,
    style_directive: str,
    output_path: Path,
    max_attempts: int = 3,
) -> Path:
    """Sintetiza áudio WAV mono 24kHz usando gemini-3.8-flash-lite-tts."""
    client = get_gemini_client()
    last_err: Exception | None = None

    styled_prompt = f"[Estilo vocal: {style_directive}]\n{text}"

    for attempt in range(1, max_attempts + 1):
        try:
            response = client.models.generate_content(
                model="gemini-3.8-flash-lite-tts",
                contents=styled_prompt,
                config=types.GenerateContentConfig(
                    response_modalities=["AUDIO"],
                    speech_config=types.SpeechConfig(
                        voice_config=types.VoiceConfig(
                            prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                voice_name=voice_name
                            )
                        )
                    ),
                ),
            )
            inline = response.candidates[0].content.parts[0].inline_data
            if not inline or not inline.data:
                raise ValueError("Nenhum byte WAV retornado pelo gemini-3.8-flash-lite-tts.")

            output_path.parent.mkdir(parents=True, exist_ok=True)
            output_path.write_bytes(inline.data)
            return output_path
        except Exception as exc:
            last_err = exc
            if attempt == max_attempts:
                break
            time.sleep(0.6 * attempt)

    raise RuntimeError(f"Falha na síntese TTS ({voice_name}): {last_err}")
