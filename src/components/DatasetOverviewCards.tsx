import React from 'react';
import { Rows, Columns, ShieldCheck, Globe, Layers, Cpu } from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext } from '../types/data';
import { getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';

interface DatasetOverviewCardsProps {
  context: DatasetAnalysisContext;
  aiConfig: AiRuntimeConfig;
}

export const DatasetOverviewCards: React.FC<DatasetOverviewCardsProps> = ({
  context,
  aiConfig,
}) => {
  const totalCells = context.rowCount * context.columnCount;
  const totalNulls = context.columns.reduce((acc, curr) => acc + curr.nullCount, 0);
  const nullPercentage = totalCells > 0 ? Number(((totalNulls / totalCells) * 100).toFixed(1)) : 0;
  const qualityScore = Math.max(0, Math.min(100, Math.round(100 - nullPercentage * 2.5)));

  const numericCount = context.numericStats.length;
  const categoricalCount = context.categoricalStats.length;
  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  const qualityBadge =
    qualityScore >= 90
      ? { label: 'Mükemmel', cls: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25' }
      : qualityScore >= 75
      ? { label: 'İyi', cls: 'bg-sky-500/12 text-sky-300 border-sky-500/25' }
      : { label: 'Dikkat', cls: 'bg-amber-500/12 text-amber-300 border-amber-500/25' };

  return (
    <div className="space-y-3">
      {/* Compact Metadata Strip */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono ${engineInfo.badgeClass}`}>
          <Cpu className="w-3 h-3" />
          <span>{engineInfo.modelLabel}</span>
        </span>
        {context.detectedEncoding && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/[0.07] text-slate-300 font-mono">
            <Globe className="w-3 h-3 text-slate-400" />
            <span>{context.detectedEncoding}</span>
          </span>
        )}
        {context.activeSheetName && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/[0.07] text-slate-300 font-mono">
            <Layers className="w-3 h-3 text-slate-400" />
            <span>{context.activeSheetName}</span>
          </span>
        )}
        {context.isSummarizedForLLM && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300 font-mono">
            Token Özetleyici Aktif
          </span>
        )}
      </div>

      {/* 3-Column Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="surface-card rounded-2xl p-5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <Rows className="w-3.5 h-3.5 text-sky-400" /> Veri Hacmi
            </span>
            <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
              {context.rowCount.toLocaleString('tr-TR')}
            </div>
            <span className="text-[11px] text-slate-500 font-mono tabular-nums">
              {totalCells.toLocaleString('tr-TR')} toplam hücre
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-400 px-2.5 py-1 rounded-md bg-[#0B0E15] border border-white/[0.07]">
            {context.filename.length > 18 ? `${context.filename.slice(0, 16)}…` : context.filename}
          </span>
        </div>

        <div className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <Columns className="w-3.5 h-3.5 text-emerald-400" /> Sütun Yapısı
            </span>
            <span className="text-sm font-bold font-mono text-white tabular-nums">
              {context.columnCount}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#0B0E15] overflow-hidden flex">
            <div
              className="h-full bg-sky-500"
              style={{ width: `${(numericCount / (context.columnCount || 1)) * 100}%` }}
            />
            <div
              className="h-full bg-emerald-500"
              style={{ width: `${(categoricalCount / (context.columnCount || 1)) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono tabular-nums">
            <span className="text-sky-300">{numericCount} Sayısal</span>
            <span className="text-emerald-300">{categoricalCount} Kategorik</span>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Kalite Skoru
            </span>
            <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
              %{qualityScore}
            </div>
            <span className="text-[11px] text-slate-500 font-mono tabular-nums">
              %{nullPercentage} eksik hücre
            </span>
          </div>
          <span className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${qualityBadge.cls}`}>
            {qualityBadge.label}
          </span>
        </div>
      </div>
    </div>
  );
};
