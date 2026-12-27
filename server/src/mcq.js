import express from 'express';
import { createSlidingRateLimiter } from './auth.js';

export function createMcqRouter() {
  const router = express.Router();

  const mcqLimiter = createSlidingRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 20,
    message: 'MCQ solver rate limit reached. Please wait a few seconds.',
  });

  // POST /api/mcq/ocr — Server-side proxy to OCR.space (keeps OCR_SPACE_API_KEY secret)
  router.post('/ocr', mcqLimiter, async (req, res, next) => {
    try {
      const apiKey = process.env.OCR_SPACE_API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: 'OCR_SPACE_API_KEY is not configured on server.' });
      }
      const { base64Image } = req.body || {};
      if (typeof base64Image !== 'string' || !base64Image.startsWith('data:image/')) {
        return res.status(400).json({ error: 'base64Image (data:image/... URL) is required.' });
      }

      const formData = new FormData();
      formData.append('base64Image', base64Image);
      formData.append('language', 'eng');
      formData.append('isOverlayRequired', 'true');
      formData.append('OCREngine', '2');
      formData.append('scale', 'true');
      formData.append('isTable', 'false');

      const upstream = await fetch('https://api.ocr.space/parse/image', {
        method: 'POST',
        headers: { apikey: apiKey },
        body: formData,
      });

      if (!upstream.ok) {
        return res.status(502).json({ error: `OCR.space returned HTTP ${upstream.status}` });
      }

      const result = await upstream.json();
      if (result.OCRExitCode !== 1 || !result.ParsedResults?.length) {
        return res.json({ text: '', lines: [] });
      }

      const parsed = result.ParsedResults[0];
      const text = parsed.ParsedText || '';
      const lines = (parsed.TextOverlay?.Lines || []).map((line) => ({
        LineText: line.LineText,
        Words: (line.Words || []).map((w) => ({
          WordText: w.WordText,
          Left: w.Left,
          Top: w.Top,
          Height: w.Height,
          Width: w.Width,
        })),
        MinTop: line.MinTop,
        MaxHeight: line.MaxHeight,
      }));

      res.json({ text, lines });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/mcq/solve — Primary: Groq LPU (OpenAI-compatible), Fallback: Kie.ai
  router.post('/solve', mcqLimiter, async (req, res, next) => {
    try {
      const rawQuestion = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      if (!rawQuestion && !rawPrompt) {
        return res.status(400).json({ error: 'question or prompt is required.' });
      }

      const prompt =
        rawPrompt ||
        `Analyze this MCQ question and provide the correct answer.\nQuestion: ${rawQuestion}\n\nReturn ONLY the option letter and text of the correct answer (e.g. "B) Photosynthesis"). Do NOT provide any explanation.`;

      const groqKey = process.env.GROQ_API_KEY;
      const groqBase = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
      const groqModel = process.env.GROQ_MCQ_MODEL || 'llama-3.3-70b-versatile';

      const kieKey = process.env.KIE_API_KEY;
      const kieBase = (process.env.KIE_BASE_URL || 'https://api.kie.ai').replace(/\/+$/, '');
      const kieModel = process.env.KIE_MCQ_MODEL || 'deepseek-v4-1-flash';

      const start = Date.now();
      let lastErr = null;

      // 1. Primary: Groq LPU
      if (groqKey) {
        try {
          const resp = await fetch(`${groqBase}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${groqKey}`,
            },
            body: JSON.stringify({
              model: groqModel,
              temperature: 0,
              max_tokens: 120,
              messages: [
                {
                  role: 'system',
                  content:
                    'You are a precise multiple-choice question solver. Output ONLY the correct option letter and exact option text (e.g. "B) Photosynthesis") with zero explanation.',
                },
                { role: 'user', content: prompt },
              ],
            }),
          });

          if (resp.ok) {
            const data = await resp.json();
            const answer = (data?.choices?.[0]?.message?.content || '').trim();
            if (answer) {
              return res.json({
                answer,
                provider: 'Groq',
                model: groqModel,
                latencyMs: Date.now() - start,
              });
            }
          } else {
            const errTxt = await resp.text().catch(() => '');
            lastErr = `Groq HTTP ${resp.status}: ${errTxt.slice(0, 200)}`;
          }
        } catch (err) {
          lastErr = `Groq error: ${err.message}`;
        }
      }

      // 2. Fallback: Kie.ai
      if (kieKey) {
        try {
          const resp = await fetch(`${kieBase}/openai/v1/responses`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${kieKey}`,
            },
            body: JSON.stringify({
              model: kieModel,
              input: prompt,
            }),
          });

          if (resp.ok) {
            const data = await resp.json();
            const answer = (
              data?.output_text ||
              data?.output?.[0]?.content?.[0]?.text ||
              data?.choices?.[0]?.message?.content ||
              ''
            ).trim();
            if (answer) {
              return res.json({
                answer,
                provider: 'Kie.ai',
                model: kieModel,
                latencyMs: Date.now() - start,
              });
            }
          } else {
            const errTxt = await resp.text().catch(() => '');
            lastErr = `Kie.ai HTTP ${resp.status}: ${errTxt.slice(0, 200)}`;
          }
        } catch (err) {
          lastErr = `Kie.ai error: ${err.message}`;
        }
      }

      return res.status(502).json({
        error: lastErr || 'No LLM provider API keys configured on server.',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
