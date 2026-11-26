import 'dotenv/config';
import { execFileSync } from 'child_process';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { formatGeminiApiError, synthesizeSpeechWavBase64 } from './server/geminiClient.ts';
import { runLangGraphProduction } from './server/langgraphEngine.ts';
import type { ProductionRequestInput, StreamPacket } from './src/types/production.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function collectPythonEngineFiles(rootDir: string, currentDir = rootDir): Array<{
  relativePath: string;
  lineCount: number;
  sizeBytes: number;
  content: string;
}> {
  if (!fs.existsSync(currentDir)) return [];
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results: Array<{
    relativePath: string;
    lineCount: number;
    sizeBytes: number;
    content: string;
  }> = [];

  for (const entry of entries) {
    if (entry.name === '__pycache__' || entry.name.endsWith('.pyc') || entry.name.startsWith('.')) {
      continue;
    }
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectPythonEngineFiles(rootDir, fullPath));
    } else {
      const content = fs.readFileSync(fullPath, 'utf-8');
      const relativePath = path.relative(rootDir, fullPath).replaceAll(path.sep, '/');
      results.push({
        relativePath,
        lineCount: content.split('\n').length,
        sizeBytes: Buffer.byteLength(content, 'utf-8'),
        content,
      });
    }
  }
  return results.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

async function bootstrapServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      engine: 'langgraph-python-blueprint-simulator',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get('/api/python-engine/files', (_req, res) => {
    const pyRoot = path.resolve(__dirname, 'python_engine');
    const files = collectPythonEngineFiles(pyRoot);
    res.json({ files });
  });

  app.get('/api/python-engine/download-zip', (_req, res) => {
    try {
      const pyRoot = path.resolve(__dirname, 'python_engine');
      const pyScript = [
        'import io, os, sys, zipfile, base64',
        'root = sys.argv[1]',
        'buf = io.BytesIO()',
        'with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:',
        '    for dirpath, dirnames, filenames in os.walk(root):',
        '        dirnames[:] = [d for d in dirnames if d != "__pycache__" and not d.startswith(".")]',
        '        for fn in sorted(filenames):',
        '            if fn.endswith(".pyc"): continue',
        '            full = os.path.join(dirpath, fn)',
        '            arc = os.path.join("cobre_langgraph_python", os.path.relpath(full, root))',
        '            zf.write(full, arc)',
        'sys.stdout.write(base64.b64encode(buf.getvalue()).decode("ascii"))',
      ].join('\n');

      const b64 = execFileSync('python3', ['-c', pyScript, pyRoot], {
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024,
      });
      const zipBuffer = Buffer.from(b64, 'base64');
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="cobre-langgraph-python.zip"'
      );
      res.send(zipBuffer);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Falha ao compactar projeto Python.',
      });
    }
  });

  app.post('/api/langgraph/stream', async (req, res) => {
    const body = req.body as Partial<ProductionRequestInput> | undefined;
    if (!body?.theme || typeof body.theme !== 'string' || !body.theme.trim()) {
      res.status(400).json({ error: 'Informe um tema válido para iniciar o squad LangGraph.' });
      return;
    }

    const input: ProductionRequestInput = {
      theme: body.theme.trim().slice(0, 400),
      brandName: (body.brandName || 'COBRE.LAB').trim().slice(0, 32),
      assetLabel: (body.assetLabel || 'ES · 1M').trim().slice(0, 24),
      pillarId: body.pillarId || 'microestrutura_execucao',
      credibilityStamp: body.credibilityStamp || 'SIMULADO',
      handleStyle: body.handleStyle || 'four_squares_cobre',
      voiceName: body.voiceName || 'Charon',
      ctaKeyword: (body.ctaKeyword || 'FILA').trim().toUpperCase().slice(0, 20),
      ctaResource: (
        body.ctaResource || 'Ficha Técnica de Fila FIFO & Execução Limite'
      )
        .trim()
        .slice(0, 120),
      simulateFaultOnNode: body.simulateFaultOnNode || 'none',
    };

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendPacket = (packet: StreamPacket) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(packet)}\n\n`);
      }
    };

    try {
      await runLangGraphProduction(input, sendPacket);
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      sendPacket({
        type: 'fatal_error',
        code: formatted.code,
        message: formatted.message,
      });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  app.post('/api/tts/synthesize', async (req, res) => {
    try {
      const { text, voiceName, styleDirective } = req.body as {
        text?: string;
        voiceName?: 'Kore' | 'Charon' | 'Fenrir' | 'Zephyr';
        styleDirective?: string;
      };

      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Texto ausente para síntese de voz.' });
        return;
      }

      const selectedVoice =
        voiceName === 'Kore' ||
        voiceName === 'Charon' ||
        voiceName === 'Fenrir' ||
        voiceName === 'Zephyr'
          ? voiceName
          : 'Charon';

      const wavBase64 = await synthesizeSpeechWavBase64({
        text: text.trim().slice(0, 2400),
        voiceName: selectedVoice,
        styleDirective,
      });

      res.json({
        mimeType: 'audio/wav',
        audioBase64: wavBase64,
        voiceName: selectedVoice,
      });
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(502).json({
        error: formatted.message,
        code: formatted.code,
      });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Laboratório Cobre LangGraph Server online on http://0.0.0.0:${PORT}`);
  });
}

bootstrapServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
