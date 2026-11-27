import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  streamTriageAgent,
  TriageChatHistoryItem,
  TriageClinicContext,
} from './src/server/triageAgent.ts';

const PORT = Number(process.env.PORT) || 3001;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/triage/chat', async (req, res) => {
    const body = req.body as {
      messages?: TriageChatHistoryItem[];
      clinicContext?: TriageClinicContext;
    };

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required.' });
    }

    const clinicContext: TriageClinicContext = {
      doctors: Array.isArray(body?.clinicContext?.doctors) ? body.clinicContext.doctors : [],
      departments: Array.isArray(body?.clinicContext?.departments)
        ? body.clinicContext.departments
        : [],
    };

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (payload: unknown) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const formatTriageError = (err: unknown): string => {
      const raw = err instanceof Error ? err.message : String(err ?? '');
      if (raw.includes('GEMINI_API_KEY is not configured')) {
        return raw;
      }
      if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || raw.includes('quota')) {
        return 'The live AI triage agent has reached its current Gemini API rate limit or quota. Please retry shortly, check your API key tier in Settings > Secrets, or call a specialty reception desk directly.';
      }
      if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
        return 'The Gemini API key could not be authorized for live triage. Please verify your API key in Settings > Secrets.';
      }
      if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('overloaded')) {
        return 'The live AI triage service is temporarily busy. Please retry in a few seconds.';
      }
      return raw || 'Unable to reach clinical triage agent.';
    };

    try {
      await streamTriageAgent(body.messages, clinicContext, writeEvent);
    } catch (err) {
      console.error('[ReserveSync Triage Agent Error]', err);
      writeEvent({
        type: 'error',
        error: formatTriageError(err),
      });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReserveSync server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ReserveSync server:', err);
  process.exit(1);
});
