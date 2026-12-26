import React, { useState } from 'react';
import {
  Stethoscope,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  FileCheck,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext } from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';

interface AuditLog {
  id: number;
  type: 'spelling_fix' | 'missing_fill' | 'format_normalize' | 'outlier_fix';
  column: string;
  originalValue: string;
  correctedValue: string;
  reason: string;
}

interface DataDoctorResponse {
  healthScore: number;
  summary: string;
  auditLogs: AuditLog[];
  cleanedRows: Record<string, any>[];
}

interface DataDoctorViewProps {
  context: DatasetAnalysisContext;
  currentRows: Record<string, any>[];
  aiConfig: AiRuntimeConfig;
  onApplyCleanedData: (cleanedRows: Record<string, any>[], summary: string) => void;
}

export const DataDoctorView: React.FC<DataDoctorViewProps> = ({
  context,
  currentRows,
  aiConfig,
  onApplyCleanedData,
}) => {
  const [healthResult, setHealthResult] = useState<DataDoctorResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isApplied, setIsApplied] = useState(false);

  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  const runDataDoctor = async () => {
    setIsLoading(true);
    setError(null);
    setIsApplied(false);
    try {
      const data = await aiFetch<DataDoctorResponse>(
        '/api/data-doctor',
        {
          dataContext: context.contextMarkdown,
          sampleRows: currentRows.slice(0, 20),
          allData: currentRows,
          filename: context.filename,
        },
        aiConfig
      );
      if (typeof data.healthScore === 'number') {
        setHealthResult(data);
      } else {
        throw new Error('Geçerli sağlık skoru alınamadı.');
      }
    } catch (err: any) {
      setError(err.message || 'Veri Doktoru çalıştırılamadı.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = () => {
    if (!healthResult?.cleanedRows) return;
    const next = currentRows.map((row, idx) =>
      idx < healthResult.cleanedRows.length
        ? { ...row, ...healthResult.cleanedRows[idx] }
        : { ...row }
    );
    onApplyCleanedData(next, healthResult.summary);
    setIsApplied(true);
  };

  const scoreColor = (score: number) =>
    score >= 85 ? 'bg-emerald-500' : score >= 65 ? 'bg-amber-500' : 'bg-rose-500';

  const typeLabel = (t: string) =>
    t === 'spelling_fix'
      ? 'İmla'
      : t === 'format_normalize'
      ? 'Format'
      : t === 'outlier_fix'
      ? 'Mükerrer / Aykırı'
      : 'Eksik Dolum';

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-100">Otonom Veri Doktoru</h3>
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${engineInfo.badgeClass}`}>
                {engineInfo.shortName}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Eksik değerleri, mükerrer satırları, boşluk/format düzensizliklerini ve yazım hatalarını tespit edip düzeltin.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runDataDoctor}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs transition whitespace-nowrap"
        >
          {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{isLoading ? 'Teşhis Ediliyor...' : healthResult ? 'Yeniden Tara' : 'Veri Sağlık Teşhisi'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {healthResult && (
        <div className="bg-[#0B0E15] border border-white/[0.08] rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">Sağlık Skoru</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {healthResult.healthScore}/100
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#11151E] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${scoreColor(healthResult.healthScore)}`}
                  style={{ width: `${healthResult.healthScore}%` }}
                />
              </div>
            </div>
            <div className="md:col-span-2 text-xs text-slate-300 leading-relaxed md:border-l md:border-white/[0.08] md:pl-5">
              {healthResult.summary}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/[0.07]">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Orijinal veri geri alınabilir (Undo) geçmişte korunur.
            </span>

            <button
              type="button"
              onClick={handleApply}
              disabled={isApplied || !healthResult.cleanedRows?.length}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition ${
                isApplied
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-default'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isApplied ? 'Düzeltmeler Uygulandı' : 'Düzeltmeleri Tabloya Uygula'}</span>
            </button>
          </div>

          {healthResult.auditLogs?.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <FileCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>Denetim Kaydı ({healthResult.auditLogs.length})</span>
              </div>
              <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
                <table className="w-full text-left text-[11px] text-slate-300 border-collapse">
                  <thead className="bg-[#11151E] text-slate-400 font-mono uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Tür</th>
                      <th className="py-2 px-3">Sütun</th>
                      <th className="py-2 px-3">Önceki</th>
                      <th className="py-2 px-3">Yeni</th>
                      <th className="py-2 px-3">Açıklama</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {healthResult.auditLogs.map((log, idx) => (
                      <tr key={log.id || idx} className="hover:bg-white/[0.02]">
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-semibold">
                            {typeLabel(log.type)}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono text-sky-300">{log.column}</td>
                        <td className="py-2 px-3 font-mono text-rose-300 line-through">{String(log.originalValue)}</td>
                        <td className="py-2 px-3 font-mono text-emerald-300">
                          <span className="inline-flex items-center gap-1">
                            <ArrowRight className="w-3 h-3 text-slate-500" />
                            {String(log.correctedValue)}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-400">{log.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
