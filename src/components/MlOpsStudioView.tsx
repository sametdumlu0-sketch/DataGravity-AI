import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Copy, Check, RefreshCw, Play, AlertCircle } from 'lucide-react';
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
    'Değeri ortalamanın üstünde olan kayıtları getir ve en yüksekten sırala'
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
        {/* 01 Python Code Generator */}
        <div className="surface-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#146C43] font-semibold block">
                  01 · PYTHON &amp; SCIKIT-LEARN
                </span>
                <h3 className="font-display text-lg font-bold text-[#16171B] mt-0.5">
                  Python Betik Üretici
                </h3>
                <p className="text-xs text-[#5F6570]">
                  Çalıştırılabilir Pandas, Seaborn ve ML analiz betiği.
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono flex-shrink-0 ${engineInfo.badgeClass}`}
              >
                {engineInfo.shortName}
              </span>
            </div>

            <textarea
              rows={3}
              value={pythonTask}
              onChange={(e) => setPythonTask(e.target.value)}
              className="w-full bg-[#FAF6EA] border border-[#E6E2D8] rounded-2xl p-3.5 text-xs text-[#16171B] focus:outline-none focus:border-[#146C43]"
            />

            <div>
              <button
                type="button"
                onClick={handleGeneratePython}
                disabled={isPythonLoading}
                className="px-5 py-2.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] disabled:opacity-50 text-[#FFF9EC] font-semibold text-xs transition inline-flex items-center gap-2"
              >
                {isPythonLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FDC70C]" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current text-[#FDC70C]" />
                )}
                <span>{isPythonLoading ? 'Üretiliyor...' : 'Python Kodu Oluştur'}</span>
              </button>
            </div>

            {pythonError && (
              <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{pythonError}</span>
              </div>
            )}

            {pythonCodeOutput && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#146C43]">
                    Üretilen Betik
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(pythonCodeOutput, 'python')}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FAF6EA] hover:bg-[#F2ECDC] border border-[#E6E2D8] text-[#16171B] text-[11px]"
                  >
                    {copiedPython ? (
                      <Check className="w-3 h-3 text-[#146C43]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedPython ? 'Kopyalandı' : 'Kopyala'}</span>
                  </button>
                </div>
                <div className="bg-[#16171B] border border-[#262830] rounded-2xl p-4 max-h-96 overflow-y-auto editorial-prose-dark">
                  <ReactMarkdown>{pythonCodeOutput}</ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 02 SQL Generator */}
        <div className="surface-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B84308] font-semibold block">
                  02 · DOĞAL DİLDEN SQL
                </span>
                <h3 className="font-display text-lg font-bold text-[#16171B] mt-0.5">
                  ANSI SQL Sorgu Üretici
                </h3>
                <p className="text-xs text-[#5F6570]">
                  PostgreSQL ve MySQL uyumlu sorgular oluşturun.
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono flex-shrink-0 ${engineInfo.badgeClass}`}
              >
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
              className="w-full bg-[#FAF6EA] border border-[#E6E2D8] rounded-full px-4 py-2.5 text-xs text-[#16171B] focus:outline-none focus:border-[#F0651A]"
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
                  className="px-3 py-1 rounded-full bg-[#FAF6EA] hover:bg-[#FDF3D2] border border-[#E6E2D8] text-[#16171B] text-[11px] transition"
                >
                  {q}
                </button>
              ))}
            </div>

            <div>
              <button
                type="button"
                onClick={() => handleGenerateSql()}
                disabled={isSqlLoading}
                className="px-5 py-2.5 rounded-full border border-[#146C43] text-[#146C43] hover:bg-[#146C43] hover:text-white disabled:opacity-50 font-semibold text-xs transition inline-flex items-center gap-2"
              >
                {isSqlLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{isSqlLoading ? 'Üretiliyor...' : 'SQL Sorgusu Üret'}</span>
              </button>
            </div>

            {sqlError && (
              <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{sqlError}</span>
              </div>
            )}

            {sqlCodeOutput && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#B84308]">
                    Üretilen SQL Sorgusu
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(sqlCodeOutput, 'sql')}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FAF6EA] hover:bg-[#F2ECDC] border border-[#E6E2D8] text-[#16171B] text-[11px]"
                  >
                    {copiedSql ? (
                      <Check className="w-3 h-3 text-[#146C43]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedSql ? 'Kopyalandı' : 'Kopyala'}</span>
                  </button>
                </div>
                <div className="bg-[#16171B] border border-[#262830] rounded-2xl p-4 max-h-96 overflow-y-auto editorial-prose-dark">
                  <ReactMarkdown>{sqlCodeOutput}</ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 03 ML Model Deployer Workbench */}
      <MlModelApiDeployer context={context} aiConfig={aiConfig} />
    </div>
  );
};
