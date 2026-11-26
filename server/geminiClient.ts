import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Schema } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY ausente no ambiente do servidor. Verifique o painel Settings > Secrets no AI Studio.'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export function formatGeminiApiError(err: unknown): { code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403') || raw.includes('API_KEY_INVALID')) {
    return {
      code: 'AUTH_KEY_ERROR',
      message:
        'Falha de autenticação na Gemini API (403 / chave inválida). Verifique ou selecione sua chave em Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      code: 'QUOTA_EXCEEDED',
      message:
        'Limite de requisições atingido (429 RESOURCE_EXHAUSTED). Aguarde alguns segundos ou associe uma chave com faturamento em Settings > Secrets.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      code: 'MODEL_NOT_FOUND',
      message: 'Modelo solicitado não encontrado (404). Verifique o identificador do modelo configurado no servidor.',
    };
  }
  return {
    code: 'UPSTREAM_GEMINI_ERROR',
    message: raw,
  };
}

export async function withExponentialBackoff<T>(
  operation: () => Promise<T>,
  maxAttempts = 3,
  baseDelayMs = 450
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const formatted = formatGeminiApiError(err);
      if (formatted.code === 'AUTH_KEY_ERROR' || attempt === maxAttempts) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 150);
      const waitMs = baseDelayMs * Math.pow(2, attempt - 1) + jitter;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
  throw lastError;
}

export async function generateStructuredJson<T>(params: {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
}): Promise<T> {
  const ai = getGeminiClient();
  const response = await withExponentialBackoff(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: params.prompt,
      config: {
        systemInstruction: params.systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: params.responseSchema,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    })
  );

  const jsonText = (response.text ?? '').trim();
  if (!jsonText) {
    throw new Error('A resposta estruturada do modelo retornou vazia.');
  }
  return JSON.parse(jsonText) as T;
}

export async function synthesizeSpeechWavBase64(params: {
  text: string;
  voiceName: 'Kore' | 'Charon' | 'Fenrir' | 'Zephyr';
  styleDirective?: string;
}): Promise<string> {
  const ai = getGeminiClient();
  const response = await withExponentialBackoff(() =>
    ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: params.text,
              speechMetadata: {
                style:
                  params.styleDirective ??
                  'Operador financeiro técnico e analítico em português brasileiro, frases curtas, tom calmo e objetivo',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: params.voiceName,
            },
          },
        },
      },
    })
  );

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('O modelo TTS não retornou bytes de áudio WAV.');
  }
  return base64Audio;
}

export { Type };
