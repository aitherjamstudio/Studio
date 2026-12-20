import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firestore } from './firebase';

export type AiLanguageMode = 'auto' | 'english' | 'manglish';

export interface AiConfig {
  apiKey: string;
  model: string;
  modelQueue: string[];
  autoRotate: boolean;
  languageMode: AiLanguageMode;
  updatedAt: number;
}

export const DEFAULT_MODEL_QUEUE: string[] = [
  'gemini-helium',
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
  'gemma-4-31b-it',
  'gemma-4-26b-it',
];

export const DEFAULT_AI_CONFIG: AiConfig = {
  apiKey: '',
  model: DEFAULT_MODEL_QUEUE[0],
  modelQueue: [...DEFAULT_MODEL_QUEUE],
  autoRotate: true,
  languageMode: 'auto',
  updatedAt: 0,
};

const AI_CONFIG_REF = () => doc(firestore, 'settings', 'ai_config');

function getExhaustedStorageKey(): string {
  const today = new Date().toISOString().slice(0, 10);
  return `aitherjam_ai_exhausted_${today}`;
}

export function getExhaustedModelsToday(): string[] {
  try {
    const raw = localStorage.getItem(getExhaustedStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function markModelExhaustedToday(modelId: string): void {
  try {
    const current = getExhaustedModelsToday();
    if (!current.includes(modelId)) {
      localStorage.setItem(
        getExhaustedStorageKey(),
        JSON.stringify([...current, modelId])
      );
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearExhaustedModelsToday(): void {
  try {
    localStorage.removeItem(getExhaustedStorageKey());
  } catch {
    // Ignore storage errors
  }
}

export async function loadAiConfig(): Promise<AiConfig> {
  const snap = await getDoc(AI_CONFIG_REF());
  if (!snap.exists()) return { ...DEFAULT_AI_CONFIG };
  const data = snap.data() as Partial<AiConfig>;
  const queue =
    Array.isArray(data.modelQueue) && data.modelQueue.length > 0
      ? data.modelQueue.map((m) => String(m).trim()).filter(Boolean)
      : [...DEFAULT_MODEL_QUEUE];
  return {
    apiKey: typeof data.apiKey === 'string' ? data.apiKey : '',
    model: typeof data.model === 'string' && data.model ? data.model : queue[0],
    modelQueue: queue,
    autoRotate: typeof data.autoRotate === 'boolean' ? data.autoRotate : true,
    languageMode:
      data.languageMode === 'english' || data.languageMode === 'manglish'
        ? data.languageMode
        : 'auto',
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
  };
}

export async function saveAiConfig(config: AiConfig): Promise<void> {
  const cleanedQueue = config.modelQueue
    .map((m) => m.trim())
    .filter(Boolean);
  const finalQueue = cleanedQueue.length > 0 ? cleanedQueue : [...DEFAULT_MODEL_QUEUE];

  await setDoc(AI_CONFIG_REF(), {
    apiKey: config.apiKey.trim(),
    model: finalQueue[0],
    modelQueue: finalQueue,
    autoRotate: config.autoRotate,
    languageMode: config.languageMode || 'auto',
    updatedAt: Date.now(),
  });
}

export interface AiChatMessage {
  role: 'user' | 'model';
  text: string;
  modelUsed?: string;
  rotated?: boolean;
}

export interface AiReplyResult {
  text: string;
  modelUsed: string;
  rotated: boolean;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    message?: string;
    code?: number;
    status?: string;
  };
}

function isQuotaOrUnavailableError(status: number, data: GeminiResponse): {
  skip: boolean;
  exhaustedToday: boolean;
} {
  const code = data.error?.code ?? status;
  const errStatus = (data.error?.status ?? '').toUpperCase();
  const msg = (data.error?.message ?? '').toLowerCase();

  if (
    code === 429 ||
    errStatus === 'RESOURCE_EXHAUSTED' ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('exhausted')
  ) {
    return { skip: true, exhaustedToday: true };
  }

  if (
    code === 404 ||
    code === 503 ||
    errStatus === 'NOT_FOUND' ||
    errStatus === 'UNAVAILABLE' ||
    msg.includes('not found') ||
    msg.includes('deprecated') ||
    msg.includes('overloaded') ||
    msg.includes('no longer available')
  ) {
    return { skip: true, exhaustedToday: false };
  }

  return { skip: false, exhaustedToday: false };
}

export async function askStudioAi(params: {
  config: AiConfig;
  contextText: string;
  history: AiChatMessage[];
  prompt: string;
  languageMode: AiLanguageMode;
}): Promise<AiReplyResult> {
  const { config, contextText, history, prompt, languageMode } = params;
  const apiKey = config.apiKey.trim();
  if (!apiKey) {
    throw new Error(
      'No AI API key configured yet. Go to Settings → Studio AI Assistant and save your Gemini API key to Firestore.'
    );
  }

  const langInstruction =
    languageMode === 'manglish'
      ? 'Always reply in natural, cinematic **Manglish** (Malayalam written in English letters). Keep technical Unity/camera terms in English.'
      : languageMode === 'english'
      ? 'Always reply in clear, concise **English** (even if the script or prompt contains Manglish).'
      : 'Understand both **English and Manglish** (Malayalam written in English letters) fluently. Match the language of the user prompt (if they write in Manglish, reply in natural Manglish; if English, reply in English).';

  const systemInstruction = [
    'You are the in-house AI Assistant for **AitherJam Film Studio**, a Unity-native cinematic filmmaking workspace (Cinemachine, HDRP/URP, Timeline, Volume Profiles, VFX Graph, Shader Graph, Unity Recorder).',
    'Help with scriptwriting, dialogue polish, scene & beat ideas, Unity/Cinemachine shot design, lighting/color grading lookdev, and YouTube publishing metadata (titles, descriptions, hashtags, comma-separated SEO tags).',
    langInstruction,
    'Be practical, cinematic, and concise. Ground every answer directly in the provided project context.',
    contextText ? `\n--- SELECTED PROJECT CONTEXT ---\n${contextText}\n--- END CONTEXT ---` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const recentHistory = history.slice(-8).map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const body = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      ...recentHistory,
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.75,
      maxOutputTokens: 2048,
    },
  };

  const fullQueue =
    config.modelQueue && config.modelQueue.length > 0
      ? config.modelQueue
      : [config.model || DEFAULT_MODEL_QUEUE[0]];

  const queueToTry = config.autoRotate ? fullQueue : [fullQueue[0]];
  const exhaustedToday = getExhaustedModelsToday();
  const candidates = queueToTry.filter((m) => !exhaustedToday.includes(m));
  // If every model was marked exhausted today, still try the last (highest-quota) fallback once
  const finalCandidates = candidates.length > 0 ? candidates : [queueToTry[queueToTry.length - 1]];

  let lastError = 'All configured Gemini models failed.';
  let rotated = candidates.length < queueToTry.length;

  for (let i = 0; i < finalCandidates.length; i++) {
    const modelId = finalCandidates[i];
    const isGemma = modelId.toLowerCase().startsWith('gemma');
    const requestBody = isGemma
      ? {
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemInstruction}\n\nUser request:\n${prompt}` }],
            },
          ],
          generationConfig: body.generationConfig,
        }
      : body;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelId
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    const data = (await res.json()) as GeminiResponse;

    if (res.ok && !data.error) {
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim() ?? '';

      if (!text) {
        throw new Error('The AI returned an empty response. Try rephrasing your question.');
      }

      return {
        text,
        modelUsed: modelId,
        rotated: rotated || i > 0,
      };
    }

    const { skip, exhaustedToday: isQuota } = isQuotaOrUnavailableError(res.status, data);
    lastError = data.error?.message || `AI request failed (${res.status}) on ${modelId}.`;

    if (skip && config.autoRotate) {
      if (isQuota) {
        markModelExhaustedToday(modelId);
      }
      rotated = true;
      continue;
    }

    throw new Error(lastError);
  }

  throw new Error(`All models in your rotation queue reached limits or failed. Last error: ${lastError}`);
}
