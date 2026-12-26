import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  GitCompare,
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
    const rightOpt = ARENA_OPTIONS.find((o) => o.value === rightValue) || ARENA_OPTIONS[ARENA_OPTIONS.length - 1];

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
      <div className="bg-[#0B0E15] border border-white/[0.08] rounded-xl p-5 flex flex-col space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
          <div className="min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
              {title}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`w-2 h-2 rounded-full ${info.dotClass}`} />
              <span className="text-sm font-bold text-slate-100 truncate">{info.modelLabel}</span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11px] font-mono text-slate-300 tabular-nums flex-shrink-0">
            <Clock className="w-3 h-3 text-slate-400" />
            {side.latencyMs} ms
          </span>
        </div>

        {side.error ? (
          <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{side.error}</span>
          </div>
        ) : (
          <div className="prose prose-invert max-w-none text-xs text-slate-300 prose-headings:text-slate-100 prose-headings:text-sm prose-headings:font-bold prose-strong:text-slate-100 prose-code:text-emerald-300">
            <ReactMarkdown>{side.report}</ReactMarkdown>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
            <GitCompare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Model Karşılaştırma Arenası</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              İki farklı modeli (ör. Gemini 4 Carbon vs Claude Fable 5.2 / Opus 5.6 veya Python ML) yan yana çalıştırın ve gecikme ile çıktı derinliğini kıyaslayın.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCompare}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] font-bold text-xs transition whitespace-nowrap"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Karşılaştırılıyor...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Karşılaştırmalı Analiz Başlat</span>
            </>
          )}
        </button>
      </div>

      {/* Selector Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-400 block">Sol Motor (A)</label>
          <select
            value={leftValue}
            onChange={(e) => setLeftValue(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#0B0E15] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
          >
            {ARENA_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-400 block">Sağ Motor (B)</label>
          <select
            value={rightValue}
            onChange={(e) => setRightValue(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#0B0E15] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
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
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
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
