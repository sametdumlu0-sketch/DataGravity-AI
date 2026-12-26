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
  Sliders,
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
      <div className="surface-card rounded-2xl p-6 text-center text-xs text-slate-400">
        Bu veri setinde simüle edilebilecek sayısal sütun bulunamadı.
      </div>
    );
  }

  return (
    <div className="surface-card rounded-2xl p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-white">What-If Senaryo Simülatörü</h2>
            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${activeInfo.badgeClass}`}>
              {activeInfo.modelLabel}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Sayısal değişkenleri %-50 ile %+50 arasında kaydırarak esneklik etkisini canlı inceleyin.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchSimulationCoefficients}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] font-bold text-xs transition"
          >
            {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{simData ? 'Katsayıları Yenile' : 'Etki Matrisini Çıkar'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 text-xs font-medium transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sıfırla</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {simData?.insightSummary && (
        <div className="p-3.5 rounded-xl bg-[#0B0E15] border border-white/[0.08] text-xs text-slate-300">
          <strong className="text-sky-300 mr-1.5">Senaryo Özeti:</strong>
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
              className={`p-4 rounded-xl border transition ${
                val !== 0 ? 'bg-[#0e1522] border-sky-500/40' : 'bg-[#0B0E15] border-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-200 truncate max-w-[160px]" title={col}>
                  {col}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums ${
                    val > 0
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : val < 0
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-white/[0.05] text-slate-400'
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
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />

              <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/[0.06] text-[10px] font-mono text-slate-500">
                <span className="tabular-nums">Ort: {stat ? stat.mean.toLocaleString('tr-TR') : '-'}</span>
                <div className="flex items-center gap-1">
                  {[-25, 0, 25].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSliderValues((p) => ({ ...p, [col]: preset }))}
                      className="px-1.5 py-0.5 rounded bg-white/[0.04] hover:bg-white/[0.1] text-slate-300"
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
        <div className="lg:col-span-2 bg-[#0B0E15] border border-white/[0.08] rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            <Sliders className="w-3.5 h-3.5 text-sky-400" />
            <span>Mevcut vs Simüle Değerler</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11151E',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#f1f5f9',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                <Bar dataKey="Mevcut" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Simüle" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0B0E15] border border-white/[0.08] rounded-xl p-4 space-y-3 flex flex-col">
          <h3 className="text-xs font-bold text-slate-200">Metrik Değişim Özeti</h3>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1 flex-1">
            {simulatedMetrics.map((m) => (
              <div
                key={m.column}
                className="p-2.5 rounded-lg bg-[#11151E] border border-white/[0.06] flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-slate-200 truncate block">{m.column}</span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {m.baseline} → <span className="text-slate-200">{m.simulated}</span>
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums flex-shrink-0 ${
                    m.totalPct > 0
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : m.totalPct < 0
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-white/[0.05] text-slate-400'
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
            <div className="pt-2.5 border-t border-white/[0.07] space-y-1.5 max-h-32 overflow-y-auto pr-1">
              <span className="text-[10px] font-mono uppercase text-slate-500 block">Esneklik Katsayıları</span>
              {simData.coefficients.map((c, i) => (
                <div key={i} className="text-[11px] text-slate-400 leading-snug">
                  <span className="text-sky-300 font-semibold">{c.driver}</span> →{' '}
                  <span className="text-emerald-300 font-semibold">{c.target}</span>{' '}
                  <span className="font-mono text-slate-500">({c.elasticity})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
