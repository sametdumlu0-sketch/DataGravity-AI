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
          diff !== 0
            ? ` (${dataRows.length} → ${transformed.length} satır)`
            : ` (${transformed.length} satır)`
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

      {/* Pill Sub-navigation */}
      <div className="surface-card rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#FAF6EA] p-1 rounded-full border border-[#E6E2D8]">
          {([
            ['preview', `Veri Tablosu (${dataRows.length})`],
            ['describe', 'İstatistik Özet'],
            ['synthetic', 'Sentetik Veri'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveSubTab(key)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                activeSubTab === key
                  ? 'bg-[#16171B] text-[#FFF9EC]'
                  : 'text-[#5F6570] hover:text-[#16171B]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeSubTab === 'preview' && (
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-[#7C828D] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tabloda ara..."
                className="w-full bg-[#FAF6EA] border border-[#E6E2D8] rounded-full pl-9 pr-3 py-1.5 text-xs text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#146C43]"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCSVFile(sortedData, `${context.filename.replace(/\.[^.]+$/, '')}_export.csv`)
              }
              className="px-3 py-1.5 rounded-full bg-white hover:bg-[#E7F5EC] border border-[#E6E2D8] text-xs font-mono text-[#16171B] flex items-center gap-1 transition"
              title="Mevcut tabloyu CSV indir"
            >
              <Download className="w-3 h-3 text-[#146C43]" /> CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadJSONFile(sortedData, `${context.filename.replace(/\.[^.]+$/, '')}_export.json`)
              }
              className="px-3 py-1.5 rounded-full bg-white hover:bg-[#FDF3D2] border border-[#E6E2D8] text-xs font-mono text-[#16171B] flex items-center gap-1 transition"
              title="Mevcut tabloyu JSON indir"
            >
              <Download className="w-3 h-3 text-[#B88600]" /> JSON
            </button>
          </div>
        )}
      </div>

      {/* Preview + NL Transformer */}
      {activeSubTab === 'preview' && (
        <div className="space-y-4">
          <div className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Wand2 className="w-4 h-4 text-[#F0651A]" />
                <h3 className="font-display text-sm font-bold text-[#16171B]">
                  Doğal Dille Veri Düzenleyici
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${engineInfo.badgeClass}`}
                >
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
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-xs text-[#16171B]"
                  >
                    <Undo2 className="w-3 h-3 text-[#B84308]" /> Geri Al ({transformHistory.length})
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
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-xs text-[#16171B]"
                  >
                    <RotateCcw className="w-3 h-3 text-[#146C43]" /> Sıfırla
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
                className="flex-1 bg-[#FAF6EA] border border-[#E6E2D8] rounded-full px-4 py-2 text-xs text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#146C43]"
              />
              <button
                type="button"
                onClick={() => handleTransformData()}
                disabled={isTransforming || !transformCommand.trim()}
                className="px-5 py-2 rounded-full bg-[#16171B] hover:bg-[#2A2C34] disabled:opacity-50 text-[#FFF9EC] font-semibold text-xs transition inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {isTransforming ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FDC70C]" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#FDC70C]" />
                )}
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
                  className="px-3 py-1 rounded-full bg-[#FAF6EA] hover:bg-[#FDF3D2] border border-[#E6E2D8] text-[11px] text-[#16171B] transition"
                >
                  {preset}
                </button>
              ))}
            </div>

            {transformSuccess && (
              <div className="p-3 rounded-xl bg-[#E7F5EC] border border-[#B7DFC7] text-[#146C43] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" /> {transformSuccess}
                </span>
                {lastJsCode && (
                  <code className="text-[10px] font-mono text-[#16171B] bg-white px-2 py-0.5 rounded border border-[#E6E2D8] truncate max-w-sm">
                    {lastJsCode}
                  </code>
                )}
              </div>
            )}

            {transformError && (
              <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {transformError}
              </div>
            )}
          </div>

          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[#16171B] border-collapse">
                <thead className="bg-[#FAF6EA] text-[#5F6570] border-b border-[#E6E2D8] uppercase text-[10px] tracking-wider font-mono sticky top-0">
                  <tr>
                    <th className="py-3 px-3.5 w-10 text-center border-r border-[#E6E2D8]">#</th>
                    {context.columns.map((col) => (
                      <th
                        key={col.name}
                        onClick={() => handleSort(col.name)}
                        className="py-3 px-3.5 cursor-pointer hover:bg-[#F2ECDC] transition whitespace-nowrap border-r border-[#E6E2D8]/70"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span>{col.name}</span>
                          <ArrowUpDown className="w-3 h-3 text-[#7C828D]" />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2D8]/70">
                  {paginatedData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#FAF6EA]/70 transition">
                      <td className="py-2.5 px-3.5 text-center font-mono text-[11px] text-[#7C828D] tabular-nums border-r border-[#E6E2D8]/70">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </td>
                      {allColumns.map((col) => (
                        <td
                          key={col}
                          className="py-2.5 px-3.5 whitespace-nowrap border-r border-[#E6E2D8]/50 text-[#16171B] tabular-nums"
                        >
                          {row[col] !== null && row[col] !== undefined && row[col] !== '' ? (
                            String(row[col])
                          ) : (
                            <span className="text-[#9A958A] italic font-mono">null</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {paginatedData.length === 0 && (
                    <tr>
                      <td colSpan={allColumns.length + 1} className="py-8 text-center text-[#5F6570]">
                        Eşleşen kayıt bulunamadı.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-[#E6E2D8] bg-[#FAF6EA] flex items-center justify-between text-xs text-[#5F6570]">
              <span className="tabular-nums font-mono text-[11px]">
                {sortedData.length} kayıttan{' '}
                {sortedData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, sortedData.length)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-full bg-white border border-[#E6E2D8] hover:bg-[#16171B] hover:text-[#FFF9EC] disabled:opacity-30 transition"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[11px] text-[#16171B] tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-full bg-white border border-[#E6E2D8] hover:bg-[#16171B] hover:text-[#FFF9EC] disabled:opacity-30 transition"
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
            <div className="surface-card rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-[#16171B]">
                Sayısal Sütun İstatistikleri
              </h3>
              <div className="overflow-x-auto rounded-xl border border-[#E6E2D8]">
                <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                  <thead className="bg-[#FAF6EA] text-[#5F6570] text-[10px] uppercase border-b border-[#E6E2D8]">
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
                  <tbody className="divide-y divide-[#E6E2D8]/70 text-[11px]">
                    {context.numericStats.map((s) => (
                      <tr key={s.columnName} className="hover:bg-[#FAF6EA]/60">
                        <td className="py-2 px-3 text-[#146C43] font-semibold">{s.columnName}</td>
                        <td className="py-2 px-3 text-[#5F6570]">{s.count}</td>
                        <td className="py-2 px-3 text-[#16171B] font-bold">{s.mean}</td>
                        <td className="py-2 px-3 text-[#5F6570]">{s.std}</td>
                        <td className="py-2 px-3 text-[#B84308]">{s.min}</td>
                        <td className="py-2 px-3 text-[#5F6570]">{s.q25}</td>
                        <td className="py-2 px-3 text-[#146C43]">{s.median}</td>
                        <td className="py-2 px-3 text-[#5F6570]">{s.q75}</td>
                        <td className="py-2 px-3 text-[#16171B]">{s.max}</td>
                        <td className="py-2 px-3 text-[#7D5E00]">{s.nullCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {context.categoricalStats.length > 0 && (
            <div className="surface-card rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-[#16171B]">
                Kategorik Sütun Özeti
              </h3>
              <div className="overflow-x-auto rounded-xl border border-[#E6E2D8]">
                <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                  <thead className="bg-[#FAF6EA] text-[#5F6570] text-[10px] uppercase border-b border-[#E6E2D8]">
                    <tr>
                      <th className="py-2.5 px-3">Sütun</th>
                      <th className="py-2.5 px-3">Geçerli</th>
                      <th className="py-2.5 px-3">Benzersiz</th>
                      <th className="py-2.5 px-3">En Sık Değer</th>
                      <th className="py-2.5 px-3">Frekans</th>
                      <th className="py-2.5 px-3">Eksik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2D8]/70 text-[11px]">
                    {context.categoricalStats.map((s) => (
                      <tr key={s.columnName} className="hover:bg-[#FAF6EA]/60">
                        <td className="py-2 px-3 text-[#B84308] font-semibold">{s.columnName}</td>
                        <td className="py-2 px-3 text-[#5F6570]">{s.count}</td>
                        <td className="py-2 px-3 text-[#16171B] font-bold">{s.unique}</td>
                        <td className="py-2 px-3 text-[#7D5E00]">{s.topValue}</td>
                        <td className="py-2 px-3 text-[#5F6570]">{s.topFreq}</td>
                        <td className="py-2 px-3 text-[#146C43]">{s.nullCount}</td>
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
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D5E00] font-semibold block">
              SENTETİK VERİ ÇOĞALTICI
            </span>
            <h3 className="font-display text-xl font-bold text-[#16171B] mt-0.5">
              Dağılımı koruyan yeni kayıtlar üretin
            </h3>
            <p className="text-xs text-[#5F6570] mt-0.5">
              Sütun tiplerini ve istatistiksel dağılımı bozmadan test/ML amaçlı ek satırlar oluşturun.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] flex flex-wrap items-center gap-2.5">
            {[50, 100, 500, 1000].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSyntheticTargetCount(c)}
                className={`px-4 py-1.5 rounded-full text-xs font-mono font-semibold transition border ${
                  syntheticTargetCount === c
                    ? 'bg-[#16171B] text-[#FFF9EC] border-[#16171B]'
                    : 'bg-white text-[#16171B] border-[#E6E2D8] hover:border-[#16171B]'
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
              onChange={(e) =>
                setSyntheticTargetCount(Math.max(10, Math.min(5000, Number(e.target.value))))
              }
              className="w-24 bg-white border border-[#E6E2D8] rounded-full px-3.5 py-1.5 text-xs font-mono text-[#16171B]"
            />
            <button
              type="button"
              onClick={handleGenerateSynthetic}
              disabled={isSyntheticLoading}
              className="ml-auto px-5 py-2 rounded-full bg-[#FDC70C] hover:bg-[#F2BA00] disabled:opacity-50 text-[#16171B] font-bold text-xs transition inline-flex items-center gap-1.5"
            >
              {isSyntheticLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{syntheticTargetCount} Satır Üret</span>
            </button>
          </div>

          {syntheticErrorMsg && (
            <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs">
              {syntheticErrorMsg}
            </div>
          )}
          {syntheticSuccessMsg && (
            <div className="p-3 rounded-xl bg-[#E7F5EC] border border-[#B7DFC7] text-[#146C43] text-xs font-medium flex items-center gap-1.5">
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
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#146C43] hover:bg-[#105736] text-white text-xs font-semibold transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Mevcut Tabloya Ekle
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCSVFile(syntheticRows, `sentetik_${syntheticRows.length}_satir.csv`)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#FAF6EA] border border-[#E6E2D8] text-[#16171B] text-xs font-semibold transition"
                >
                  <Download className="w-3.5 h-3.5" /> CSV İndir
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E6E2D8] bg-white">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead className="bg-[#FAF6EA] text-[#5F6570] border-b border-[#E6E2D8]">
                    <tr>
                      <th className="py-2 px-3">#</th>
                      {Object.keys(syntheticRows[0]).map((c) => (
                        <th key={c} className="py-2 px-3 whitespace-nowrap">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2D8]/60">
                    {syntheticRows.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        <td className="py-2 px-3 text-[#146C43] font-semibold">{i + 1}</td>
                        {Object.keys(r).map((c) => (
                          <td key={c} className="py-2 px-3 whitespace-nowrap text-[#16171B]">
                            {String(r[c])}
                          </td>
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
