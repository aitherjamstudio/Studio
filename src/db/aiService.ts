import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firestore } from './firebase';

export type AiLanguageMode = 'auto' | 'english' | 'manglish';

export interface AiConfig {
  apiKey: string;
  model: string;
  languageMode: AiLanguageMode;
  updatedAt: number;
}

export const DEFAULT_AI_CONFIG: AiConfig = {
  apiKey: '',
  model: 'gemini-2.5-flash',
  languageMode: 'auto',
  updatedAt: 0,
};

export const AI_MODEL_OPTIONS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Fast, Recommended)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Deeper Creative)' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
];

const AI_CONFIG_REF = () => doc(firestore, 'settings', 'ai_config');

export async function loadAiConfig(): Promise<AiConfig> {
  const snap = await getDoc(AI_CONFIG_REF());
  if (!snap.exists()) return { ...DEFAULT_AI_CONFIG };
  const data = snap.data() as Partial<AiConfig>;
  return {
    apiKey: typeof data.apiKey === 'string' ? data.apiKey : '',
    model: typeof data.model === 'string' && data.model ? data.model : DEFAULT_AI_CONFIG.model,
    languageMode:
      data.languageMode === 'english' || data.languageMode === 'manglish'
        ? data.languageMode
        : 'auto',
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
  };
}

export async function saveAiConfig(config: AiConfig): Promise<void> {
  await setDoc(AI_CONFIG_REF(), {
    apiKey: config.apiKey.trim(),
    model: config.model || DEFAULT_AI_CONFIG.model,
    languageMode: config.languageMode || 'auto',
    updatedAt: Date.now(),
  });
}

export interface AiChatMessage {
  role: 'user' | 'model';
  text: string;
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
  };
}

export async function askStudioAi(params: {
  config: AiConfig;
  contextText: string;
  history: AiChatMessage[];
  prompt: string;
  languageMode: AiLanguageMode;
}): Promise<string> {
  const { config, contextText, history, prompt, languageMode } = params;
  const apiKey = config.apiKey.trim();
  if (!apiKey) {
    throw new Error(
      'No AI API key configured yet. Go to Settings → AI Assistant and save your Gemini API key to Firestore.'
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

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.model || 'gemini-2.5-flash'
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as GeminiResponse;

  if (!res.ok || data.error) {
    const msg = data.error?.message || `AI request failed (${res.status}).`;
    throw new Error(msg);
  }

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim() ?? '';

  if (!text) {
    throw new Error('The AI returned an empty response. Try rephrasing your question.');
  }

  return text;
}
