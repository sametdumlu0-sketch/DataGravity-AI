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
  PieChart as PieIcon,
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

const COLORS = ['#146C43', '#F0651A', '#FDC70C', '#16171B', '#2E8B63', '#D97706', '#5F6570', '#B84308'];

const tooltipStyle = {
  backgroundColor: '#16171B',
  borderColor: '#2C2F38',
  borderRadius: '10px',
  color: '#FFF9EC',
  fontSize: '12px',
  fontFamily: 'IBM Plex Mono, monospace',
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

  const defaultCategoricalCol =
    context.categoricalStats.find((s) => s.unique >= 2 && s.unique <= 15)?.columnName ||
    categoricalCols[0] ||
    '';
  const [selectedCategoryCol, setSelectedCategoryCol] = useState(defaultCategoricalCol);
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

  const currentCategoryStat = context.categoricalStats.find(
    (s) => s.columnName === selectedCategoryCol
  );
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
    const mainColor = '#146C43';

    if (activeType === 'line') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rec.data} margin={{ top: 10, right: 12, left: -10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
            <XAxis dataKey="name" stroke="#5F6570" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
            <YAxis stroke="#5F6570" tick={{ fontSize: 10 }} />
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
                <stop offset="5%" stopColor="#146C43" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#146C43" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
            <XAxis dataKey="name" stroke="#5F6570" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
            <YAxis stroke="#5F6570" tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="value" stroke="#146C43" fill={`url(#${gradId})`} />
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
            <Legend wrapperStyle={{ fontSize: '11px', color: '#5F6570' }} />
          </PieChart>
        </ResponsiveContainer>
      );
    }

    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rec.data} margin={{ top: 10, right: 12, left: -10, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
          <XAxis dataKey="name" stroke="#5F6570" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
          <YAxis stroke="#5F6570" tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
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
      {/* AI Chart Recommender Header */}
      <div className="surface-card rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#146C43] font-semibold">
              GÖRSEL KEŞİF · AI GRAFİK ASİSTANI
            </span>
            <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${engineInfo.badgeClass}`}>
              {engineInfo.modelLabel}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#16171B] tracking-tight">
            Verinizi anında görselleştirin
          </h2>
          <p className="text-xs text-[#5F6570]">
            En açıklayıcı çubuk, çizgi, alan ve halka grafiklerini otomatik oluşturun ve türlerini canlı değiştirin.
          </p>
        </div>

        <button
          type="button"
          onClick={handleFetchAiRecommendations}
          disabled={isAiLoading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] disabled:opacity-50 text-[#FFF9EC] font-semibold text-xs transition whitespace-nowrap"
        >
          {isAiLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FDC70C]" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-[#FDC70C]" />
          )}
          <span>{isAiLoading ? 'Hazırlanıyor...' : 'Grafik Önerilerini Getir'}</span>
        </button>
      </div>

      {aiError && (
        <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      {aiRecommendations.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {aiRecommendations.map((rec) => {
            const activeType = typeOverrides[rec.id] || rec.type || 'bar';
            return (
              <div key={rec.id} className="surface-card rounded-2xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#16171B]">{rec.title}</h3>
                    <p className="text-xs text-[#5F6570] mt-0.5">{rec.description}</p>
                  </div>
                  <div className="flex items-center gap-0.5 bg-[#FAF6EA] p-1 rounded-full border border-[#E6E2D8]">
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
                        className={`p-1.5 rounded-full transition ${
                          activeType === t
                            ? 'bg-[#16171B] text-[#FFF9EC]'
                            : 'text-[#5F6570] hover:text-[#16171B]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>

                {rec.reasoning && (
                  <div className="p-3 rounded-xl bg-[#FDF3D2]/65 border border-[#F3D878] text-[11px] text-[#5F4B08] flex items-start gap-2">
                    <Lightbulb className="w-3.5 h-3.5 text-[#B88600] flex-shrink-0 mt-0.5" />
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
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#B84308] block">
                  DAĞILIM
                </span>
                <h3 className="font-display text-base font-bold text-[#16171B]">
                  Kategorik Dağılım
                </h3>
              </div>
              <select
                value={selectedCategoryCol}
                onChange={(e) => setSelectedCategoryCol(e.target.value)}
                className="bg-[#FAF6EA] border border-[#E6E2D8] text-[#16171B] text-xs rounded-full px-3.5 py-1.5 focus:outline-none focus:border-[#146C43]"
              >
                {categoricalCols.map((col) => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -15, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
                  <XAxis dataKey="name" stroke="#5F6570" tick={{ fontSize: 10 }} angle={-18} textAnchor="end" />
                  <YAxis stroke="#5F6570" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="sayi" radius={[6, 6, 0, 0]}>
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
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#146C43] block">
                  FREKANS
                </span>
                <h3 className="font-display text-base font-bold text-[#16171B]">
                  Sayısal Histogram
                </h3>
              </div>
              <select
                value={selectedNumericCol}
                onChange={(e) => setSelectedNumericCol(e.target.value)}
                className="bg-[#FAF6EA] border border-[#E6E2D8] text-[#16171B] text-xs rounded-full px-3.5 py-1.5 focus:outline-none focus:border-[#146C43]"
              >
                {numericCols.map((col) => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={numericBinsData} margin={{ top: 10, right: 10, left: -15, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
                  <XAxis dataKey="binLabel" stroke="#5F6570" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#5F6570" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#146C43" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {numericCols.length > 0 && (
        <div className="surface-card rounded-2xl p-6 space-y-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#7D5E00] block">
              MERKEZİ EĞİLİM
            </span>
            <h3 className="font-display text-base font-bold text-[#16171B]">
              Ortalama vs Medyan Karşılaştırması
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={numericComparisonData} margin={{ top: 10, right: 16, left: 0, bottom: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" />
                <XAxis dataKey="column" stroke="#5F6570" tick={{ fontSize: 10 }} />
                <YAxis stroke="#5F6570" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#5F6570' }} />
                <Bar dataKey="Ortalama" fill="#F0651A" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Medyan" fill="#146C43" radius={[5, 5, 0, 0]} />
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
