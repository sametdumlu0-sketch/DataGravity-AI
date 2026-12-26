import React, { useRef, useState, useEffect } from 'react';
import {
  Upload,
  FileSpreadsheet,
  ArrowRight,
  ArrowDown,
  AlertCircle,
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

const HERO_WORDS = ['Veriler', 'Modeller', 'İçgörüler', 'Otomasyon'];

const SAMPLE_INDEX_STYLES = [
  { numColor: 'text-[#B88600]', badge: 'bg-[#FDF3D2] text-[#7D5E00]' },
  { numColor: 'text-[#F0651A]', badge: 'bg-[#FCE6D9] text-[#B84308]' },
  { numColor: 'text-[#146C43]', badge: 'bg-[#E7F5EC] text-[#146C43]' },
  { numColor: 'text-[#16171B]', badge: 'bg-[#FAF6EA] text-[#16171B]' },
];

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
  const uploadSectionRef = useRef<HTMLDivElement>(null);
  const samplesSectionRef = useRef<HTMLDivElement>(null);

  const [dragOver, setDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [excelData, setExcelData] = useState<ExcelFileData | null>(null);
  const [selectedSheetName, setSelectedSheetName] = useState<string>('');
  const [wordIdx, setWordIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWordIdx((prev) => (prev + 1) % HERO_WORDS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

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
    <div className="space-y-12 pb-12">
      {/* 1. DataAIT-Inspired Editorial Hero with Subtle Pixel Matrix */}
      <section className="pixel-matrix-bg rounded-3xl px-6 py-16 sm:py-24 text-center relative overflow-hidden border border-[#E6E2D8]/80">
        <div className="max-w-4xl mx-auto space-y-6 relative z-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#146C43] font-medium">
            TRI-ENGINE ANALİTİK &amp; MLOPS PLATFORMU
          </p>

          <h1 className="font-display font-bold text-[#16171B] text-5xl sm:text-7xl tracking-[-0.035em] leading-[1.02]">
            <span className="block">DataGravity ile</span>
            <span
              key={wordIdx}
              className="block text-[#F0651A] animate-fadeIn"
            >
              {HERO_WORDS[wordIdx]}
            </span>
            <span className="block">Çözümlendi.</span>
          </h1>

          <p className="text-[#5F6570] text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
            CSV, Excel veya JSON yükleyin. Google Gemini 4 Carbon, Anthropic Claude 5 ve yerel Python ML motoru ile yönetici raporları, korelasyon analizleri, kök neden tespiti ve canlı tahmin modelleri üretin.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            <button
              type="button"
              onClick={() => uploadSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="h-11 px-6 rounded-full border border-[#146C43] text-[#146C43] hover:bg-[#146C43] hover:text-white text-sm font-semibold transition inline-flex items-center gap-2"
            >
              <span>Veri Yükle</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => samplesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="h-11 px-3 text-[#16171B] hover:text-[#F0651A] text-sm font-medium transition inline-flex items-center gap-1.5"
            >
              <span>Örnek veri setleriyle dene</span>
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <div className="tri-divider rounded-full" />

      {/* 2. Dark Charcoal Tri-Engine Showcase Band (DataAIT IA Diagram DNA) */}
      <section className="surface-dark rounded-3xl p-6 sm:p-10 space-y-8 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 w-72 h-72 rounded-full bg-[#FDC70C]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-[#146C43]/15 blur-3xl"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#FDC70C]">
              ANALİZ MOTORU MİMARİSİ
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#FFF9EC] tracking-tight">
              Aynı veri seti, üç farklı uzman motor.
            </h2>
          </div>
          <p className="text-xs text-[#A8ACB5] max-w-xs leading-relaxed">
            Çalışma sırasında istediğiniz an geçiş yapın; bulut kotası dolarsa otomatik olarak yerel Python ML devreye girer.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 01 Gemini 4 */}
          <div
            onClick={() => setEngineMode('gemini')}
            className={`cursor-pointer rounded-2xl p-6 border transition-all flex flex-col justify-between gap-6 ${
              aiConfig.engineMode === 'gemini'
                ? 'bg-[#211F16] border-[#FDC70C]'
                : 'bg-[#1D1E23] border-[#2C2F38] hover:border-[#494D5A]'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl font-bold text-[#FDC70C] leading-none">
                  01
                </span>
                {aiConfig.engineMode === 'gemini' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FDC70C] text-[#16171B] text-[10px] font-bold">
                    <Check className="w-3 h-3" /> Aktif
                  </span>
                )}
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#FFF9EC]">Google Gemini 4</h3>
                <p className="text-xs text-[#B7BBC4] mt-1.5 leading-relaxed">
                  1M bağlam penceresi, derin muhakeme ve Türkçe yönetici raporları için birincil bulut motoru.
                </p>
              </div>
            </div>

            <div onClick={(e) => e.stopPropagation()} className="pt-4 border-t border-white/10">
              <select
                value={aiConfig.geminiModel}
                onChange={(e) => {
                  onUpdateModel('gemini', e.target.value);
                  setEngineMode('gemini');
                }}
                className="w-full px-3 py-2 rounded-full bg-[#121316] border border-[#323540] text-[11px] font-mono text-[#FDC70C] focus:outline-none focus:border-[#FDC70C]"
              >
                {GEMINI_MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.badge}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 02 Claude 5 */}
          <div
            onClick={() => setEngineMode('claude')}
            className={`cursor-pointer rounded-2xl p-6 border transition-all flex flex-col justify-between gap-6 ${
              aiConfig.engineMode === 'claude'
                ? 'bg-[#241A15] border-[#F0651A]'
                : 'bg-[#1D1E23] border-[#2C2F38] hover:border-[#494D5A]'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl font-bold text-[#F0651A] leading-none">
                  02
                </span>
                {aiConfig.engineMode === 'claude' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F0651A] text-white text-[10px] font-bold">
                    <Check className="w-3 h-3" /> Aktif
                  </span>
                )}
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#FFF9EC]">Anthropic Claude 5</h3>
                <p className="text-xs text-[#B7BBC4] mt-1.5 leading-relaxed">
                  Adaptif düşünme, uzun soluklu analiz ve yüksek doğruluklu strateji raporlaması.
                </p>
              </div>
            </div>

            <div onClick={(e) => e.stopPropagation()} className="pt-4 border-t border-white/10">
              <select
                value={aiConfig.claudeModel}
                onChange={(e) => {
                  onUpdateModel('claude', e.target.value);
                  setEngineMode('claude');
                }}
                className="w-full px-3 py-2 rounded-full bg-[#121316] border border-[#323540] text-[11px] font-mono text-[#F79A63] focus:outline-none focus:border-[#F0651A]"
              >
                {CLAUDE_MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.badge}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 03 Python ML */}
          <div
            onClick={() => setEngineMode('python')}
            className={`cursor-pointer rounded-2xl p-6 border transition-all flex flex-col justify-between gap-6 ${
              aiConfig.engineMode === 'python'
                ? 'bg-[#13201A] border-[#22A06B]'
                : 'bg-[#1D1E23] border-[#2C2F38] hover:border-[#494D5A]'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl font-bold text-[#34C38F] leading-none">
                  03
                </span>
                {aiConfig.engineMode === 'python' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#146C43] text-white text-[10px] font-bold">
                    <Check className="w-3 h-3" /> Aktif
                  </span>
                )}
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#FFF9EC]">Python ML Motoru</h3>
                <p className="text-xs text-[#B7BBC4] mt-1.5 leading-relaxed">
                  Pandas, SciPy, IsolationForest ve RandomForest ile yerel, kotasız ve deterministik analiz.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
              <span className="text-[#5AD39E]">API Anahtarı Gerekmez</span>
              <span className="text-[#8E939E]">Lokal</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Multi-Sheet Excel Selector */}
      {excelData && (
        <div className="surface-card rounded-2xl p-6 space-y-4 animate-fadeIn">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-5 h-5 text-[#146C43]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#16171B]">
                Çok Sayfalı Excel Algılandı ({excelData.sheetNames.length} sayfa)
              </h3>
              <p className="text-xs text-[#5F6570]">{excelData.filename}</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedSheetName}
              onChange={(e) => setSelectedSheetName(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-xs text-[#16171B] focus:outline-none focus:border-[#146C43]"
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
              className="px-6 py-2.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC] font-semibold text-xs transition inline-flex items-center justify-center gap-1.5"
            >
              <span>Sayfayı Analiz Et</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExcelData(null)}
              className="px-4 py-2.5 rounded-full bg-[#FAF6EA] hover:bg-[#F2ECDC] border border-[#E6E2D8] text-[#5F6570] text-xs font-medium"
            >
              İptal
            </button>
          </div>
        </div>
      )}

      {/* 4. Clean Light Editorial Upload Dropzone */}
      <section ref={uploadSectionRef} className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative cursor-pointer rounded-3xl p-10 sm:p-14 text-center border-2 border-dashed transition-all ${
            dragOver
              ? 'border-[#146C43] bg-[#E7F5EC]/60'
              : 'border-[#D4CFC2] bg-white hover:border-[#146C43]'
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

          <div className="flex flex-col items-center space-y-4 max-w-xl mx-auto">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F0651A] font-medium">
              VERİ YÜKLEME ALANI
            </span>
            <Upload className="w-7 h-7 text-[#16171B] stroke-[1.75]" />
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#16171B]">
                Dosyanızı sürükleyin veya bilgisayarınızdan seçin
              </h3>
              <p className="text-xs sm:text-sm text-[#5F6570] mt-2">
                <span className="font-mono text-[#16171B]">.CSV · .XLSX · .XLS · .JSON</span> — birden fazla dosya yükleyerek otomatik Bilgi Ağı oluşturabilirsiniz.
              </p>
            </div>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
              <span className="px-5 py-2.5 rounded-full bg-[#16171B] text-[#FFF9EC] text-xs font-semibold inline-flex items-center gap-2">
                <span>Dosya Seç</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="px-3.5 py-1.5 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-[11px] font-mono text-[#5F6570]">
                UTF-8 / ISO-8859-9
              </span>
              <span className="px-3.5 py-1.5 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-[11px] font-mono text-[#5F6570]">
                Çok Sayfalı Excel
              </span>
            </div>
          </div>

          {isLoading && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 bg-white/95 backdrop-blur-sm rounded-3xl flex items-center justify-center p-6 z-20"
            >
              <SmartAiLoader title="Veri Kümesi İşleniyor" modelLabel={activeLoaderModel} />
            </div>
          )}
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </section>

      <div className="tri-divider rounded-full" />

      {/* 5. Numbered Editorial Sample Datasets Grid (DataAIT 01-04 Grid DNA) */}
      <section ref={samplesSectionRef} className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#146C43] font-medium">
              HAZIR ÖRNEK VERİ SETLERİ
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#16171B] tracking-tight">
              Tek tıkla gerçek senaryoları test edin.
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#5F6570]">01 — 04</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {SAMPLE_DATASETS.map((sample, idx) => {
            const accent = SAMPLE_INDEX_STYLES[idx % SAMPLE_INDEX_STYLES.length];
            const indexLabel = String(idx + 1).padStart(2, '0');
            return (
              <button
                key={sample.id}
                id={`sample-${sample.id}-btn`}
                type="button"
                onClick={() => handleSampleClick(sample.id)}
                className="group surface-card rounded-2xl p-6 text-left flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`font-display text-3xl font-bold leading-none ${accent.numColor}`}>
                      {indexLabel}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#7C828D] group-hover:text-[#16171B] group-hover:translate-x-0.5 transition" />
                  </div>
                  <div>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-medium ${accent.badge}`}>
                      {sample.category}
                    </span>
                    <h3 className="font-display text-base font-bold text-[#16171B] mt-3">
                      {sample.title}
                    </h3>
                    <p className="text-xs text-[#5F6570] mt-1.5 leading-relaxed line-clamp-3">
                      {sample.description}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
