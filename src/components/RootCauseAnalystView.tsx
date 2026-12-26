import React, { useState } from 'react';
import {
  SearchCode,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  GitCommit,
  GitBranch,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext, EngineMode } from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';

interface CauseFactor {
  factor: string;
  impactPercentage: number;
  description: string;
}

interface AnomalyItem {
  id: string;
  title: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  causes: CauseFactor[];
}

interface RootCauseAnalystViewProps {
  context: DatasetAnalysisContext;
  aiConfig: AiRuntimeConfig;
}

export const RootCauseAnalystView: React.FC<RootCauseAnalystViewProps> = ({
  context,
  aiConfig,
}) => {
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [overallSummary, setOverallSummary] = useState<string | null>(null);
  const [usedMeta, setUsedMeta] = useState<{ engine?: EngineMode; model?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const engineInfo = getEngineDisplayInfo(
    usedMeta.engine || aiConfig.engineMode,
    usedMeta.model || getActiveModelId(aiConfig)
  );

  const fetchRootCause = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await aiFetch(
        '/api/root-cause',
        {
          dataContext: context.contextMarkdown,
          numericStats: context.numericStats,
          allData: context.allData,
          filename: context.filename,
        },
        aiConfig
      );
      if (Array.isArray(data.anomalies)) {
        setAnomalies(data.anomalies);
        setOverallSummary(data.overallRootCauseSummary || null);
        setUsedMeta({ engine: data.usedEngine, model: data.usedModel });
      } else {
        throw new Error('Geçerli kök neden verisi alınamadı.');
      }
    } catch (err: any) {
      setError(err.message || 'Kök neden analizi çalıştırılamadı.');
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityBadge = (severity: 'high' | 'medium' | 'low') => {
    if (severity === 'high') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-semibold">
          <AlertTriangle className="w-3 h-3" /> Yüksek
        </span>
      );
    }
    if (severity === 'medium') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-semibold">
          <ShieldAlert className="w-3 h-3" /> Orta
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[11px] font-semibold">
        <Info className="w-3 h-3" /> Düşük
      </span>
    );
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-400">
            <SearchCode className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-white">Kök Neden & Anomali Analisti</h2>
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${engineInfo.badgeClass}`}>
                {engineInfo.modelLabel}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Aykırı değerleri ve sapmaları % etki dağılımıyla etki ağacı üzerinde görün.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchRootCause}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs transition whitespace-nowrap"
        >
          {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{isLoading ? 'Taranıyor...' : anomalies.length > 0 ? 'Yeniden Tara' : 'Kök Neden Analizini Başlat'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {overallSummary && (
        <div className="p-3.5 rounded-xl bg-[#0B0E15] border border-white/[0.08] text-xs text-slate-300">
          <strong className="text-rose-300 mr-1.5">Genel Özet:</strong>
          {overallSummary}
        </div>
      )}

      {anomalies.length > 0 && (
        <div className="space-y-4">
          {anomalies.map((anom, idx) => (
            <div key={anom.id || idx} className="bg-[#0B0E15] border border-white/[0.08] rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">{anom.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{anom.description}</p>
                </div>
                {getSeverityBadge(anom.severity)}
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                <GitBranch className="w-3.5 h-3.5" />
                <span>Etki Ağacı</span>
              </div>

              <div className="space-y-3 pl-4 border-l border-white/10">
                {(anom.causes || []).map((cause, cIdx) => {
                  const pct = Math.max(0, Math.min(100, Number(cause.impactPercentage) || 0));
                  const high = pct >= 50;
                  return (
                    <div key={cIdx} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                          <GitCommit className="w-3.5 h-3.5 text-slate-500" />
                          {cause.factor}
                        </span>
                        <span className={`font-mono text-[11px] font-bold tabular-nums ${high ? 'text-rose-300' : 'text-sky-300'}`}>
                          %{pct}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#11151E] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${high ? 'bg-rose-500' : 'bg-sky-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">{cause.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
