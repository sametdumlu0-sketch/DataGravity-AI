import React, { useRef, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Sparkles,
  Database,
  ArrowRight,
  AlertCircle,
  Layers,
  Cpu,
  Terminal,
  Check,
} from 'lucide-react';
import { SAMPLE_DATASETS } from '../data/sampleDatasets';
import {
  parseCSVString,
  parseCSVBuffer,
  getExcelSheetNames,
  parseExcelBuffer,
  parseJSONString,
} from '../utils/dataAnalyzer';
import { AiRuntimeConfig, DatasetAnalysisContext, ExcelFileData, EngineMode } from '../types/data';
import { GEMINI_MODEL_OPTIONS, CLAUDE_MODEL_OPTIONS } from '../utils/apiClient';
import { SmartAiLoader } from './SmartAiLoader';

interface FileUploadSectionProps {
  onDatasetLoaded: (context: DatasetAnalysisContext) => void;
  onDatasetsLoaded?: (contexts: DatasetAnalysisContext[]) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  aiConfig: AiRuntimeConfig;
  setEngineMode: (mode: EngineMode) => void;
  onUpdateModel: (provider: 'gemini' | 'claude', modelId: string) => void;
}

export const FileUploadSection: React.FC<FileUploadSectionProps> = ({
  onDatasetLoaded,
  onDatasetsLoaded,
  isLoading,
  setIsLoading,
  aiConfig,
  setEngineMode,
  onUpdateModel,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [excelData, setExcelData] = useState<ExcelFileData | null>(null);
  const [selectedSheetName, setSelectedSheetName] = useState<string>('');

  const parseFileToContext = async (file: File): Promise<DatasetAnalysisContext> => {
    const fileName = file.name;
    const lowerName = fileName.toLowerCase();
    if (lowerName.endsWith('.csv') || lowerName.endsWith('.txt')) {
      return parseCSVBuffer(await file.arrayBuffer(), fileName);
    }
    if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
      return parseExcelBuffer(await file.arrayBuffer(), fileName);
    }
    if (lowerName.endsWith('.json')) {
      return parseJSONString(await file.text(), fileName);
    }
    throw new Error(`Desteklenmeyen dosya formatı: ${fileName}`);
  };

  const handleFilesList = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setErrorMessage(null);
    setExcelData(null);

    // If single multi-sheet Excel file, show sheet selector UI
    if (files.length === 1) {
      const f = files[0];
      const lower = f.name.toLowerCase();
      if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        setIsLoading(true);
        try {
          const buffer = await f.arrayBuffer();
          const sheetNames = getExcelSheetNames(buffer);
          if (sheetNames.length > 1) {
            setExcelData({ filename: f.name, buffer, sheetNames });
            setSelectedSheetName(sheetNames[0]);
            setIsLoading(false);
            return;
          }
          onDatasetLoaded(parseExcelBuffer(buffer, f.name));
        } catch (err: any) {
          setErrorMessage(err.message || 'Excel dosyası okunamadı.');
        } finally {
          setIsLoading(false);
        }
        return;
      }
    }

    setIsLoading(true);
    try {
      const contexts: DatasetAnalysisContext[] = [];
      for (const f of files) {
        try {
          contexts.push(await parseFileToContext(f));
        } catch (e: any) {
          console.warn('File skipped:', f.name, e?.message);
        }
      }
      if (contexts.length === 0) {
        throw new Error('Seçilen dosyalar okunamadı. Lütfen .csv, .xlsx, .xls veya .json yükleyin.');
      }
      if (onDatasetsLoaded) {
        onDatasetsLoaded(contexts);
      } else {
        onDatasetLoaded(contexts[0]);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Dosya yükleme hatası.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmSheetSelection = () => {
    if (!excelData || !selectedSheetName) return;
    setIsLoading(true);
    setErrorMessage(null);
    setTimeout(() => {
      try {
        const ctx = parseExcelBuffer(excelData.buffer, excelData.filename, selectedSheetName);
        setExcelData(null);
        onDatasetLoaded(ctx);
      } catch (err: any) {
        setErrorMessage(err.message || 'Excel sayfası okunamadı.');
      } finally {
        setIsLoading(false);
      }
    }, 80);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesList(Array.from(e.dataTransfer.files));
    }
  };

  const handleSampleClick = (sampleId: string) => {
    setErrorMessage(null);
    setExcelData(null);
    setIsLoading(true);
    setTimeout(() => {
      try {
        const sample = SAMPLE_DATASETS.find((s) => s.id === sampleId);
        if (sample) {
          const context = parseCSVString(sample.csvData, `${sample.id}_sample.csv`);
          onDatasetLoaded(context);
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Örnek veri seti yüklenemedi.');
      } finally {
        setIsLoading(false);
      }
    }, 100);
  };

  const activeLoaderModel =
    aiConfig.engineMode === 'claude'
      ? aiConfig.claudeModel
      : aiConfig.engineMode === 'python'
      ? 'Python ML Engine'
      : aiConfig.geminiModel;

  return (
    <div className="max-w-5xl mx-auto py-8 sm:py-12 space-y-10">
      {/* Clean Hero */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12]">
          Verilerinizden Saniyeler İçinde Karar Üretin
        </h1>
        <p className="text-slate-400 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
          CSV, Excel veya JSON yükleyin. Google Gemini 4 Carbon, Anthropic Claude 5 veya lokal Python ML motoru ile yönetici raporları, korelasyon analizleri, kök neden tespiti ve canlı tahmin modelleri üretin.
        </p>
      </div>

      {/* Tri-Engine Selector Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            1. Analiz Motoru Seçin
          </span>
          <span className="text-[11px] text-slate-500">
            Çalışma sırasında istediğiniz an değiştirebilirsiniz
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Gemini 4 */}
          <div
            onClick={() => setEngineMode('gemini')}
            className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between gap-4 ${
              aiConfig.engineMode === 'gemini'
                ? 'bg-[#111827] border-sky-500/70'
                : 'bg-[#11151E] border-white/[0.08] hover:border-white/20'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                {aiConfig.engineMode === 'gemini' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300 text-[10px] font-bold">
                    <Check className="w-3 h-3" /> Seçili
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Google Gemini 4</h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  1M bağlam penceresi, derin muhakeme, multimodal analiz ve Türkçe yönetici raporları.
                </p>
              </div>
            </div>

            <div onClick={(e) => e.stopPropagation()} className="pt-3 border-t border-white/[0.07]">
              <select
                value={aiConfig.geminiModel}
                onChange={(e) => {
                  onUpdateModel('gemini', e.target.value);
                  setEngineMode('gemini');
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0E15] border border-white/10 text-[11px] font-mono text-sky-300 focus:outline-none focus:border-sky-500"
              >
                {GEMINI_MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.badge}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Card 2: Claude 5 */}
          <div
            onClick={() => setEngineMode('claude')}
            className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between gap-4 ${
              aiConfig.engineMode === 'claude'
                ? 'bg-[#1a1610] border-amber-500/70'
                : 'bg-[#11151E] border-white/[0.08] hover:border-white/20'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/25 text-amber-400">
                  <Cpu className="w-5 h-5" />
                </div>
                {aiConfig.engineMode === 'claude' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                    <Check className="w-3 h-3" /> Seçili
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Anthropic Claude 5</h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Adaptif düşünme (adaptive thinking), uzun soluklu analiz ve yüksek doğruluklu strateji.
                </p>
              </div>
            </div>

            <div onClick={(e) => e.stopPropagation()} className="pt-3 border-t border-white/[0.07]">
              <select
                value={aiConfig.claudeModel}
                onChange={(e) => {
                  onUpdateModel('claude', e.target.value);
                  setEngineMode('claude');
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0E15] border border-white/10 text-[11px] font-mono text-amber-300 focus:outline-none focus:border-amber-500"
              >
                {CLAUDE_MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.badge}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Card 3: Python ML */}
          <div
            onClick={() => setEngineMode('python')}
            className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between gap-4 ${
              aiConfig.engineMode === 'python'
                ? 'bg-[#0e1a17] border-emerald-500/70'
                : 'bg-[#11151E] border-white/[0.08] hover:border-white/20'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400">
                  <Terminal className="w-5 h-5" />
                </div>
                {aiConfig.engineMode === 'python' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                    <Check className="w-3 h-3" /> Seçili
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Python ML Motoru</h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Pandas, SciPy, IsolationForest ve RandomForest ile yerel, kotasız ve deterministik analiz.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-[11px] font-mono">
              <span className="text-emerald-300">Sınırsız · API Gerekmez</span>
              <span className="text-slate-500">Lokal</span>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Sheet Excel Selector */}
      {excelData && (
        <div className="surface-card rounded-2xl p-5 space-y-4 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Çok Sayfalı Excel Algılandı ({excelData.sheetNames.length} sayfa)
              </h3>
              <p className="text-xs text-slate-400">{excelData.filename}</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedSheetName}
              onChange={(e) => setSelectedSheetName(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg bg-[#0B0E15] border border-white/10 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
            >
              {excelData.sheetNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleConfirmSheetSelection}
              className="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#090B10] font-bold text-xs transition flex items-center justify-center gap-1.5"
            >
              <span>Sayfayı Analiz Et</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExcelData(null)}
              className="px-3 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-xs"
            >
              İptal
            </button>
          </div>
        </div>
      )}

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative cursor-pointer rounded-2xl p-10 text-center border-2 border-dashed transition-all ${
          dragOver
            ? 'border-sky-400 bg-sky-500/[0.06]'
            : 'border-white/[0.12] bg-[#11151E] hover:border-sky-500/50 hover:bg-[#141923]'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          multiple
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFilesList(Array.from(e.target.files));
            }
          }}
          accept=".csv,.xlsx,.xls,.json,.txt"
          className="hidden"
        />

        <div className="flex flex-col items-center space-y-3">
          <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
            <Upload className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              Veri dosyanızı sürükleyin veya tıklayıp seçin
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              <span className="font-mono text-slate-300">.CSV, .XLSX, .XLS, .JSON</span> · Çoklu dosya ile Knowledge Graph oluşturabilirsiniz
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B0E15] border border-white/[0.06]">
              <Layers className="w-3 h-3 text-emerald-400" /> Otomatik Türkçe Kodlama (UTF-8 / ISO-8859-9)
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B0E15] border border-white/[0.06]">
              <FileSpreadsheet className="w-3 h-3 text-sky-400" /> Çok Sayfalı Excel Desteği
            </span>
          </div>
        </div>

        {isLoading && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 bg-[#090B10]/95 backdrop-blur-sm rounded-2xl flex items-center justify-center p-6 z-20"
          >
            <SmartAiLoader
              title="Veri Kümesi İşleniyor"
              modelLabel={activeLoaderModel}
            />
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Sample Datasets Gallery */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-slate-400" />
            <h2 className="text-sm font-bold text-slate-200">Örnek Veri Setleriyle Hemen Deneyin</h2>
          </div>
          <span className="text-[11px] text-slate-500">Tek tıkla yükle</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SAMPLE_DATASETS.map((sample) => (
            <button
              key={sample.id}
              id={`sample-${sample.id}-btn`}
              type="button"
              onClick={() => handleSampleClick(sample.id)}
              className="group text-left p-4 rounded-xl bg-[#11151E] border border-white/[0.08] hover:border-sky-500/40 transition flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                    {sample.category}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-sky-400 group-hover:translate-x-0.5 transition" />
                </div>
                <h3 className="text-sm font-bold text-slate-100 group-hover:text-white">
                  {sample.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{sample.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
