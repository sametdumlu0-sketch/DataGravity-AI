import React, { useState } from 'react';
import {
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
        <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#FCE6D9] border border-[#F6C3A6] text-[#B84308] text-[11px] font-semibold">
          <AlertTriangle className="w-3 h-3" /> Yüksek
        </span>
      );
    }
    if (severity === 'medium') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#FDF3D2] border border-[#F3D878] text-[#7D5E00] text-[11px] font-semibold">
          <ShieldAlert className="w-3 h-3" /> Orta
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#E7F5EC] border border-[#B7DFC7] text-[#146C43] text-[11px] font-semibold">
        <Info className="w-3 h-3" /> Düşük
      </span>
    );
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B84308] font-semibold">
              02 · KÖK NEDEN &amp; ANOMALİ ANALİSTİ
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${engineInfo.badgeClass}`}
            >
              {engineInfo.modelLabel}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#16171B] tracking-tight">
            Sapmaların arkasındaki etki ağacı
          </h2>
          <p className="text-xs text-[#5F6570]">
            Aykırı değerleri ve sapmaları % etki dağılımıyla adım adım ayrıştırın.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchRootCause}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F0651A] hover:bg-[#D95610] disabled:opacity-50 text-white font-semibold text-xs transition whitespace-nowrap"
        >
          {isLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          <span>
            {isLoading
              ? 'Taranıyor...'
              : anomalies.length > 0
              ? 'Yeniden Tara'
              : 'Kök Neden Analizini Başlat'}
          </span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {overallSummary && (
        <div className="p-4 rounded-2xl bg-[#FCE6D9]/55 border border-[#F6C3A6] text-xs text-[#16171B]">
          <strong className="text-[#B84308] mr-1.5">Genel Özet:</strong>
          {overallSummary}
        </div>
      )}

      {anomalies.length > 0 && (
        <div className="space-y-4">
          {anomalies.map((anom, idx) => (
            <div
              key={anom.id || idx}
              className="bg-[#FAF6EA] border border-[#E6E2D8] rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E6E2D8]">
                <div>
                  <h3 className="font-display text-base font-bold text-[#16171B]">{anom.title}</h3>
                  <p className="text-xs text-[#5F6570] mt-0.5">{anom.description}</p>
                </div>
                {getSeverityBadge(anom.severity)}
              </div>

              <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#146C43] font-semibold">
                <GitBranch className="w-3.5 h-3.5" />
                <span>Etki Ağacı</span>
              </div>

              <div className="space-y-3 pl-4 border-l-2 border-[#E6E2D8]">
                {(anom.causes || []).map((cause, cIdx) => {
                  const pct = Math.max(0, Math.min(100, Number(cause.impactPercentage) || 0));
                  const barColor =
                    pct >= 50 ? 'bg-[#F0651A]' : pct >= 25 ? 'bg-[#FDC70C]' : 'bg-[#146C43]';
                  return (
                    <div key={cIdx} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#16171B] flex items-center gap-1.5">
                          <GitCommit className="w-3.5 h-3.5 text-[#7C828D]" />
                          {cause.factor}
                        </span>
                        <span className="font-mono text-[11px] font-bold tabular-nums text-[#16171B]">
                          %{pct}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white border border-[#E6E2D8] overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[11px] text-[#5F6570]">{cause.description}</p>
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
