import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from 'recharts';
import {
  BarChart3,
  PieChart as PieIcon,
  Sliders,
  TrendingUp,
  Sparkles,
  RefreshCw,
  Lightbulb,
  BarChart2,
  LineChart as LineIcon,
  Activity,
  AlertCircle,
} from 'lucide-react';
import {
  AiRuntimeConfig,
  DatasetAnalysisContext,
  AIChartRecommendation,
  ChartType,
} from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';
import { CorrelationHeatmap } from './CorrelationHeatmap';
import { ThreeDDataUniverseView } from './ThreeDDataUniverseView';
import { KnowledgeGraphView } from './KnowledgeGraphView';

interface DataVisualizerViewProps {
  context: DatasetAnalysisContext;
  allDatasets: DatasetAnalysisContext[];
  onAddDatasets: (datasets: DatasetAnalysisContext[]) => void;
  aiConfig: AiRuntimeConfig;
  onAskQuestion: (question: string) => void;
}

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#38bdf8', '#f43f5e', '#14b8a6', '#eab308', '#64748b'];

const tooltipStyle = {
  backgroundColor: '#11151E',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '8px',
  color: '#f1f5f9',
  fontSize: '12px',
};

export const DataVisualizerView: React.FC<DataVisualizerViewProps> = ({
  context,
  allDatasets,
  onAddDatasets,
  aiConfig,
  onAskQuestion,
}) => {
  const categoricalCols = context.categoricalStats.map((s) => s.columnName);
  const numericCols = context.numericStats.map((s) => s.columnName);

  const [selectedCategoryCol, setSelectedCategoryCol] = useState(categoricalCols[0] || '');
  const [selectedNumericCol, setSelectedNumericCol] = useState(numericCols[0] || '');

  const [aiRecommendations, setAiRecommendations] = useState<AIChartRecommendation[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [typeOverrides, setTypeOverrides] = useState<Record<string, ChartType>>({});

  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  const handleFetchAiRecommendations = async () => {
    setIsAiLoading(true);
    setAiError(null);
    try {
      const data = await aiFetch<{ recommendations: AIChartRecommendation[] }>(
        '/api/recommend-charts',
        {
          dataContext: context.contextMarkdown,
          allData: context.allData,
          filename: context.filename,
        },
        aiConfig
      );
      if (Array.isArray(data.recommendations) && data.recommendations.length > 0) {
        setAiRecommendations(data.recommendations);
      } else {
        throw new Error('Geçerli grafik önerisi alınamadı.');
      }
    } catch (err: any) {
      setAiError(err.message || 'Grafik önerileri alınamadı.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const currentCategoryStat = context.categoricalStats.find((s) => s.columnName === selectedCategoryCol);
  const categoryChartData =
    currentCategoryStat?.topCategories.map((c) => ({ name: c.value, sayi: c.count })) || [];

  const numericComparisonData = context.numericStats.slice(0, 10).map((s) => ({
    column: s.columnName.length > 14 ? `${s.columnName.slice(0, 12)}…` : s.columnName,
    Ortalama: s.mean,
    Medyan: s.median,
  }));

  let numericBinsData: { binLabel: string; count: number }[] = [];
  if (selectedNumericCol && context.allData.length > 0) {
    const rawVals = context.allData
      .map((r) => Number(String(r[selectedNumericCol] ?? '').replace(',', '.')))
      .filter((n) => !isNaN(n));
    if (rawVals.length > 0) {
      const min = Math.min(...rawVals);
      const max = Math.max(...rawVals);
      const binCount = 6;
      const step = (max - min) / binCount || 1;
      const bins = Array(binCount).fill(0);
      rawVals.forEach((val) => {
        let idx = Math.floor((val - min) / step);
        if (idx >= binCount) idx = binCount - 1;
        bins[idx]++;
      });
      numericBinsData = bins.map((c, i) => ({
        binLabel: `${Math.round(min + i * step)}-${Math.round(min + (i + 1) * step)}`,
        count: c,
      }));
    }
  }

  const renderRecChart = (rec: AIChartRecommendation) => {
    const activeType = typeOverrides[rec.id] || rec.type || 'bar';
    const mainColor = rec.color || '#0ea5e9';

    if (activeType === 'line') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rec.data} margin={{ top: 10, right: 12, left: -10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
            <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line type="monotone" dataKey="value" stroke={mainColor} strokeWidth={2.5} dot={{ r: 3.5, fill: mainColor }} />
          </LineChart>
        </ResponsiveContainer>
      );
    }

    if (activeType === 'area') {
      const gradId = `grad-${rec.id}`;
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rec.data} margin={{ top: 10, right: 12, left: -10, bottom: 20 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={mainColor} stopOpacity={0.5} />
                <stop offset="95%" stopColor={mainColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
            <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="value" stroke={mainColor} fill={`url(#${gradId})`} />
          </AreaChart>
        </ResponsiveContainer>
      );
    }

    if (activeType === 'pie') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rec.data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={78}
              innerRadius={40}
              paddingAngle={3}
            >
              {rec.data.map((_, index) => (
                <Cell key={index} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
          </PieChart>
        </ResponsiveContainer>
      );
    }

    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rec.data} margin={{ top: 10, right: 12, left: -10, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
          <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="value" radius={[5, 5, 0, 0]}>
            {rec.data.map((_, index) => (
              <Cell key={index} fill={COLORS[index % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  };

  return (
    <div className="space-y-6">
      {/* AI Chart Recommender Banner */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-white">AI Grafik Asistanı</h2>
            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${engineInfo.badgeClass}`}>
              {engineInfo.modelLabel}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            En açıklayıcı çubuk, çizgi, alan ve halka grafiklerini otomatik oluşturun ve türlerini canlı değiştirin.
          </p>
        </div>

        <button
          type="button"
          onClick={handleFetchAiRecommendations}
          disabled={isAiLoading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] font-bold text-xs transition whitespace-nowrap"
        >
          {isAiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{isAiLoading ? 'Hazırlanıyor...' : 'Grafik Önerilerini Getir'}</span>
        </button>
      </div>

      {aiError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      {aiRecommendations.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {aiRecommendations.map((rec) => {
            const activeType = typeOverrides[rec.id] || rec.type || 'bar';
            return (
              <div key={rec.id} className="surface-card rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">{rec.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{rec.description}</p>
                  </div>
                  <div className="flex items-center gap-0.5 bg-[#0B0E15] p-0.5 rounded-lg border border-white/[0.07]">
                    {([
                      ['bar', BarChart2, 'Çubuk'],
                      ['line', LineIcon, 'Çizgi'],
                      ['area', Activity, 'Alan'],
                      ['pie', PieIcon, 'Pasta'],
                    ] as const).map(([t, Icon, title]) => (
                      <button
                        key={t}
                        type="button"
                        title={title}
                        onClick={() => setTypeOverrides((p) => ({ ...p, [rec.id]: t }))}
                        className={`p-1.5 rounded-md transition ${
                          activeType === t ? 'bg-sky-500/20 text-sky-300' : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>

                {rec.reasoning && (
                  <div className="p-2.5 rounded-lg bg-[#0B0E15] border border-white/[0.06] text-[11px] text-slate-300 flex items-start gap-2">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <span>{rec.reasoning}</span>
                  </div>
                )}

                <div className="h-60 w-full">{renderRecChart(rec)}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Client-side Instant Correlation Heatmap */}
      <CorrelationHeatmap context={context} onAskAboutCorrelation={onAskQuestion} />

      {/* Manual Exploration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {categoricalCols.length > 0 && (
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-bold text-slate-100">Kategorik Dağılım</h3>
              </div>
              <select
                value={selectedCategoryCol}
                onChange={(e) => setSelectedCategoryCol(e.target.value)}
                className="bg-[#0B0E15] border border-white/10 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
              >
                {categoricalCols.map((col) => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -15, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-18} textAnchor="end" />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="sayi" radius={[5, 5, 0, 0]}>
                    {categoryChartData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {numericCols.length > 0 && (
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100">Sayısal Histogram</h3>
              </div>
              <select
                value={selectedNumericCol}
                onChange={(e) => setSelectedNumericCol(e.target.value)}
                className="bg-[#0B0E15] border border-white/10 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-emerald-500"
              >
                {numericCols.map((col) => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={numericBinsData} margin={{ top: 10, right: 10, left: -15, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="binLabel" stroke="#64748b" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#10b981" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {numericCols.length > 0 && (
        <div className="surface-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold text-slate-100">Ortalama vs Medyan Karşılaştırması</h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={numericComparisonData} margin={{ top: 10, right: 16, left: 0, bottom: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="column" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                <Bar dataKey="Ortalama" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Medyan" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3D WebGL Data Universe */}
      <ThreeDDataUniverseView context={context} />

      {/* Multi-Dataset Semantic Knowledge Graph */}
      <KnowledgeGraphView
        context={context}
        allDatasets={allDatasets}
        onAddDatasets={onAddDatasets}
        aiConfig={aiConfig}
      />
    </div>
  );
};
