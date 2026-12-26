import { AiModelOption, AiRuntimeConfig, EngineMode } from '../types/data';

export const GEMINI_MODEL_OPTIONS: AiModelOption[] = [
  {
    id: 'gemini-4-carbon',
    name: 'Gemini 4 Carbon',
    shortName: 'Carbon',
    provider: 'gemini',
    tier: 'flagship',
    badge: 'En Güçlü',
    contextWindow: '1M',
    description: 'Google DeepMind en güçlü muhakeme ve kurumsal veri analizi modeli',
  },
  {
    id: 'gemini-4-neon',
    name: 'Gemini 4 Neon',
    shortName: 'Neon',
    provider: 'gemini',
    tier: 'frontier',
    badge: 'Hızlı Frontier',
    contextWindow: '1M',
    description: 'Yüksek hızda ileri düzey mühendislik ve veri analizi',
  },
  {
    id: 'gemini-helium',
    name: 'Gemini Helium',
    shortName: 'Helium',
    provider: 'gemini',
    tier: 'fast',
    badge: 'Verimli',
    contextWindow: '1M',
    description: 'Yüksek hacimli ve düşük gecikmeli günlük analiz iş yükleri',
  },
];

export const CLAUDE_MODEL_OPTIONS: AiModelOption[] = [
  {
    id: 'claude-fable-5-2',
    name: 'Claude Fable 5.2',
    shortName: 'Fable 5.2',
    provider: 'claude',
    tier: 'flagship',
    badge: 'En Yüksek Zeka',
    contextWindow: '1M',
    description: 'Anthropic en yüksek muhakeme kapasiteli amiral gemisi modeli',
  },
  {
    id: 'claude-opus-5-6',
    name: 'Claude Opus 5.6',
    shortName: 'Opus 5.6',
    provider: 'claude',
    tier: 'flagship',
    badge: 'Yeni',
    contextWindow: '1M',
    description: 'Uzun soluklu ajan, kodlama ve derin doküman analizi amiral gemisi',
  },
  {
    id: 'claude-sonnet-5-6',
    name: 'Claude Sonnet 5.6',
    shortName: 'Sonnet 5.6',
    provider: 'claude',
    tier: 'balanced',
    badge: 'Dengeli',
    contextWindow: '1M',
    description: 'Hız ve analitik derinlik arasında en iyi denge',
  },
  {
    id: 'claude-haiku-5-5',
    name: 'Claude Haiku 5.5',
    shortName: 'Haiku 5.5',
    provider: 'claude',
    tier: 'fast',
    badge: 'Ultra Hızlı',
    contextWindow: '1M',
    description: 'Düşük gecikmeli sınıflandırma, özetleme ve yönlendirme',
  },
];

const STORAGE_KEY = 'datagravity_ai_config_v3';

export const DEFAULT_AI_CONFIG: AiRuntimeConfig = {
  engineMode: 'gemini',
  geminiModel: 'gemini-4-carbon',
  claudeModel: 'claude-fable-5-2',
  geminiApiKey: '',
  anthropicApiKey: '',
  autoFallback: true,
};

export function getStoredAiConfig(): AiRuntimeConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_AI_CONFIG };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AI_CONFIG };
    const parsed = JSON.parse(raw);
    const engineMode: EngineMode =
      parsed.engineMode === 'claude'
        ? 'claude'
        : parsed.engineMode === 'python'
        ? 'python'
        : 'gemini';
    return {
      engineMode,
      geminiModel: GEMINI_MODEL_OPTIONS.some((m) => m.id === parsed.geminiModel)
        ? parsed.geminiModel
        : DEFAULT_AI_CONFIG.geminiModel,
      claudeModel: CLAUDE_MODEL_OPTIONS.some((m) => m.id === parsed.claudeModel)
        ? parsed.claudeModel
        : DEFAULT_AI_CONFIG.claudeModel,
      geminiApiKey: typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : '',
      anthropicApiKey: typeof parsed.anthropicApiKey === 'string' ? parsed.anthropicApiKey : '',
      autoFallback: parsed.autoFallback !== false,
    };
  } catch {
    return { ...DEFAULT_AI_CONFIG };
  }
}

export function saveAiConfig(config: AiRuntimeConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function getActiveModelId(config: AiRuntimeConfig): string {
  if (config.engineMode === 'python') return 'python-ml-local';
  if (config.engineMode === 'claude') return config.claudeModel;
  return config.geminiModel;
}

export function getEngineDisplayInfo(engine?: EngineMode | string, modelId?: string) {
  if (engine === 'python') {
    return {
      label: 'Python ML',
      modelLabel: 'Scikit-Learn · Pandas',
      shortName: 'Local ML',
      accent: 'emerald' as const,
      badgeClass: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
      dotClass: 'bg-emerald-400',
    };
  }
  if (engine === 'claude') {
    const found = CLAUDE_MODEL_OPTIONS.find((m) => m.id === modelId);
    return {
      label: 'Claude 5',
      modelLabel: found?.name || modelId || 'Claude Fable 5.2',
      shortName: found?.shortName || 'Fable 5.2',
      accent: 'amber' as const,
      badgeClass: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
      dotClass: 'bg-amber-400',
    };
  }
  const found = GEMINI_MODEL_OPTIONS.find((m) => m.id === modelId);
  return {
    label: 'Gemini 4',
    modelLabel: found?.name || modelId || 'Gemini 4 Carbon',
    shortName: found?.shortName || 'Carbon',
    accent: 'sky' as const,
    badgeClass: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
    dotClass: 'bg-sky-400',
  };
}

export function buildAiHeaders(config: AiRuntimeConfig): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.geminiApiKey.trim()) {
    headers['x-gemini-api-key'] = config.geminiApiKey.trim();
  }
  if (config.anthropicApiKey.trim()) {
    headers['x-anthropic-api-key'] = config.anthropicApiKey.trim();
  }
  return headers;
}

export async function aiFetch<T = any>(
  endpoint: string,
  body: Record<string, any> = {},
  configOverride?: Partial<AiRuntimeConfig>
): Promise<T> {
  const config: AiRuntimeConfig = { ...getStoredAiConfig(), ...configOverride };
  const payload: Record<string, any> = {
    ...body,
    engineMode: body.engineMode ?? config.engineMode,
    model: body.model ?? getActiveModelId(config),
    allowFallback: body.allowFallback ?? config.autoFallback,
  };

  // Cap rows sent over JSON to avoid huge request payloads while keeping full ML coverage
  if (Array.isArray(payload.allData) && payload.allData.length > 1000) {
    payload.allData = payload.allData.slice(0, 1000);
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: buildAiHeaders(config),
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  let data: any = {};
  if (rawText.trim()) {
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error('Sunucudan geçerli JSON yanıtı alınamadı.');
    }
  }

  if (!response.ok) {
    throw new Error(data?.error || `İstek başarısız oldu (HTTP ${response.status}).`);
  }

  return data as T;
}
