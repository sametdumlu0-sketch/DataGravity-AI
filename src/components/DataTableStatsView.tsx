import React, { useState, useEffect } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Sparkles,
  RefreshCw,
  Wand2,
  RotateCcw,
  Undo2,
  CheckCircle2,
  AlertCircle,
  FlaskConical,
  Plus,
  Download,
} from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext } from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';
import { downloadCSVFile, downloadJSONFile } from '../utils/exportUtils';
import { DataDoctorView } from './DataDoctorView';

interface DataTableStatsViewProps {
  context: DatasetAnalysisContext;
  aiConfig: AiRuntimeConfig;
}

const UNSAFE_CODE_PATTERN =
  /\b(window|document|fetch|XMLHttpRequest|WebSocket|eval|Function|localStorage|sessionStorage|cookie|process|require|import|globalThis)\b/;

export const DataTableStatsView: React.FC<DataTableStatsViewProps> = ({ context, aiConfig }) => {
  const [activeSubTab, setActiveSubTab] = useState<'preview' | 'describe' | 'synthetic'>('preview');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [dataRows, setDataRows] = useState<Record<string, any>[]>(context.allData);
  const [transformHistory, setTransformHistory] = useState<Record<string, any>[][]>([]);
  const [transformCommand, setTransformCommand] = useState('');
  const [isTransforming, setIsTransforming] = useState(false);
  const [transformSuccess, setTransformSuccess] = useState<string | null>(null);
  const [transformError, setTransformError] = useState<string | null>(null);
  const [lastJsCode, setLastJsCode] = useState<string | null>(null);

  const [syntheticTargetCount, setSyntheticTargetCount] = useState(100);
  const [isSyntheticLoading, setIsSyntheticLoading] = useState(false);
  const [syntheticRows, setSyntheticRows] = useState<Record<string, any>[] | null>(null);
  const [syntheticSuccessMsg, setSyntheticSuccessMsg] = useState<string | null>(null);
  const [syntheticErrorMsg, setSyntheticErrorMsg] = useState<string | null>(null);

  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  useEffect(() => {
    setDataRows(context.allData);
    setTransformHistory([]);
    setTransformSuccess(null);
    setTransformError(null);
    setLastJsCode(null);
    setCurrentPage(1);
  }, [context.filename, context.allData]);

  const allColumns = context.columns.map((c) => c.name);

  const handleTransformData = async (presetCmd?: string) => {
    const cmd = (presetCmd ?? transformCommand).trim();
    if (!cmd) return;
    setIsTransforming(true);
    setTransformError(null);
    setTransformSuccess(null);

    try {
      const data = await aiFetch<{ jsFunctionCode: string; explanation?: string }>(
        '/api/transform-data',
        {
          command: cmd,
          dataContext: context.contextMarkdown,
          sampleRows: dataRows.slice(0, 5),
          allData: dataRows,
          columns: context.columns,
          filename: context.filename,
        },
        aiConfig
      );

      if (!data.jsFunctionCode || typeof data.jsFunctionCode !== 'string') {
        throw new Error('Geçerli bir dönüştürme kodu üretilemedi.');
      }
      if (UNSAFE_CODE_PATTERN.test(data.jsFunctionCode)) {
        throw new Error('Güvenlik kontrolü: Üretilen kod izin verilmeyen bir ifade içeriyor.');
      }

      setLastJsCode(data.jsFunctionCode);
      // Deep-clone rows before executing user-triggered transform so original data is never mutated
      const clonedRows = dataRows.map((r) => ({ ...r }));
      const fn = new Function('rows', `'use strict'; ${data.jsFunctionCode}`);
      const transformed = fn(clonedRows);
      if (!Array.isArray(transformed)) {
        throw new Error('Dönüştürme sonucu geçerli bir satır dizisi döndürmedi.');
      }

      setTransformHistory((prev) => [...prev, dataRows]);
      const diff = transformed.length - dataRows.length;
      setDataRows(transformed);
      setCurrentPage(1);
      setTransformSuccess(
        `${data.explanation || 'Tablo güncellendi.'}${
          diff !== 0 ? ` (${dataRows.length} → ${transformed.length} satır)` : ` (${transformed.length} satır)`
        }`
      );
    } catch (err: any) {
      setTransformError(err.message || 'Veri dönüştürme hatası.');
    } finally {
      setIsTransforming(false);
    }
  };

  const handleGenerateSynthetic = async () => {
    setIsSyntheticLoading(true);
    setSyntheticErrorMsg(null);
    setSyntheticSuccessMsg(null);
    setSyntheticRows(null);
    try {
      const data = await aiFetch<{ syntheticRows: Record<string, any>[] }>(
        '/api/generate-synthetic-data',
        {
          dataContext: context.contextMarkdown,
          count: syntheticTargetCount,
          columns: context.columns,
          sampleRows: dataRows.slice(0, 5),
          allData: dataRows,
          filename: context.filename,
        },
        aiConfig
      );
      if (Array.isArray(data.syntheticRows) && data.syntheticRows.length > 0) {
        setSyntheticRows(data.syntheticRows);
        setSyntheticSuccessMsg(`${data.syntheticRows.length} adet sentetik kayıt üretildi.`);
      } else {
        throw new Error('Sentetik satır üretilemedi.');
      }
    } catch (err: any) {
      setSyntheticErrorMsg(err.message || 'Sentetik veri üretilemedi.');
    } finally {
      setIsSyntheticLoading(false);
    }
  };

  const filteredData = dataRows.filter((row) => {
    if (!searchTerm.trim()) return true;
    const t = searchTerm.toLowerCase();
    return allColumns.some((col) => {
      const val = row[col];
      return val !== null && val !== undefined && String(val).toLowerCase().includes(t);
    });
  });

  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortColumn) return 0;
    const va = a[sortColumn];
    const vb = b[sortColumn];
    if (va === vb) return 0;
    if (va === null || va === undefined) return 1;
    if (vb === null || vb === undefined) return -1;
    const cmp =
      typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), 'tr');
    return sortDirection === 'asc' ? cmp : -cmp;
  });

  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const paginatedData = sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (colName: string) => {
    if (sortColumn === colName) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else {
        setSortColumn(null);
        setSortDirection('asc');
      }
    } else {
      setSortColumn(colName);
      setSortDirection('asc');
    }
  };

  return (
    <div className="space-y-6">
      <DataDoctorView
        context={context}
        currentRows={dataRows}
        aiConfig={aiConfig}
        onApplyCleanedData={(cleanedRows, summary) => {
          setTransformHistory((prev) => [...prev, dataRows]);
          setDataRows(cleanedRows);
          setTransformSuccess(`Veri Doktoru uygulandı: ${summary}`);
        }}
      />

      {/* Sub-navigation */}
      <div className="surface-card rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['preview', `Veri Tablosu (${dataRows.length})`],
            ['describe', 'İstatistik Özet (describe)'],
            ['synthetic', 'Sentetik Veri Üretici'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveSubTab(key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                activeSubTab === key
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent hover:bg-white/[0.04]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeSubTab === 'preview' && (
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tabloda ara..."
                className="w-full bg-[#0B0E15] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={() => downloadCSVFile(sortedData, `${context.filename.replace(/\.[^.]+$/, '')}_export.csv`)}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] text-xs font-mono text-slate-200 flex items-center gap-1"
              title="Mevcut tabloyu CSV indir"
            >
              <Download className="w-3 h-3" /> CSV
            </button>
            <button
              type="button"
              onClick={() => downloadJSONFile(sortedData, `${context.filename.replace(/\.[^.]+$/, '')}_export.json`)}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] text-xs font-mono text-slate-200 flex items-center gap-1"
              title="Mevcut tabloyu JSON indir"
            >
              <Download className="w-3 h-3" /> JSON
            </button>
          </div>
        )}
      </div>

      {/* Preview + NL Transformer */}
      {activeSubTab === 'preview' && (
        <div className="space-y-4">
          <div className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-bold text-slate-100">Doğal Dille Veri Düzenleyici</h3>
                <span className={`px-2 py-0.5 rounded border text-[10px] font-mono ${engineInfo.badgeClass}`}>
                  {engineInfo.shortName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {transformHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const prev = transformHistory[transformHistory.length - 1];
                      setDataRows(prev);
                      setTransformHistory((h) => h.slice(0, -1));
                      setTransformSuccess('Son işlem geri alındı.');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] text-xs text-slate-300"
                  >
                    <Undo2 className="w-3 h-3 text-amber-400" /> Geri Al ({transformHistory.length})
                  </button>
                )}
                {(dataRows.length !== context.allData.length || transformHistory.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDataRows(context.allData);
                      setTransformHistory([]);
                      setLastJsCode(null);
                      setTransformSuccess('Orijinal veriye dönüldü.');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] text-xs text-slate-300"
                  >
                    <RotateCcw className="w-3 h-3 text-sky-400" /> Sıfırla
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={transformCommand}
                onChange={(e) => setTransformCommand(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleTransformData()}
                placeholder='Örn: "Eksik değer içeren satırları temizle" veya "Metin sütunlarını büyük harf yap"'
                className="flex-1 bg-[#0B0E15] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => handleTransformData()}
                disabled={isTransforming || !transformCommand.trim()}
                className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] font-bold text-xs transition flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {isTransforming ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>Uygula</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Eksik (null) değer içeren satırları temizle',
                'Mükerrer satırları kaldır',
                'Metin sütunlarını büyük harfe çevir',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTransformCommand(preset);
                    handleTransformData(preset);
                  }}
                  className="px-2.5 py-1 rounded-md bg-[#0B0E15] hover:bg-white/[0.06] border border-white/[0.07] text-[11px] text-slate-300 transition"
                >
                  {preset}
                </button>
              ))}
            </div>

            {transformSuccess && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" /> {transformSuccess}
                </span>
                {lastJsCode && (
                  <code className="text-[10px] font-mono text-slate-400 truncate max-w-sm">
                    {lastJsCode}
                  </code>
                )}
              </div>
            )}

            {transformError && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {transformError}
              </div>
            )}
          </div>

          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300 border-collapse">
                <thead className="bg-[#0B0E15] text-slate-400 border-b border-white/[0.08] uppercase text-[10px] tracking-wider font-mono">
                  <tr>
                    <th className="py-3 px-3.5 w-10 text-center border-r border-white/[0.06]">#</th>
                    {context.columns.map((col) => (
                      <th
                        key={col.name}
                        onClick={() => handleSort(col.name)}
                        className="py-3 px-3.5 cursor-pointer hover:bg-white/[0.04] transition whitespace-nowrap border-r border-white/[0.05]"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span>{col.name}</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-500" />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {paginatedData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.02] transition">
                      <td className="py-2.5 px-3.5 text-center font-mono text-[11px] text-slate-500 tabular-nums border-r border-white/[0.05]">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </td>
                      {allColumns.map((col) => (
                        <td
                          key={col}
                          className="py-2.5 px-3.5 whitespace-nowrap border-r border-white/[0.04] text-slate-200 tabular-nums"
                        >
                          {row[col] !== null && row[col] !== undefined && row[col] !== '' ? (
                            String(row[col])
                          ) : (
                            <span className="text-slate-600 italic font-mono">null</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {paginatedData.length === 0 && (
                    <tr>
                      <td colSpan={allColumns.length + 1} className="py-8 text-center text-slate-500">
                        Eşleşen kayıt bulunamadı.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-white/[0.08] bg-[#0B0E15] flex items-center justify-between text-xs text-slate-400">
              <span className="tabular-nums">
                {sortedData.length} kayıttan {sortedData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, sortedData.length)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-30"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[11px] tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-30"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Describe Stats */}
      {activeSubTab === 'describe' && (
        <div className="space-y-5">
          {context.numericStats.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-100">Sayısal Sütun İstatistikleri</h3>
              <div className="overflow-x-auto rounded-lg border border-white/[0.07]">
                <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                  <thead className="bg-[#0B0E15] text-slate-400 text-[10px] uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Sütun</th>
                      <th className="py-2.5 px-3">Sayı</th>
                      <th className="py-2.5 px-3">Ort.</th>
                      <th className="py-2.5 px-3">Std</th>
                      <th className="py-2.5 px-3">Min</th>
                      <th className="py-2.5 px-3">Q1</th>
                      <th className="py-2.5 px-3">Medyan</th>
                      <th className="py-2.5 px-3">Q3</th>
                      <th className="py-2.5 px-3">Max</th>
                      <th className="py-2.5 px-3">Eksik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-[11px]">
                    {context.numericStats.map((s) => (
                      <tr key={s.columnName} className="hover:bg-white/[0.02]">
                        <td className="py-2 px-3 text-sky-300 font-semibold">{s.columnName}</td>
                        <td className="py-2 px-3 text-slate-300">{s.count}</td>
                        <td className="py-2 px-3 text-white font-bold">{s.mean}</td>
                        <td className="py-2 px-3 text-slate-400">{s.std}</td>
                        <td className="py-2 px-3 text-rose-300">{s.min}</td>
                        <td className="py-2 px-3 text-slate-400">{s.q25}</td>
                        <td className="py-2 px-3 text-emerald-300">{s.median}</td>
                        <td className="py-2 px-3 text-slate-400">{s.q75}</td>
                        <td className="py-2 px-3 text-sky-300">{s.max}</td>
                        <td className="py-2 px-3 text-amber-300">{s.nullCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {context.categoricalStats.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-100">Kategorik Sütun Özeti</h3>
              <div className="overflow-x-auto rounded-lg border border-white/[0.07]">
                <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                  <thead className="bg-[#0B0E15] text-slate-400 text-[10px] uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Sütun</th>
                      <th className="py-2.5 px-3">Geçerli</th>
                      <th className="py-2.5 px-3">Benzersiz</th>
                      <th className="py-2.5 px-3">En Sık Değer</th>
                      <th className="py-2.5 px-3">Frekans</th>
                      <th className="py-2.5 px-3">Eksik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-[11px]">
                    {context.categoricalStats.map((s) => (
                      <tr key={s.columnName} className="hover:bg-white/[0.02]">
                        <td className="py-2 px-3 text-emerald-300 font-semibold">{s.columnName}</td>
                        <td className="py-2 px-3 text-slate-300">{s.count}</td>
                        <td className="py-2 px-3 text-white font-bold">{s.unique}</td>
                        <td className="py-2 px-3 text-amber-300">{s.topValue}</td>
                        <td className="py-2 px-3 text-slate-400">{s.topFreq}</td>
                        <td className="py-2 px-3 text-amber-300">{s.nullCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Synthetic Data Generator */}
      {activeSubTab === 'synthetic' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">Sentetik Veri Çoğaltıcı</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                İstatistiksel dağılımı ve sütun tiplerini koruyarak test/ML için yeni satırlar üretin.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B0E15] border border-white/[0.08] flex flex-wrap items-center gap-2.5">
            {[50, 100, 500, 1000].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSyntheticTargetCount(c)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition border ${
                  syntheticTargetCount === c
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                    : 'bg-[#11151E] text-slate-300 border-white/[0.08]'
                }`}
              >
                +{c}
              </button>
            ))}
            <input
              type="number"
              min={10}
              max={5000}
              value={syntheticTargetCount}
              onChange={(e) => setSyntheticTargetCount(Math.max(10, Math.min(5000, Number(e.target.value))))}
              className="w-24 bg-[#11151E] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
            />
            <button
              type="button"
              onClick={handleGenerateSynthetic}
              disabled={isSyntheticLoading}
              className="ml-auto px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] font-bold text-xs transition inline-flex items-center gap-1.5"
            >
              {isSyntheticLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{syntheticTargetCount} Satır Üret</span>
            </button>
          </div>

          {syntheticErrorMsg && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
              {syntheticErrorMsg}
            </div>
          )}
          {syntheticSuccessMsg && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> {syntheticSuccessMsg}
            </div>
          )}

          {syntheticRows && syntheticRows.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTransformHistory((p) => [...p, dataRows]);
                    setDataRows((p) => [...p, ...syntheticRows]);
                    setTransformSuccess(`${syntheticRows.length} sentetik satır tabloya eklendi.`);
                    setActiveSubTab('preview');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> Mevcut Tabloya Ekle
                </button>
                <button
                  type="button"
                  onClick={() => downloadCSVFile(syntheticRows, `sentetik_${syntheticRows.length}_satir.csv`)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> CSV İndir
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#0B0E15]">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-[#11151E] text-slate-400">
                    <tr>
                      <th className="py-2 px-3">#</th>
                      {Object.keys(syntheticRows[0]).map((c) => (
                        <th key={c} className="py-2 px-3 whitespace-nowrap">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {syntheticRows.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        <td className="py-2 px-3 text-sky-400">{i + 1}</td>
                        {Object.keys(r).map((c) => (
                          <td key={c} className="py-2 px-3 whitespace-nowrap text-slate-200">{String(r[c])}</td>
                        ))}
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
