import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOADS_DIR } from './datastore.js';
import { createSlidingRateLimiter } from './auth.js';

const GROQ_MODELS = [
  {
    id: 'openai/gpt-oss-120b',
    title: 'GPT-OSS 120B (Groq LPU)',
    tier: 'free',
    supportsVision: false,
    approxCredits: 0,
    badge: 'FREE · Best Reasoning',
    description: 'Flagship 120B open-source reasoning model on Groq LPU (~0.35s, 0 credits).',
  },
  {
    id: 'qwen/qwen3.8-27b',
    title: 'Qwen 3.8 27B (Groq LPU)',
    tier: 'free',
    supportsVision: false,
    approxCredits: 0,
    badge: 'FREE · Fast',
    description: 'Fast 27B instruction & comprehension model on Groq LPU (~0.25s, 0 credits).',
  },
  {
    id: 'openai/gpt-oss-20b',
    title: 'GPT-OSS 20B (Groq LPU)',
    tier: 'free',
    supportsVision: false,
    approxCredits: 0,
    badge: 'FREE · Instant',
    description: 'Ultra-low-latency 20B model for rapid quiz scanning (0 credits).',
  },
];

const KIE_CURATED_MODELS = [
  {
    id: 'gpt-5.6-luna',
    title: 'GPT-5.6 Luna (Vision + Text)',
    tier: 'mid',
    supportsVision: true,
    approxCredits: 0.16,
    badge: 'MID · ~0.16 cr · Vision',
    description: 'Reads camera screenshots directly (diagrams, math, tables, low light) for fractions of a credit.',
  },
  {
    id: 'deepseek-v4-1-flash',
    title: 'DeepSeek V4.1 Flash (Text)',
    tier: 'mid',
    supportsVision: false,
    approxCredits: 0.14,
    badge: 'MID · ~0.14 cr · Text',
    description: 'Ultra-cheap STEM & logic solver paired with OCR + Groq pre-filtering.',
  },
  {
    id: 'gpt-6.1-terra',
    title: 'GPT-6.1 Terra (Vision + Reasoning)',
    tier: 'mid',
    supportsVision: true,
    approxCredits: 0.42,
    badge: 'MID · ~0.42 cr · Vision',
    description: 'Balanced multimodal vision + multi-step reasoning for tricky conceptual questions.',
  },
  {
    id: 'gemini-3.1-pro',
    title: 'Gemini 3.1 Pro',
    tier: 'mid',
    supportsVision: false,
    approxCredits: 0.9,
    badge: 'MID · ~0.90 cr · Long Context',
    description: 'Strong long-passage reading comprehension and academic QA.',
  },
  {
    id: 'gpt-6.2-sol',
    title: 'GPT-6.2 Sol (Flagship Vision)',
    tier: 'high',
    supportsVision: true,
    approxCredits: 0.84,
    badge: 'HIGH · ~0.84 cr · Vision',
    description: 'High-accuracy multimodal vision for dense screenshots, equations, and code.',
  },
  {
    id: 'claude-sonnet-5-6',
    title: 'Claude Sonnet 5.6 (Vision)',
    tier: 'high',
    supportsVision: true,
    approxCredits: 1.12,
    badge: 'HIGH · ~1.12 cr · Vision',
    description: 'Top-tier nuance for literature, reading comprehension, law, and subtle distractors.',
  },
  {
    id: 'gemini-4-carbon',
    title: 'Gemini 4 Carbon',
    tier: 'high',
    supportsVision: false,
    approxCredits: 1.12,
    badge: 'HIGH · ~1.12 cr · Deep STEM',
    description: 'Heavyweight analytical reasoning for physics, chemistry, and engineering.',
  },
  {
    id: 'claude-opus-5-6',
    title: 'Claude Opus 5.6 (Max Accuracy)',
    tier: 'high',
    supportsVision: true,
    approxCredits: 2.24,
    badge: 'HIGH · ~2.24 cr · Flagship',
    description: 'Maximum exam-grade reasoning & vision accuracy when every point matters.',
  },
];

const ALLOWED_KIE_IDS = new Set(KIE_CURATED_MODELS.map((m) => m.id));

let cachedKieBalance = { credits: null, fetchedAt: 0 };

async function fetchKieCredits(force = false) {
  const kieKey = (process.env.KIE_API_KEY || '').trim();
  const kieBase = (process.env.KIE_BASE_URL || 'https://api.kie.ai').replace(/\/+$/, '');
  if (!kieKey) return { configured: false, credits: null };

  const now = Date.now();
  if (!force && cachedKieBalance.credits !== null && now - cachedKieBalance.fetchedAt < 8000) {
    return { configured: true, credits: cachedKieBalance.credits };
  }

  const res = await fetch(`${kieBase}/api/v1/chat/credit`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${kieKey}` },
    signal: AbortSignal.timeout(12000),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok || (payload?.code !== undefined && payload.code !== 200)) {
    throw new Error(payload?.msg || payload?.error || `Kie.ai credit check failed (${res.status})`);
  }
  const credits =
    typeof payload?.data === 'number'
      ? payload.data
      : typeof payload?.data?.credits === 'number'
        ? payload.data.credits
        : typeof payload?.data?.balance === 'number'
          ? payload.data.balance
          : null;

  if (typeof credits === 'number') {
    cachedKieBalance = { credits: Math.round(credits * 100) / 100, fetchedAt: Date.now() };
  }
  return { configured: true, credits: cachedKieBalance.credits };
}

function extractFirstJsonObject(raw) {
  if (!raw || typeof raw !== 'string') throw new Error('Empty model response');
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const s = cleaned.indexOf('{');
    const e = cleaned.lastIndexOf('}');
    if (s !== -1 && e > s) {
      return JSON.parse(cleaned.slice(s, e + 1));
    }
    throw new Error(`Model returned non-JSON: ${cleaned.slice(0, 120)}`);
  }
}

const SOLVER_SYSTEM_PROMPT = `You are a real-time academic & exam question solver (supporting BOTH Multiple-Choice MCQs AND Non-MCQ open/short-answer/math/fill-in-the-blank/coding/comprehension questions).

Analyze the provided camera text (and/or screenshot image) along with any Saved Comprehension Context and Recent Q&A History.

Respond ONLY with a valid JSON object matching this EXACT schema:
{
  "kind": "mcq" | "non_mcq" | "passage_only" | "not_a_question",
  "detectedQuestion": "Cleanly reconstructed question text (fix obvious OCR typos; include options A/B/C/D on separate lines if MCQ). Empty string if not_a_question.",
  "questionVerbatimLines": ["Array of the exact verbatim text lines from the camera that make up the active question stem (not the options), so our AR overlay can frame the whole question block"],
  "optionLetter": "If kind is 'mcq', the single winning letter/number like 'A', 'B', 'C', 'D', '1', '2'. Otherwise ''.",
  "optionMatch": "If kind is 'mcq', the COMPLETE verbatim text of the winning option across ALL its wrapped lines as written on screen (include every word of that option so our AR overlay covers the ENTIRE option text). Otherwise ''.",
  "shortAnswer": "The direct, crystal-clear answer to display immediately (e.g. 'B) Romanticism' for MCQ, or '14.5 m/s' / 'Mitochondria' / 'O(n log n)' / concise direct answer for non_mcq). Empty if passage_only or not_a_question.",
  "explanation": "1-2 concise sentences explaining WHY or showing the key formula/step so the user trusts the answer.",
  "extractedContext": "IMPORTANT: If the current view contains a reading comprehension passage, shared case-study paragraph, reference table, or multi-question problem stem that subsequent questions might refer to, extract that passage/data cleanly here. Otherwise ''.",
  "contextTitle": "If extractedContext is non-empty, a short 3-6 word title for the passage (e.g. 'Romanticism Literature Excerpt'). Otherwise ''."
}

CRITICAL RULES:
1. If the screen ONLY shows a title/header/menu/blank/garbled fragment with NO actual question and NO comprehension passage (e.g. just 'English Literature - Part 1'), set "kind": "not_a_question".
2. If the screen shows a reading passage/background text WITHOUT a specific question yet, set "kind": "passage_only" and populate "extractedContext" + "contextTitle".
3. If a Saved Comprehension Context is provided in the prompt, USE IT to answer questions that refer to 'the passage', 'the author', 'the table above', or previous facts.
4. Double-check math, logic, negation words ('NOT', 'EXCEPT', 'FALSE'), and subtle distractors before choosing.`;

function buildUserPrompt({ ocrText, contextPassage, recentHistory, isVision }) {
  const parts = [];
  if (contextPassage && contextPassage.trim()) {
    parts.push(`=== SAVED COMPREHENSION / REFERENCE CONTEXT ===\n${contextPassage.trim()}\n`);
  }
  if (Array.isArray(recentHistory) && recentHistory.length > 0) {
    const histTxt = recentHistory
      .slice(-3)
      .map((h, i) => `Q${i + 1}: ${String(h.question || '').slice(0, 220)}\nA${i + 1}: ${String(h.answer || '').slice(0, 140)}`)
      .join('\n---\n');
    parts.push(`=== RECENT SOLVED QUESTIONS (FOR FOLLOW-UP CONTEXT) ===\n${histTxt}\n`);
  }
  if (isVision) {
    parts.push(
      `Read the attached camera screenshot directly${ocrText ? ` (supplementary OCR hint: """${ocrText}""")` : ''} and solve any question shown.`
    );
  } else {
    parts.push(`=== DETECTED CAMERA OCR TEXT ===\n${ocrText}`);
  }
  return parts.join('\n');
}

async function callGroqJson({ systemPrompt, userPrompt, preferredModel }) {
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  const groqBase = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
  if (!groqKey) throw new Error('GROQ_API_KEY is not configured on server.');

  const validIds = GROQ_MODELS.map((m) => m.id);
  const first = validIds.includes(preferredModel) ? preferredModel : 'openai/gpt-oss-120b';
  const candidates = Array.from(new Set([first, 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']));

  let lastErr = null;
  for (const model of candidates) {
    try {
      const resp = await fetch(`${groqBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (!resp.ok) {
        const txt = await resp.text().catch(() => '');
        lastErr = new Error(`Groq (${model}) HTTP ${resp.status}: ${txt.slice(0, 180)}`);
        continue;
      }

      const data = await resp.json();
      const raw = data?.choices?.[0]?.message?.content || '';
      const parsed = extractFirstJsonObject(raw);
      return { parsed, provider: 'Groq', model };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('All Groq models failed.');
}

async function saveTempVisionImage(base64Image) {
  const match = base64Image.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i);
  if (!match) throw new Error('Invalid base64Image format for vision.');
  const ext = match[1].toLowerCase() === 'png' ? '.png' : match[1].toLowerCase() === 'webp' ? '.webp' : '.jpg';
  const buf = Buffer.from(match[2], 'base64');

  const tmpDir = path.join(UPLOADS_DIR, 'tmp_mcq');
  await fs.mkdir(tmpDir, { recursive: true });

  // Best-effort cleanup of any stale temp file > 2 min old
  fs.readdir(tmpDir)
    .then(async (files) => {
      const now = Date.now();
      for (const f of files) {
        const fp = path.join(tmpDir, f);
        const st = await fs.stat(fp).catch(() => null);
        if (st && now - st.mtimeMs > 120_000) {
          await fs.unlink(fp).catch(() => {});
        }
      }
    })
    .catch(() => {});

  const filename = `frame_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  const filePath = path.join(tmpDir, filename);
  await fs.writeFile(filePath, buf);

  const publicBase = (process.env.PUBLIC_ASSET_BASE_URL || 'https://yashv.space').replace(/\/+$/, '');
  return {
    filePath,
    publicUrl: `${publicBase}/uploads/tmp_mcq/${filename}`,
  };
}

async function callKieJson({ systemPrompt, userPrompt, model, base64Image }) {
  const kieKey = (process.env.KIE_API_KEY || '').trim();
  const kieBase = (process.env.KIE_BASE_URL || 'https://api.kie.ai').replace(/\/+$/, '');
  if (!kieKey) throw new Error('KIE_API_KEY is not configured on server.');

  const targetModel = ALLOWED_KIE_IDS.has(model) ? model : 'gpt-5.6-luna';
  const modelMeta = KIE_CURATED_MODELS.find((m) => m.id === targetModel);
  const useVision = Boolean(base64Image && modelMeta?.supportsVision);

  let tempFile = null;
  try {
    let inputContent;
    if (useVision) {
      tempFile = await saveTempVisionImage(base64Image);
      inputContent = [
        { type: 'input_text', text: `${systemPrompt}\n\n${userPrompt}` },
        { type: 'input_image', image_url: tempFile.publicUrl },
      ];
    } else {
      inputContent = userPrompt;
    }

    const bodyPayload = {
      model: targetModel,
      stream: false,
      ...(useVision ? {} : { instructions: systemPrompt }),
      input: [{ role: 'user', content: inputContent }],
      temperature: 0.1,
    };

    const resp = await fetch(`${kieBase}/openai/v1/responses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${kieKey}`,
      },
      body: JSON.stringify(bodyPayload),
      signal: AbortSignal.timeout(45000),
    });

    const rawBody = await resp.text();
    let data = null;
    try {
      data = JSON.parse(rawBody);
    } catch {
      // Defensive fallback if Kie ever returns SSE lines despite stream: false
      const lines = rawBody.split(/\r?\n/);
      for (const line of lines.reverse()) {
        if (line.startsWith('data: ') && line.slice(6).trim().startsWith('{')) {
          try {
            const evt = JSON.parse(line.slice(6));
            if (evt?.response) {
              data = evt.response;
              break;
            }
          } catch {
            // continue
          }
        }
      }
    }

    if (!resp.ok || !data || (data?.code !== undefined && data.code !== 200)) {
      throw new Error(data?.msg || data?.error?.message || `Kie.ai (${targetModel}) error (${resp.status})`);
    }

    let textOut = '';
    if (typeof data.output_text === 'string' && data.output_text.trim()) {
      textOut = data.output_text;
    } else if (Array.isArray(data.output)) {
      for (const item of data.output) {
        if (Array.isArray(item?.content)) {
          for (const part of item.content) {
            if (typeof part?.text === 'string' && part.text.trim()) {
              textOut += part.text;
            }
          }
        }
      }
    } else if (data?.choices?.[0]?.message?.content) {
      textOut = data.choices[0].message.content;
    }

    const parsed = extractFirstJsonObject(textOut);
    const creditsConsumed =
      typeof data.credits_consumed === 'number'
        ? Math.round(data.credits_consumed * 1000) / 1000
        : modelMeta?.approxCredits ?? 0.2;

    return {
      parsed,
      provider: 'Kie.ai',
      model: targetModel,
      usedVision: useVision,
      creditsConsumed,
    };
  } finally {
    if (tempFile?.filePath) {
      await fs.unlink(tempFile.filePath).catch(() => {});
    }
  }
}

async function runOcrSpace(apiKey, base64Image, engine = '2', scale = 'false') {
  const formData = new FormData();
  formData.append('base64Image', base64Image);
  formData.append('language', 'eng');
  formData.append('isOverlayRequired', 'true');
  formData.append('OCREngine', engine);
  formData.append('scale', scale);
  formData.append('detectOrientation', 'false');
  formData.append('isTable', 'false');

  const upstream = await fetch('https://api.ocr.space/parse/image', {
    method: 'POST',
    headers: { apikey: apiKey },
    body: formData,
    signal: AbortSignal.timeout(18000),
  });

  if (!upstream.ok) {
    throw new Error(`OCR.space returned HTTP ${upstream.status}`);
  }
  return upstream.json();
}

export function createMcqRouter() {
  const router = express.Router();

  const mcqLimiter = createSlidingRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 35,
    message: 'Rate limit reached. Waiting briefly before next scan.',
  });

  // GET /api/mcq/kie-status — Live Kie.ai credit balance + curated Groq & Kie model catalog
  router.get('/kie-status', async (req, res) => {
    try {
      const force = req.query.refresh === '1' || req.query.refresh === 'true';
      const bal = await fetchKieCredits(force);
      res.json({
        ok: true,
        kieConfigured: bal.configured,
        creditsRemaining: bal.credits,
        approxUsd: typeof bal.credits === 'number' ? Math.round(bal.credits * 0.005 * 100) / 100 : null,
        groqConfigured: Boolean((process.env.GROQ_API_KEY || '').trim()),
        groqModels: GROQ_MODELS,
        kieModels: KIE_CURATED_MODELS,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err.message,
        groqConfigured: Boolean((process.env.GROQ_API_KEY || '').trim()),
        groqModels: GROQ_MODELS,
        kieModels: KIE_CURATED_MODELS,
      });
    }
  });

  // POST /api/mcq/ocr — High-accuracy OCR.space Engine 2 with Engine 1 fallback + coordinate bounds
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

      // Client already captures at 1100-1440px HD; scale='false' preserves exact 1:1 pixel coordinates!
      let scaledByEngine = false;
      let result = await runOcrSpace(apiKey, base64Image, '2', 'false');
      if ((result.OCRExitCode !== 1 || !result.ParsedResults?.[0]?.ParsedText?.trim()) && !result.IsErroredOnProcessing) {
        const fallback = await runOcrSpace(apiKey, base64Image, '2', 'true').catch(() => null);
        if (fallback?.ParsedResults?.[0]?.ParsedText?.trim()) {
          result = fallback;
          scaledByEngine = true;
        }
      }

      if (result.OCRExitCode !== 1 || !result.ParsedResults?.length) {
        return res.json({ text: '', lines: [], ocrWidth: 0, ocrHeight: 0 });
      }

      const parsed = result.ParsedResults[0];
      const text = parsed.ParsedText || '';
      let maxRight = 0;
      let maxBottom = 0;

      const lines = (parsed.TextOverlay?.Lines || []).map((line) => {
        const words = (line.Words || []).map((w) => {
          const r = (w.Left || 0) + (w.Width || 0);
          const b = (w.Top || 0) + (w.Height || 0);
          if (r > maxRight) maxRight = r;
          if (b > maxBottom) maxBottom = b;
          return {
            WordText: w.WordText,
            Left: w.Left,
            Top: w.Top,
            Height: w.Height,
            Width: w.Width,
          };
        });
        return {
          LineText: line.LineText,
          Words: words,
          MinTop: line.MinTop,
          MaxHeight: line.MaxHeight,
        };
      });

      res.json({ text, lines, maxRight, maxBottom, scaledByEngine });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/mcq/solve — Unified MCQ + Non-MCQ + Comprehension Context Solver with Groq/Kie Workload Sharing
  router.post('/solve', mcqLimiter, async (req, res, next) => {
    try {
      const {
        question,
        ocrText,
        base64Image,
        contextPassage = '',
        recentHistory = [],
        mode = 'free', // 'free' | 'smart_hybrid' | 'kie_vision'
        groqModel = 'openai/gpt-oss-120b',
        kieConsent = false,
        kieModel = 'gpt-5.6-luna',
      } = req.body || {};

      const rawText = String(ocrText ?? question ?? '').trim();
      const canUseKie = Boolean(kieConsent === true && mode !== 'free');
      const wantsVision = Boolean(canUseKie && mode === 'kie_vision' && typeof base64Image === 'string' && base64Image.startsWith('data:image/'));

      if (!rawText && !wantsVision) {
        return res.status(400).json({ error: 'ocrText/question or vision base64Image is required.' });
      }

      const start = Date.now();

      // WORKLOAD SHARING RULE:
      // 1. If mode === 'free' OR kieConsent !== true -> 100% Free Groq (0 Kie credits ever spent!)
      // 2. If mode === 'smart_hybrid' -> First run ultra-fast Free Groq to classify!
      //    - If screen is 'not_a_question' or 'passage_only', return Groq's extraction immediately for 0 credits!
      //    - Only invoke paid Kie.ai when a real question is confirmed!
      // 3. If mode === 'kie_vision' -> Send screenshot directly to selected Kie.ai Vision model!

      let finalParsed = null;
      let usedProvider = 'Groq';
      let usedModel = groqModel;
      let creditsUsed = 0;
      let usedVision = false;

      if (!canUseKie) {
        const userPrompt = buildUserPrompt({ ocrText: rawText, contextPassage, recentHistory, isVision: false });
        const groqRes = await callGroqJson({
          systemPrompt: SOLVER_SYSTEM_PROMPT,
          userPrompt,
          preferredModel: groqModel,
        });
        finalParsed = groqRes.parsed;
        usedProvider = 'Groq';
        usedModel = groqRes.model;
      } else if (mode === 'smart_hybrid' && !wantsVision) {
        // Pre-screen with Free Groq so non-questions & passage-only captures cost 0 Kie credits!
        const triagePrompt = buildUserPrompt({ ocrText: rawText, contextPassage, recentHistory, isVision: false });
        const triage = await callGroqJson({
          systemPrompt: SOLVER_SYSTEM_PROMPT,
          userPrompt: triagePrompt,
          preferredModel: 'qwen/qwen3.8-27b',
        });

        if (triage.parsed?.kind === 'not_a_question' || triage.parsed?.kind === 'passage_only') {
          finalParsed = triage.parsed;
          usedProvider = 'Groq (Free Triage)';
          usedModel = triage.model;
        } else {
          // Confirmed real question -> solve with user-approved Kie.ai model!
          const kieRes = await callKieJson({
            systemPrompt: SOLVER_SYSTEM_PROMPT,
            userPrompt: buildUserPrompt({
              ocrText: triage.parsed?.detectedQuestion || rawText,
              contextPassage: triage.parsed?.extractedContext || contextPassage,
              recentHistory,
              isVision: false,
            }),
            model: kieModel,
            base64Image: null,
          });
          finalParsed = {
            ...triage.parsed,
            ...kieRes.parsed,
            extractedContext: kieRes.parsed?.extractedContext || triage.parsed?.extractedContext || '',
            contextTitle: kieRes.parsed?.contextTitle || triage.parsed?.contextTitle || '',
          };
          usedProvider = 'Kie.ai';
          usedModel = kieRes.model;
          creditsUsed = kieRes.creditsConsumed;
        }
      } else {
        // Direct Kie.ai Vision (or Kie text if non-vision model chosen)
        const userPrompt = buildUserPrompt({
          ocrText: rawText,
          contextPassage,
          recentHistory,
          isVision: wantsVision,
        });
        const kieRes = await callKieJson({
          systemPrompt: SOLVER_SYSTEM_PROMPT,
          userPrompt,
          model: kieModel,
          base64Image: wantsVision ? base64Image : null,
        });
        finalParsed = kieRes.parsed;
        usedProvider = kieRes.usedVision ? 'Kie.ai Vision' : 'Kie.ai';
        usedModel = kieRes.model;
        usedVision = kieRes.usedVision;
        creditsUsed = kieRes.creditsConsumed;
      }

      let creditsRemaining = cachedKieBalance.credits;
      if (usedProvider.startsWith('Kie.ai')) {
        const refreshed = await fetchKieCredits(true).catch(() => null);
        if (refreshed && typeof refreshed.credits === 'number') {
          creditsRemaining = refreshed.credits;
        }
      }

      const kind = ['mcq', 'non_mcq', 'passage_only', 'not_a_question'].includes(finalParsed?.kind)
        ? finalParsed.kind
        : 'non_mcq';

      res.json({
        kind,
        detectedQuestion: String(finalParsed?.detectedQuestion || '').trim(),
        questionVerbatimLines: Array.isArray(finalParsed?.questionVerbatimLines)
          ? finalParsed.questionVerbatimLines.map((s) => String(s || '').trim()).filter(Boolean)
          : [],
        optionLetter: String(finalParsed?.optionLetter || '').trim(),
        optionMatch: String(finalParsed?.optionMatch || '').trim(),
        shortAnswer: String(finalParsed?.shortAnswer || '').trim(),
        answer: String(finalParsed?.shortAnswer || '').trim(),
        explanation: String(finalParsed?.explanation || '').trim(),
        extractedContext: String(finalParsed?.extractedContext || '').trim(),
        contextTitle: String(finalParsed?.contextTitle || '').trim(),
        provider: usedProvider,
        model: usedModel,
        usedVision,
        creditsUsed,
        creditsRemaining,
        latencyMs: Date.now() - start,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
