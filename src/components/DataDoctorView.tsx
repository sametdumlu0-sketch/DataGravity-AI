import React, { useState } from 'react';
import {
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
    score >= 85 ? 'bg-[#146C43]' : score >= 65 ? 'bg-[#FDC70C]' : 'bg-[#F0651A]';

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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#146C43] font-semibold">
              OTONOM VERİ DOKTORU
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${engineInfo.badgeClass}`}
            >
              {engineInfo.shortName}
            </span>
          </div>
          <h3 className="font-display text-xl font-bold text-[#16171B]">
            Veri sağlığını teşhis et ve temizle
          </h3>
          <p className="text-xs text-[#5F6570]">
            Eksik değerleri, mükerrer satırları, boşluk/format düzensizliklerini ve yazım hatalarını denetim kaydıyla düzeltin.
          </p>
        </div>

        <button
          type="button"
          onClick={runDataDoctor}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#146C43] hover:bg-[#105736] disabled:opacity-50 text-white font-semibold text-xs transition whitespace-nowrap"
        >
          {isLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          <span>
            {isLoading
              ? 'Teşhis Ediliyor...'
              : healthResult
              ? 'Yeniden Tara'
              : 'Veri Sağlık Teşhisi'}
          </span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {healthResult && (
        <div className="bg-[#FAF6EA] border border-[#E6E2D8] rounded-2xl p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#5F6570] font-medium">Sağlık Skoru</span>
                <span className="font-display font-bold text-lg text-[#16171B] tabular-nums">
                  {healthResult.healthScore}/100
                </span>
              </div>
              <div className="w-full h-2.5 bg-white border border-[#E6E2D8] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${scoreColor(
                    healthResult.healthScore
                  )}`}
                  style={{ width: `${healthResult.healthScore}%` }}
                />
              </div>
            </div>
            <div className="md:col-span-2 text-xs text-[#16171B] leading-relaxed md:border-l md:border-[#E6E2D8] md:pl-5">
              {healthResult.summary}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E6E2D8]">
            <span className="text-xs text-[#5F6570] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#146C43]" />
              Orijinal veri geri alınabilir (Undo) geçmişte korunur.
            </span>

            <button
              type="button"
              onClick={handleApply}
              disabled={isApplied || !healthResult.cleanedRows?.length}
              className={`inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold transition ${
                isApplied
                  ? 'bg-[#E7F5EC] text-[#146C43] border border-[#B7DFC7] cursor-default'
                  : 'bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isApplied ? 'Düzeltmeler Uygulandı' : 'Düzeltmeleri Tabloya Uygula'}</span>
            </button>
          </div>

          {healthResult.auditLogs?.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#16171B]">
                <FileCheck className="w-3.5 h-3.5 text-[#146C43]" />
                <span>Denetim Kaydı ({healthResult.auditLogs.length})</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#E6E2D8] bg-white">
                <table className="w-full text-left text-[11px] text-[#16171B] border-collapse">
                  <thead className="bg-[#FAF6EA] text-[#5F6570] font-mono uppercase text-[10px] border-b border-[#E6E2D8]">
                    <tr>
                      <th className="py-2 px-3">Tür</th>
                      <th className="py-2 px-3">Sütun</th>
                      <th className="py-2 px-3">Önceki</th>
                      <th className="py-2 px-3">Yeni</th>
                      <th className="py-2 px-3">Açıklama</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2D8]/60">
                    {healthResult.auditLogs.map((log, idx) => (
                      <tr key={log.id || idx} className="hover:bg-[#FAF6EA]/60">
                        <td className="py-2 px-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#E7F5EC] text-[#146C43] text-[10px] font-semibold">
                            {typeLabel(log.type)}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono font-medium text-[#16171B]">
                          {log.column}
                        </td>
                        <td className="py-2 px-3 font-mono text-[#B84308] line-through">
                          {String(log.originalValue)}
                        </td>
                        <td className="py-2 px-3 font-mono text-[#146C43]">
                          <span className="inline-flex items-center gap-1">
                            <ArrowRight className="w-3 h-3 text-[#7C828D]" />
                            {String(log.correctedValue)}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-[#5F6570]">{log.reason}</td>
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
