import React from 'react';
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
      ? { label: 'MÜKEMMEL', cls: 'bg-[#E7F5EC] text-[#146C43]' }
      : qualityScore >= 75
      ? { label: 'İYİ', cls: 'bg-[#FDF3D2] text-[#7D5E00]' }
      : { label: 'DİKKAT', cls: 'bg-[#FCE6D9] text-[#B84308]' };

  return (
    <div className="space-y-4">
      {/* Compact Metadata Pills */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-mono font-medium ${engineInfo.badgeClass}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${engineInfo.dotClass}`} />
          <span>{engineInfo.modelLabel}</span>
        </span>
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#E6E2D8] text-[#16171B] font-mono">
          {context.filename}
        </span>
        {context.detectedEncoding && (
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-[#5F6570] font-mono">
            {context.detectedEncoding}
          </span>
        )}
        {context.activeSheetName && (
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-[#5F6570] font-mono">
            Sayfa: {context.activeSheetName}
          </span>
        )}
        {context.isSummarizedForLLM && (
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FDF3D2] border border-[#F3D878] text-[#7D5E00] font-mono">
            Token Özetleyici Aktif
          </span>
        )}
      </div>

      {/* DataAIT-Inspired KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-3">
          <span className="inline-block w-fit px-2.5 py-0.5 rounded-full bg-[#FDF3D2] text-[#7D5E00] text-[10px] font-mono uppercase tracking-wider font-semibold">
            VERİ HACMİ
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-4xl font-bold text-[#16171B] tabular-nums tracking-tight">
              {context.rowCount.toLocaleString('tr-TR')}
            </span>
            <span className="text-xs font-mono text-[#5F6570] tabular-nums">
              {totalCells.toLocaleString('tr-TR')} hücre
            </span>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-3">
          <span className="inline-block w-fit px-2.5 py-0.5 rounded-full bg-[#FCE6D9] text-[#B84308] text-[10px] font-mono uppercase tracking-wider font-semibold">
            SÜTUN YAPISI
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-4xl font-bold text-[#16171B] tabular-nums tracking-tight">
              {context.columnCount}
            </span>
            <span className="text-xs font-mono text-[#5F6570] tabular-nums">
              {numericCount} sayısal · {categoricalCount} kategorik
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#FAF6EA] overflow-hidden flex">
            <div
              className="h-full bg-[#FDC70C]"
              style={{ width: `${(numericCount / (context.columnCount || 1)) * 100}%` }}
            />
            <div
              className="h-full bg-[#146C43]"
              style={{ width: `${(categoricalCount / (context.columnCount || 1)) * 100}%` }}
            />
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E7F5EC] text-[#146C43] text-[10px] font-mono uppercase tracking-wider font-semibold">
              KALİTE SKORU
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold ${qualityBadge.cls}`}
            >
              {qualityBadge.label}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-4xl font-bold text-[#16171B] tabular-nums tracking-tight">
              %{qualityScore}
            </span>
            <span className="text-xs font-mono text-[#5F6570] tabular-nums">
              %{nullPercentage} eksik hücre
            </span>
          </div>
        </div>
      </div>

      <div className="tri-divider rounded-full opacity-70" />
    </div>
  );
};
