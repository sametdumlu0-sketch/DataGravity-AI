import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Play,
  RefreshCw,
  Clock,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  AiRuntimeConfig,
  DatasetAnalysisContext,
  EngineMode,
  ModelComparisonResponse,
  ProviderStatus,
} from '../types/data';
import {
  GEMINI_MODEL_OPTIONS,
  CLAUDE_MODEL_OPTIONS,
  aiFetch,
  getEngineDisplayInfo,
} from '../utils/apiClient';

interface ModelCompareViewProps {
  context: DatasetAnalysisContext;
  aiConfig: AiRuntimeConfig;
  providerStatus: ProviderStatus | null;
}

const ARENA_OPTIONS: Array<{ value: string; engine: EngineMode; model: string; label: string }> = [
  ...GEMINI_MODEL_OPTIONS.map((m) => ({
    value: `gemini:${m.id}`,
    engine: 'gemini' as EngineMode,
    model: m.id,
    label: `${m.name} (Gemini 4)`,
  })),
  ...CLAUDE_MODEL_OPTIONS.map((m) => ({
    value: `claude:${m.id}`,
    engine: 'claude' as EngineMode,
    model: m.id,
    label: `${m.name} (Claude 5)`,
  })),
  {
    value: 'python:python-ml-local',
    engine: 'python' as EngineMode,
    model: 'python-ml-local',
    label: 'Python Data Science ML (Lokal)',
  },
];

export const ModelCompareView: React.FC<ModelCompareViewProps> = ({
  context,
  aiConfig,
  providerStatus,
}) => {
  const defaultRight =
    providerStatus?.claudeConfigured || aiConfig.anthropicApiKey.trim().length > 8
      ? `claude:${aiConfig.claudeModel}`
      : 'python:python-ml-local';

  const [leftValue, setLeftValue] = useState<string>(`gemini:${aiConfig.geminiModel}`);
  const [rightValue, setRightValue] = useState<string>(defaultRight);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ModelComparisonResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async () => {
    const leftOpt = ARENA_OPTIONS.find((o) => o.value === leftValue) || ARENA_OPTIONS[0];
    const rightOpt =
      ARENA_OPTIONS.find((o) => o.value === rightValue) ||
      ARENA_OPTIONS[ARENA_OPTIONS.length - 1];

    setIsLoading(true);
    setError(null);

    try {
      const data = await aiFetch<ModelComparisonResponse>(
        '/api/compare-models',
        {
          dataContext: context.contextMarkdown,
          allData: context.allData,
          filename: context.filename,
          leftEngine: leftOpt.engine,
          leftModel: leftOpt.model,
          rightEngine: rightOpt.engine,
          rightModel: rightOpt.model,
        },
        aiConfig
      );
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Karşılaştırmalı analiz başarısız oldu.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderSideCard = (side: ModelComparisonResponse['left'], title: string) => {
    const info = getEngineDisplayInfo(side.engine, side.model);
    return (
      <div className="bg-[#FAF6EA] border border-[#E6E2D8] rounded-2xl p-5 flex flex-col space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6E2D8]">
          <div className="min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5F6570] block">
              {title}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`w-2 h-2 rounded-full ${info.dotClass}`} />
              <span className="font-display text-sm font-bold text-[#16171B] truncate">
                {info.modelLabel}
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E6E2D8] text-[11px] font-mono text-[#16171B] tabular-nums flex-shrink-0">
            <Clock className="w-3 h-3 text-[#5F6570]" />
            {side.latencyMs} ms
          </span>
        </div>

        {side.error ? (
          <div className="p-4 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs text-[#991B1B] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{side.error}</span>
          </div>
        ) : (
          <div className="editorial-prose text-xs max-w-none">
            <ReactMarkdown>{side.report}</ReactMarkdown>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B84308] font-semibold">
            03 · MODEL KARŞILAŞTIRMA ARENASI
          </span>
          <h3 className="font-display text-xl font-bold text-[#16171B]">
            İki motoru yan yana test edin
          </h3>
          <p className="text-xs text-[#5F6570]">
            Gemini 4 Carbon, Claude Fable 5.2 / Opus 5.6 veya Python ML çıktılarını ve yanıt sürelerini aynı ekranda kıyaslayın.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCompare}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] disabled:opacity-50 text-[#FFF9EC] font-semibold text-xs transition whitespace-nowrap"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Karşılaştırılıyor...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current text-[#FDC70C]" />
              <span>Karşılaştırmayı Başlat</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="font-mono text-[10px] uppercase tracking-wider text-[#5F6570] block">
            Model A
          </label>
          <select
            value={leftValue}
            onChange={(e) => setLeftValue(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-xs text-[#16171B] focus:outline-none focus:border-[#146C43]"
          >
            {ARENA_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="font-mono text-[10px] uppercase tracking-wider text-[#5F6570] block">
            Model B
          </label>
          <select
            value={rightValue}
            onChange={(e) => setRightValue(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-xs text-[#16171B] focus:outline-none focus:border-[#F0651A]"
          >
            {ARENA_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-3.5 rounded-xl bg-[#E7F5EC] border border-[#B7DFC7] text-xs text-[#146C43] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{result.consensusSummary}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {renderSideCard(result.left, 'Model A')}
            {renderSideCard(result.right, 'Model B')}
          </div>
        </div>
      )}
    </div>
  );
};
