import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_CACHE_ENTRIES = 120;

const ttsCache = new Map<string, Buffer>();
const inFlightTts = new Map<string, Promise<Buffer>>();

function setCachedAudio(key: string, buf: Buffer) {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, buf);
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

async function synthesizeCoachSpeech(cleanText: string): Promise<Buffer> {
  const ai = getAiClient();
  if (!ai) {
    const err = new Error('MISSING_API_KEY');
    throw err;
  }

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style:
                    '40-year-old Indonesian adult male physical education teacher and soccer coach. Mature, warm, steady deep baritone voice with calm authority and clear Bahasa Indonesia articulation.'
                }
              }
            ]
          }
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' }
            }
          }
        }
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find((p) => p.inlineData?.data);
      const base64Audio = audioPart?.inlineData?.data;

      if (!base64Audio) {
        throw new Error('EMPTY_AUDIO_RESPONSE');
      }

      return Buffer.from(base64Audio, 'base64');
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /429|500|503|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(msg);
      if (attempt === 0 && isTransient) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
      break;
    }
  }

  throw lastError ?? new Error('TTS_FAILED');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/tts', async (req, res) => {
    const rawText = req.body?.text;
    if (typeof rawText !== 'string') {
      res.status(400).json({ error: 'Teks penjelasan wajib berupa string.' });
      return;
    }

    const cleanText = rawText.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
    if (cleanText.length < 2 || cleanText.length > 900) {
      res.status(400).json({ error: 'Panjang teks penjelasan harus antara 2 hingga 900 karakter.' });
      return;
    }

    const cached = ttsCache.get(cleanText);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached);
      return;
    }

    try {
      let pending = inFlightTts.get(cleanText);
      if (!pending) {
        pending = synthesizeCoachSpeech(cleanText).finally(() => {
          inFlightTts.delete(cleanText);
        });
        inFlightTts.set(cleanText, pending);
      }

      const wavBuffer = await pending;
      setCachedAudio(cleanText, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'MISSING_API_KEY') {
        res.status(503).json({
          error:
            'Kunci API suara belum tersedia. Silakan atur GEMINI_API_KEY di panel Settings > Secrets.'
        });
        return;
      }
      if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(msg)) {
        res.status(403).json({
          error:
            'Akses layanan suara ditolak. Periksa kembali GEMINI_API_KEY di panel Settings > Secrets.'
        });
        return;
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
        res.status(429).json({
          error:
            'Batas permintaan suara sedang penuh. Tunggu beberapa saat lalu coba putar kembali.'
        });
        return;
      }
      console.error('[TTS Error]', msg);
      res.status(502).json({
        error: 'Gagal menghasilkan audio penjelasan pelatih. Silakan coba lagi.'
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build belum tersedia. Jalankan npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
