import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Terminal, Database, Copy, Check, RefreshCw, Play, AlertCircle } from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext } from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';
import { MlModelApiDeployer } from './MlModelApiDeployer';

interface MlOpsStudioViewProps {
  context: DatasetAnalysisContext;
  aiConfig: AiRuntimeConfig;
}

export const MlOpsStudioView: React.FC<MlOpsStudioViewProps> = ({ context, aiConfig }) => {
  const [pythonTask, setPythonTask] = useState(
    'Veri temizleme, korelasyon görselleştirmesi ve RandomForest model eğitimi'
  );
  const [pythonCodeOutput, setPythonCodeOutput] = useState<string | null>(null);
  const [isPythonLoading, setIsPythonLoading] = useState(false);
  const [pythonError, setPythonError] = useState<string | null>(null);
  const [copiedPython, setCopiedPython] = useState(false);

  const [sqlQueryInput, setSqlQueryInput] = useState(
    "Değeri ortalamanın üstünde olan kayıtları getir ve en yüksekten sırala"
  );
  const [sqlCodeOutput, setSqlCodeOutput] = useState<string | null>(null);
  const [isSqlLoading, setIsSqlLoading] = useState(false);
  const [sqlError, setSqlError] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  const handleGeneratePython = async () => {
    setIsPythonLoading(true);
    setPythonError(null);
    setPythonCodeOutput(null);
    try {
      const data = await aiFetch<{ code: string }>(
        '/api/generate-python',
        {
          dataContext: context.contextMarkdown,
          allData: context.allData,
          filename: context.filename,
          taskDescription: pythonTask,
        },
        aiConfig
      );
      setPythonCodeOutput(data.code);
    } catch (err: any) {
      setPythonError(err.message || 'Python kodu üretilemedi.');
    } finally {
      setIsPythonLoading(false);
    }
  };

  const handleGenerateSql = async (override?: string) => {
    const q = (override ?? sqlQueryInput).trim();
    if (!q) return;
    setIsSqlLoading(true);
    setSqlError(null);
    setSqlCodeOutput(null);
    try {
      const data = await aiFetch<{ sql: string }>(
        '/api/generate-sql',
        {
          dataContext: context.contextMarkdown,
          allData: context.allData,
          filename: context.filename,
          query: q,
        },
        aiConfig
      );
      setSqlCodeOutput(data.sql);
    } catch (err: any) {
      setSqlError(err.message || 'SQL sorgusu üretilemedi.');
    } finally {
      setIsSqlLoading(false);
    }
  };

  const copyText = (text: string, type: 'python' | 'sql') => {
    navigator.clipboard.writeText(text);
    if (type === 'python') {
      setCopiedPython(true);
      setTimeout(() => setCopiedPython(false), 2000);
    } else {
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Python Code Generator */}
        <div className="surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400">
                <Terminal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Python & Scikit-Learn Üretici</h3>
                <p className="text-xs text-slate-400">Çalıştırılabilir Pandas, Seaborn ve ML betiği</p>
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${engineInfo.badgeClass}`}>
              {engineInfo.shortName}
            </span>
          </div>

          <textarea
            rows={3}
            value={pythonTask}
            onChange={(e) => setPythonTask(e.target.value)}
            className="w-full bg-[#0B0E15] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          />

          <button
            type="button"
            onClick={handleGeneratePython}
            disabled={isPythonLoading}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs transition flex items-center justify-center gap-2"
          >
            {isPythonLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPythonLoading ? 'Üretiliyor...' : 'Python Kodu Oluştur'}</span>
          </button>

          {pythonError && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{pythonError}</span>
            </div>
          )}

          {pythonCodeOutput && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-400">Üretilen Betik</span>
                <button
                  type="button"
                  onClick={() => copyText(pythonCodeOutput, 'python')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-[11px]"
                >
                  {copiedPython ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedPython ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              </div>
              <div className="bg-[#0B0E15] border border-white/[0.08] rounded-xl p-4 max-h-96 overflow-y-auto prose prose-invert prose-xs max-w-none text-xs">
                <ReactMarkdown>{pythonCodeOutput}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        {/* SQL Generator */}
        <div className="surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Doğal Dilden SQL Üretici</h3>
                <p className="text-xs text-slate-400">PostgreSQL / MySQL uyumlu ANSI SQL</p>
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${engineInfo.badgeClass}`}>
              {engineInfo.shortName}
            </span>
          </div>

          <input
            type="text"
            value={sqlQueryInput}
            onChange={(e) => setSqlQueryInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleGenerateSql();
            }}
            placeholder="Örn: Kategori bazında ortalama değerleri hesapla"
            className="w-full bg-[#0B0E15] border border-white/10 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
          />

          <div className="flex flex-wrap gap-1.5">
            {[
              'İlk 5 yüksek değerli kaydı getir',
              'Kategori bazında ortalama değerleri hesapla',
              '1000 üstündeki kayıtları filtrele',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setSqlQueryInput(q);
                  handleGenerateSql(q);
                }}
                className="px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-slate-300 text-[11px] transition"
              >
                {q}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleGenerateSql()}
            disabled={isSqlLoading}
            className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] font-bold text-xs transition flex items-center justify-center gap-2"
          >
            {isSqlLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isSqlLoading ? 'Üretiliyor...' : 'SQL Sorgusu Üret'}</span>
          </button>

          {sqlError && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{sqlError}</span>
            </div>
          )}

          {sqlCodeOutput && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-400">Üretilen SQL Sorgusu</span>
                <button
                  type="button"
                  onClick={() => copyText(sqlCodeOutput, 'sql')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-[11px]"
                >
                  {copiedSql ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedSql ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              </div>
              <div className="bg-[#0B0E15] border border-white/[0.08] rounded-xl p-4 max-h-96 overflow-y-auto prose prose-invert prose-xs max-w-none text-xs">
                <ReactMarkdown>{sqlCodeOutput}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ML Model Deployer Workbench */}
      <MlModelApiDeployer context={context} aiConfig={aiConfig} />
    </div>
  );
};
