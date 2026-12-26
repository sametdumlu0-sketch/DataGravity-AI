import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import Anthropic from '@anthropic-ai/sdk';

export type EngineMode = 'gemini' | 'claude' | 'python';
export type CloudProvider = 'gemini' | 'claude';

export interface AiModelInfo {
  id: string;
  name: string;
  provider: CloudProvider;
  tier: 'flagship' | 'frontier' | 'balanced' | 'fast';
  badge: string;
  contextWindow: string;
  description: string;
}

export const GEMINI_MODELS: AiModelInfo[] = [
  {
    id: 'gemini-4-carbon',
    name: 'Gemini 4 Carbon',
    provider: 'gemini',
    tier: 'flagship',
    badge: 'En Güçlü Muhakeme',
    contextWindow: '1M',
    description: 'Google DeepMind en güçlü muhakeme ve kurumsal veri analizi modeli',
  },
  {
    id: 'gemini-4-neon',
    name: 'Gemini 4 Neon',
    provider: 'gemini',
    tier: 'frontier',
    badge: 'Hızlı Frontier',
    contextWindow: '1M',
    description: 'Yüksek hızda ileri düzey mühendislik ve veri analizi',
  },
  {
    id: 'gemini-helium',
    name: 'Gemini Helium',
    provider: 'gemini',
    tier: 'fast',
    badge: 'Yüksek Verimlilik',
    contextWindow: '1M',
    description: 'Yüksek hacimli ve düşük gecikmeli günlük analiz iş yükleri',
  },
];

export const CLAUDE_MODELS: AiModelInfo[] = [
  {
    id: 'claude-fable-5-2',
    name: 'Claude Fable 5.2',
    provider: 'claude',
    tier: 'flagship',
    badge: 'En Yüksek Zeka',
    contextWindow: '1M',
    description: 'Anthropic en yüksek muhakeme kapasiteli amiral gemisi modeli',
  },
  {
    id: 'claude-opus-5-6',
    name: 'Claude Opus 5.6',
    provider: 'claude',
    tier: 'flagship',
    badge: 'Aralık 2026 Yeni',
    contextWindow: '1M',
    description: 'Uzun soluklu ajan, kodlama ve derin doküman analizi amiral gemisi',
  },
  {
    id: 'claude-sonnet-5-6',
    name: 'Claude Sonnet 5.6',
    provider: 'claude',
    tier: 'balanced',
    badge: 'Hız & Zeka',
    contextWindow: '1M',
    description: 'Hız ve analitik derinlik arasında en iyi denge',
  },
  {
    id: 'claude-haiku-5-5',
    name: 'Claude Haiku 5.5',
    provider: 'claude',
    tier: 'fast',
    badge: 'Ultra Hızlı',
    contextWindow: '1M',
    description: 'Düşük gecikmeli sınıflandırma, özetleme ve yönlendirme',
  },
];

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-4-carbon';
export const DEFAULT_CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-fable-5-2';

const geminiKeyIndices = { idx: 0 };
const anthropicKeyIndices = { idx: 0 };

function isValidKey(val?: string): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (trimmed.length < 8) return false;
  const upper = trimmed.toUpperCase();
  if (
    upper.includes('MY_GEMINI_API_KEY') ||
    upper.includes('MY_ANTHROPIC_API_KEY') ||
    upper.startsWith('YOUR_') ||
    upper === 'PLACEHOLDER'
  ) {
    return false;
  }
  return true;
}

export function getGeminiKeys(overrideKey?: string): string[] {
  const keys: string[] = [];
  const pushUnique = (k?: string) => {
    if (isValidKey(k) && !keys.includes(k.trim())) {
      keys.push(k.trim());
    }
  };

  pushUnique(overrideKey);
  pushUnique(process.env.GEMINI_API_KEY);
  pushUnique(process.env.GEMINI_API_KEY_2);
  pushUnique(process.env.GEMINI_API_KEY_3);
  pushUnique(process.env.GEMINI_API_KEY_4);

  try {
    const secretsPath = path.join(process.cwd(), '.streamlit', 'secrets.toml');
    if (fs.existsSync(secretsPath)) {
      const secretsContent = fs.readFileSync(secretsPath, 'utf8');
      const match = secretsContent.match(/GEMINI_API_KEY\s*=\s*["']([^"']+)["']/);
      if (match?.[1]) {
        pushUnique(match[1]);
      }
    }
  } catch {
    // ignore file read errors
  }

  return keys;
}

export function getAnthropicKeys(overrideKey?: string): string[] {
  const keys: string[] = [];
  const pushUnique = (k?: string) => {
    if (isValidKey(k) && !keys.includes(k.trim())) {
      keys.push(k.trim());
    }
  };

  pushUnique(overrideKey);
  pushUnique(process.env.ANTHROPIC_API_KEY);
  pushUnique(process.env.ANTHROPIC_API_KEY_2);

  return keys;
}

function isRetryableError(err: any): boolean {
  const status = Number(err?.status || err?.statusCode || 0);
  const msg = String(err?.message || '').toLowerCase();
  return (
    status === 429 ||
    status === 503 ||
    status === 529 ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate_limit') ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable')
  );
}

function resolveModelForProvider(provider: CloudProvider, requested?: string): string {
  if (provider === 'gemini') {
    const valid = GEMINI_MODELS.some((m) => m.id === requested);
    return valid && requested ? requested : DEFAULT_GEMINI_MODEL;
  }
  const valid = CLAUDE_MODELS.some((m) => m.id === requested);
  return valid && requested ? requested : DEFAULT_CLAUDE_MODEL;
}

async function callGemini(
  modelId: string,
  prompt: string,
  systemInstruction: string | undefined,
  keys: string[],
  maxRetries = 2
): Promise<string> {
  let attempt = 0;
  let lastErr: any = null;

  while (attempt <= maxRetries) {
    const selectedKey = keys[geminiKeyIndices.idx % keys.length];
    try {
      const ai = new GoogleGenAI({ apiKey: selectedKey });
      // Do NOT pass temperature, topP, topK, or thinkingBudget for Gemini 4 models
      const res = await ai.models.generateContent({
        model: modelId,
        contents: prompt,
        config: systemInstruction ? { systemInstruction } : undefined,
      });
      const text = res.text || '';
      if (!text.trim()) {
        throw new Error('Gemini API boş yanıt döndürdü.');
      }
      return text;
    } catch (err: any) {
      lastErr = err;
      if (attempt < maxRetries && isRetryableError(err)) {
        attempt++;
        if (keys.length > 1) {
          geminiKeyIndices.idx = (geminiKeyIndices.idx + 1) % keys.length;
        }
        const delayMs = 2000 * attempt;
        await new Promise((r) => setTimeout(r, delayMs));
      } else {
        throw lastErr;
      }
    }
  }
  throw lastErr;
}

async function callClaude(
  modelId: string,
  prompt: string,
  systemInstruction: string | undefined,
  keys: string[],
  maxTokens = 8192,
  maxRetries = 2
): Promise<string> {
  let attempt = 0;
  let lastErr: any = null;

  while (attempt <= maxRetries) {
    const selectedKey = keys[anthropicKeyIndices.idx % keys.length];
    try {
      const client = new Anthropic({ apiKey: selectedKey });
      // NEVER pass temperature, top_p, or top_k — Anthropic API 2026-10-21 returns HTTP 400
      const msg = await client.messages.create({
        model: modelId,
        max_tokens: maxTokens,
        ...(systemInstruction ? { system: systemInstruction } : {}),
        messages: [{ role: 'user', content: prompt }],
      });

      // Adaptive thinking models may return thinking blocks before text blocks
      const text = msg.content
        .filter((block): block is Anthropic.TextBlock => block.type === 'text')
        .map((block) => block.text)
        .join('\n')
        .trim();

      if (!text) {
        throw new Error('Claude API metin içeriği döndürmedi.');
      }
      return text;
    } catch (err: any) {
      lastErr = err;
      if (attempt < maxRetries && isRetryableError(err)) {
        attempt++;
        if (keys.length > 1) {
          anthropicKeyIndices.idx = (anthropicKeyIndices.idx + 1) % keys.length;
        }
        const delayMs = 2000 * attempt;
        await new Promise((r) => setTimeout(r, delayMs));
      } else {
        throw lastErr;
      }
    }
  }
  throw lastErr;
}

export interface AiCallOptions {
  engineMode: EngineMode;
  model?: string;
  prompt: string;
  systemInstruction?: string;
  maxTokens?: number;
  geminiApiKey?: string;
  anthropicApiKey?: string;
  allowCrossProviderFallback?: boolean;
}

export interface AiCallResult {
  text: string;
  usedEngine: CloudProvider;
  usedModel: string;
  latencyMs: number;
  fallbackUsed?: boolean;
}

export async function generateTextWithAI(options: AiCallOptions): Promise<AiCallResult> {
  const {
    engineMode,
    model,
    prompt,
    systemInstruction,
    maxTokens = 8192,
    geminiApiKey,
    anthropicApiKey,
    allowCrossProviderFallback = true,
  } = options;

  const primary: CloudProvider = engineMode === 'claude' ? 'claude' : 'gemini';
  const secondary: CloudProvider = primary === 'gemini' ? 'claude' : 'gemini';

  const geminiKeys = getGeminiKeys(geminiApiKey);
  const claudeKeys = getAnthropicKeys(anthropicApiKey);

  const primaryKeys = primary === 'gemini' ? geminiKeys : claudeKeys;
  const secondaryKeys = secondary === 'gemini' ? geminiKeys : claudeKeys;

  const startedAt = Date.now();
  let primaryError: any = null;

  if (primaryKeys.length > 0) {
    const primaryModel = resolveModelForProvider(primary, model);
    try {
      const text =
        primary === 'gemini'
          ? await callGemini(primaryModel, prompt, systemInstruction, primaryKeys)
          : await callClaude(primaryModel, prompt, systemInstruction, primaryKeys, maxTokens);
      return {
        text,
        usedEngine: primary,
        usedModel: primaryModel,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err: any) {
      primaryError = err;
      console.warn(`[AI Engine] ${primary} (${primaryModel}) failed:`, err?.message || err);
    }
  } else {
    primaryError = new Error(
      primary === 'gemini'
        ? 'GEMINI_API_KEY tanımlı değil.'
        : 'ANTHROPIC_API_KEY tanımlı değil.'
    );
  }

  if (allowCrossProviderFallback && secondaryKeys.length > 0) {
    const secondaryModel = resolveModelForProvider(secondary, undefined);
    try {
      const text =
        secondary === 'gemini'
          ? await callGemini(secondaryModel, prompt, systemInstruction, secondaryKeys)
          : await callClaude(secondaryModel, prompt, systemInstruction, secondaryKeys, maxTokens);
      return {
        text,
        usedEngine: secondary,
        usedModel: secondaryModel,
        latencyMs: Date.now() - startedAt,
        fallbackUsed: true,
      };
    } catch (secErr: any) {
      console.warn(`[AI Engine] Fallback ${secondary} (${secondaryModel}) also failed:`, secErr?.message || secErr);
    }
  }

  throw primaryError;
}

/**
 * Strips markdown fences and extracts the first balanced JSON object or array from an LLM response.
 */
export function extractJsonFromText<T = any>(rawText: string): T {
  let cleaned = (rawText || '').trim();
  const fencedMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch?.[1]) {
    cleaned = fencedMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Fall through to balanced delimiter scan
  }

  const startObj = cleaned.indexOf('{');
  const startArr = cleaned.indexOf('[');
  let start = -1;
  let openChar = '{';
  let closeChar = '}';

  if (startObj !== -1 && (startArr === -1 || startObj < startArr)) {
    start = startObj;
    openChar = '{';
    closeChar = '}';
  } else if (startArr !== -1) {
    start = startArr;
    openChar = '[';
    closeChar = ']';
  }

  if (start === -1) {
    throw new Error('JSON bloğu yanıt içinde bulunamadı.');
  }

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === openChar) depth++;
      else if (ch === closeChar) {
        depth--;
        if (depth === 0) {
          const slice = cleaned.slice(start, i + 1);
          return JSON.parse(slice) as T;
        }
      }
    }
  }

  throw new Error('JSON yapısı ayrıştırılamadı.');
}
