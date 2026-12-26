import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Sparkles,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import {
  AiRuntimeConfig,
  DatasetAnalysisContext,
  SimulatorResponse,
  SimulatorCoefficient,
} from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';

interface WhatIfSimulatorProps {
  context: DatasetAnalysisContext;
  aiConfig: AiRuntimeConfig;
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({ context, aiConfig }) => {
  const numericStats = context.numericStats;
  const numericCols = numericStats.map((s) => s.columnName);

  const [sliderValues, setSliderValues] = useState<Record<string, number>>({});
  const [simData, setSimData] = useState<SimulatorResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init: Record<string, number> = {};
    numericCols.forEach((col) => {
      init[col] = 0;
    });
    setSliderValues(init);
    setSimData(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.filename]);

  const activeInfo = getEngineDisplayInfo(
    simData?.usedEngine || aiConfig.engineMode,
    simData?.usedModel || getActiveModelId(aiConfig)
  );

  const fetchSimulationCoefficients = async () => {
    if (numericCols.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await aiFetch<SimulatorResponse>(
        '/api/simulate',
        {
          dataContext: context.contextMarkdown,
          numericStats: context.numericStats,
          allData: context.allData,
          filename: context.filename,
        },
        aiConfig
      );
      setSimData(data);
    } catch (err: any) {
      setError(err.message || 'Simülasyon katsayıları alınamadı.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    const reset: Record<string, number> = {};
    numericCols.forEach((col) => {
      reset[col] = 0;
    });
    setSliderValues(reset);
  };

  const simulatedMetrics = numericStats.map((stat) => {
    const col = stat.columnName;
    const baseline =
      simData?.baselineStats && typeof simData.baselineStats[col] === 'number'
        ? simData.baselineStats[col]
        : stat.mean;
    const directPct = sliderValues[col] || 0;
    let inducedPct = 0;
    if (Array.isArray(simData?.coefficients)) {
      simData.coefficients.forEach((coeff: SimulatorCoefficient) => {
        if (coeff.target === col && coeff.driver !== col) {
          inducedPct += (sliderValues[coeff.driver] || 0) * coeff.elasticity;
        }
      });
    }
    const totalPct = directPct + inducedPct;
    const simulated = baseline * (1 + totalPct / 100);
    return {
      column: col,
      baseline: Number(baseline.toFixed(2)),
      simulated: Number(simulated.toFixed(2)),
      totalPct: Number(totalPct.toFixed(1)),
      absDiff: Number((simulated - baseline).toFixed(2)),
    };
  });

  const chartData = simulatedMetrics.map((m) => ({
    name: m.column.length > 14 ? `${m.column.slice(0, 12)}…` : m.column,
    Mevcut: m.baseline,
    Simüle: m.simulated,
  }));

  if (numericCols.length === 0) {
    return (
      <div className="surface-card rounded-2xl p-6 text-center text-xs text-[#5F6570]">
        Bu veri setinde simüle edilebilecek sayısal sütun bulunamadı.
      </div>
    );
  }

  return (
    <div className="surface-card rounded-2xl p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#146C43] font-semibold">
              01 · WHAT-IF SENARYO SİMÜLATÖRÜ
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${activeInfo.badgeClass}`}
            >
              {activeInfo.modelLabel}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#16171B] tracking-tight">
            Esneklik ve senaryo etkilerini test edin
          </h2>
          <p className="text-xs text-[#5F6570]">
            Sayısal değişkenleri %-50 ile %+50 arasında kaydırarak zincirleme etkiyi canlı inceleyin.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchSimulationCoefficients}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] disabled:opacity-50 text-[#FFF9EC] font-semibold text-xs transition whitespace-nowrap"
          >
            {isLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FDC70C]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#FDC70C]" />
            )}
            <span>{simData ? 'Katsayıları Yenile' : 'Etki Matrisini Çıkar'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FAF6EA] hover:bg-[#F2ECDC] border border-[#E6E2D8] text-[#16171B] text-xs font-medium transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sıfırla</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {simData?.insightSummary && (
        <div className="p-4 rounded-2xl bg-[#FDF3D2]/60 border border-[#F3D878] text-xs text-[#16171B]">
          <strong className="text-[#7D5E00] mr-1.5">Senaryo Özeti:</strong>
          {simData.insightSummary}
        </div>
      )}

      {/* Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {numericCols.map((col) => {
          const val = sliderValues[col] || 0;
          const stat = numericStats.find((s) => s.columnName === col);
          return (
            <div
              key={col}
              className={`p-4 rounded-2xl border transition ${
                val !== 0
                  ? 'bg-[#E7F5EC]/60 border-[#146C43]/40'
                  : 'bg-[#FAF6EA] border-[#E6E2D8]'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <span
                  className="text-xs font-semibold text-[#16171B] truncate max-w-[160px]"
                  title={col}
                >
                  {col}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums ${
                    val > 0
                      ? 'bg-[#E7F5EC] text-[#146C43]'
                      : val < 0
                      ? 'bg-[#FCE6D9] text-[#B84308]'
                      : 'bg-white border border-[#E6E2D8] text-[#5F6570]'
                  }`}
                >
                  {val > 0 ? `+${val}%` : `${val}%`}
                </span>
              </div>

              <input
                type="range"
                min="-50"
                max="50"
                step="1"
                value={val}
                onChange={(e) => setSliderValues((p) => ({ ...p, [col]: Number(e.target.value) }))}
                className="w-full h-1.5 bg-[#D4CFC2] rounded-lg appearance-none cursor-pointer accent-[#146C43]"
              />

              <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#E6E2D8] text-[10px] font-mono text-[#5F6570]">
                <span className="tabular-nums">
                  Ort: {stat ? stat.mean.toLocaleString('tr-TR') : '-'}
                </span>
                <div className="flex items-center gap-1">
                  {[-25, 0, 25].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSliderValues((p) => ({ ...p, [col]: preset }))}
                      className="px-2 py-0.5 rounded-full bg-white hover:bg-[#16171B] hover:text-[#FFF9EC] border border-[#E6E2D8] text-[#16171B] transition"
                    >
                      {preset > 0 ? `+${preset}%` : `${preset}%`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Chart + Metric Delta List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-[#FAF6EA] border border-[#E6E2D8] rounded-2xl p-5 space-y-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5F6570] block">
            MEVCUT VS SİMÜLE DEĞERLER
          </span>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
                <XAxis dataKey="name" stroke="#5F6570" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
                <YAxis stroke="#5F6570" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#16171B',
                    borderColor: '#2C2F38',
                    borderRadius: '10px',
                    color: '#FFF9EC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#5F6570' }} />
                <Bar dataKey="Mevcut" fill="#FDC70C" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Simüle" fill="#146C43" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#FAF6EA] border border-[#E6E2D8] rounded-2xl p-5 space-y-3 flex flex-col">
          <h3 className="font-display text-sm font-bold text-[#16171B]">Metrik Değişim Özeti</h3>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1 flex-1">
            {simulatedMetrics.map((m) => (
              <div
                key={m.column}
                className="p-3 rounded-xl bg-white border border-[#E6E2D8] flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[#16171B] truncate block">{m.column}</span>
                  <span className="text-[11px] font-mono text-[#5F6570] tabular-nums">
                    {m.baseline} → <span className="text-[#16171B] font-medium">{m.simulated}</span>
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-mono text-[11px] font-bold tabular-nums flex-shrink-0 ${
                    m.totalPct > 0
                      ? 'bg-[#E7F5EC] text-[#146C43]'
                      : m.totalPct < 0
                      ? 'bg-[#FCE6D9] text-[#B84308]'
                      : 'bg-[#FAF6EA] text-[#5F6570]'
                  }`}
                >
                  {m.totalPct > 0 && <TrendingUp className="w-3 h-3" />}
                  {m.totalPct < 0 && <TrendingDown className="w-3 h-3" />}
                  {m.totalPct > 0 ? `+${m.totalPct}%` : `${m.totalPct}%`}
                </span>
              </div>
            ))}
          </div>

          {simData?.coefficients && simData.coefficients.length > 0 && (
            <div className="pt-3 border-t border-[#E6E2D8] space-y-1.5 max-h-32 overflow-y-auto pr-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#5F6570] block">
                Esneklik Katsayıları
              </span>
              {simData.coefficients.map((c, i) => (
                <div key={i} className="text-[11px] text-[#5F6570] leading-snug">
                  <span className="text-[#B84308] font-semibold">{c.driver}</span> →{' '}
                  <span className="text-[#146C43] font-semibold">{c.target}</span>{' '}
                  <span className="font-mono text-[#7C828D]">({c.elasticity})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
