import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  FileText,
  Download,
  Printer,
  Globe,
  FileType,
  ChevronDown,
  Presentation,
  Play,
  Pause,
  Square,
  Radio,
  Share2,
  Video,
  MessageSquare,
  Clock,
  Terminal,
} from 'lucide-react';
import {
  downloadMarkdownFile,
  downloadHTMLFile,
  triggerPrintOrPDF,
  downloadPPTXPresentation,
} from '../utils/exportUtils';
import {
  AiRuntimeConfig,
  DatasetAnalysisContext,
  EngineMeta,
  ProviderStatus,
} from '../types/data';
import { getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';
import { MultiAgentCouncilView } from './MultiAgentCouncilView';
import { ModelCompareView } from './ModelCompareView';
import { SmartAiLoader } from './SmartAiLoader';
import { ReportDispatcherModal } from './ReportDispatcherModal';
import { DataReelModal } from './DataReelModal';
import { SleekErrorCard } from './SleekErrorCard';

interface ExecutiveReportViewProps {
  context: DatasetAnalysisContext;
  aiConfig: AiRuntimeConfig;
  providerStatus: ProviderStatus | null;
  reportText: string | null;
  reportMeta: EngineMeta;
  reportError?: string | null;
  audioScript?: string | null;
  isLoading: boolean;
  onGenerateReport: (focusArea?: string) => void;
  onGenerateOfflineReport: () => void;
  onAskQuestionAboutSection: (question: string) => void;
}

const FOCUS_AREAS = [
  { id: 'Tümü', label: 'Genel Analiz' },
  { id: 'Maliyet & Karlılık', label: 'Kârlılık & Maliyet' },
  { id: 'Müşteri Kayıp (Churn)', label: 'Risk & Churn' },
  { id: 'Büyüme & Satış', label: 'Satış & Büyüme' },
  { id: 'Makine Öğrenmesi & Tahminleme', label: 'ML & Tahminleme' },
];

export const ExecutiveReportView: React.FC<ExecutiveReportViewProps> = ({
  context,
  aiConfig,
  providerStatus,
  reportText,
  reportMeta,
  reportError,
  audioScript,
  isLoading,
  onGenerateReport,
  onGenerateOfflineReport,
  onAskQuestionAboutSection,
}) => {
  const [selectedFocus, setSelectedFocus] = useState('Tümü');
  const [copied, setCopied] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isDispatcherOpen, setIsDispatcherOpen] = useState(false);
  const [isReelOpen, setIsReelOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isPausedAudio, setIsPausedAudio] = useState(false);

  const activeInfo = getEngineDisplayInfo(
    reportMeta.usedEngine || aiConfig.engineMode,
    reportMeta.usedModel || getActiveModelId(aiConfig)
  );
  const requestedInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [reportText]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getSpokenText = () => {
    if (audioScript && audioScript.trim().length > 10) return audioScript;
    if (!reportText) return '';
    return reportText
      .replace(/^#+\s*/gim, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[-*•]/g, '')
      .slice(0, 800);
  };

  const handlePlayAudio = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      alert('Tarayıcınız sesli okuma özelliğini (Web Speech API) desteklememektedir.');
      return;
    }
    if (isPausedAudio) {
      window.speechSynthesis.resume();
      setIsPausedAudio(false);
      setIsPlayingAudio(true);
      return;
    }
    window.speechSynthesis.cancel();
    const text = getSpokenText();
    if (!text) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR';
    const trVoice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().includes('tr'));
    if (trVoice) utterance.voice = trVoice;
    utterance.onstart = () => {
      setIsPlayingAudio(true);
      setIsPausedAudio(false);
    };
    utterance.onend = () => {
      setIsPlayingAudio(false);
      setIsPausedAudio(false);
    };
    utterance.onerror = () => {
      setIsPlayingAudio(false);
      setIsPausedAudio(false);
    };
    window.speechSynthesis.speak(utterance);
  };

  const handlePauseAudio = () => {
    window.speechSynthesis?.pause();
    setIsPausedAudio(true);
    setIsPlayingAudio(false);
  };

  const handleStopAudio = () => {
    window.speechSynthesis?.cancel();
    setIsPlayingAudio(false);
    setIsPausedAudio(false);
  };

  const handleCopy = () => {
    if (!reportText) return;
    navigator.clipboard.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFocusClick = (focusId: string) => {
    setSelectedFocus(focusId);
    onGenerateReport(focusId === 'Tümü' ? undefined : focusId);
  };

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-white">Yönetici Analiz Raporu</h2>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-mono ${activeInfo.badgeClass}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${activeInfo.dotClass}`} />
                {activeInfo.modelLabel}
              </span>
              {reportMeta.latencyMs !== undefined && reportText && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[10px] font-mono text-slate-400 tabular-nums">
                  <Clock className="w-3 h-3" /> {reportMeta.latencyMs} ms
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {reportMeta.isOffline
                ? 'Python (Pandas, SciPy, Scikit-Learn IsolationForest) ile deterministik istatistik raporu.'
                : 'Seçili AI motoru ile oluşturulan teknik özet, stratejik aksiyonlar ve 45s sesli özet.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGenerateOfflineReport}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 transition disabled:opacity-50"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Python Analizi</span>
            </button>

            {reportText && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    downloadPPTXPresentation(
                      reportText,
                      `${context.filename}_sunum.pptx`,
                      context.filename,
                      activeInfo.modelLabel
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 transition"
                >
                  <Presentation className="w-3.5 h-3.5" />
                  <span>PPTX</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-200 transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>

                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setShowExportMenu((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-200 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>İndir</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                  {showExportMenu && (
                    <div className="absolute right-0 mt-1.5 w-48 bg-[#11151E] border border-white/10 rounded-xl shadow-2xl p-1.5 z-50 text-xs space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          downloadMarkdownFile(reportText, `${context.filename}_rapor.md`);
                          setShowExportMenu(false);
                        }}
                        className="w-full px-3 py-2 text-left rounded-lg hover:bg-white/[0.06] text-slate-200 flex items-center gap-2"
                      >
                        <FileType className="w-3.5 h-3.5 text-sky-400" />
                        <span>Markdown (.md)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          downloadHTMLFile(
                            reportText,
                            `${context.filename}_rapor.html`,
                            `${context.filename} — Yönetici Raporu`,
                            activeInfo.modelLabel
                          );
                          setShowExportMenu(false);
                        }}
                        className="w-full px-3 py-2 text-left rounded-lg hover:bg-white/[0.06] text-slate-200 flex items-center gap-2"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-400" />
                        <span>HTML Paneli (.html)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerPrintOrPDF();
                          setShowExportMenu(false);
                        }}
                        className="w-full px-3 py-2 text-left rounded-lg hover:bg-white/[0.06] text-slate-200 flex items-center gap-2"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-400" />
                        <span>PDF / Yazdır</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsDispatcherOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-200 transition"
                >
                  <Share2 className="w-3.5 h-3.5 text-sky-400" />
                  <span>Paylaş</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsReelOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-200 transition"
                >
                  <Video className="w-3.5 h-3.5 text-amber-400" />
                  <span>Data Reel</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onGenerateReport(selectedFocus === 'Tümü' ? undefined : selectedFocus)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Analiz Ediliyor...' : 'Yenile'}</span>
            </button>
          </div>
        </div>

        {/* Focus chips */}
        <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-500 mr-1">Odak:</span>
          {FOCUS_AREAS.map((focus) => (
            <button
              key={focus.id}
              type="button"
              onClick={() => handleFocusClick(focus.id)}
              disabled={isLoading}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition ${
                selectedFocus === focus.id
                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                  : 'bg-[#0B0E15] text-slate-400 border-white/[0.07] hover:text-slate-200'
              }`}
            >
              {focus.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <SmartAiLoader
          title="Yönetici Raporu Hazırlanıyor"
          modelLabel={requestedInfo.modelLabel}
        />
      )}

      {/* Podcast Player */}
      {!isLoading && reportText && (
        <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/25 text-amber-400">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-100">Sesli Yönetici Özeti</h3>
                <span className="text-[10px] font-mono text-slate-400 bg-white/[0.04] px-2 py-0.5 rounded">
                  45s Podcast
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeInfo.modelLabel} tarafından üretilen Türkçe özet seslendirme.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1 h-6 px-2.5 rounded-lg bg-[#0B0E15] border border-white/[0.06]">
              {[35, 70, 45, 90, 55, 80, 40, 85, 50, 65].map((h, i) => (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-200 ${
                    isPlayingAudio ? 'bg-amber-400' : 'bg-slate-700'
                  }`}
                  style={{ height: isPlayingAudio ? `${h}%` : '22%' }}
                />
              ))}
            </div>

            {!isPlayingAudio ? (
              <button
                type="button"
                onClick={handlePlayAudio}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#090B10] font-bold text-xs transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isPausedAudio ? 'Devam Et' : 'Dinle'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePauseAudio}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-xs transition"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Duraklat</span>
              </button>
            )}

            {(isPlayingAudio || isPausedAudio) && (
              <button
                type="button"
                onClick={handleStopAudio}
                className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-rose-400 transition"
                title="Durdur"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            )}
          </div>
        </div>
      )}

      {!isLoading && reportError && (
        <SleekErrorCard
          error={reportError}
          onRetry={() => onGenerateReport(selectedFocus === 'Tümü' ? undefined : selectedFocus)}
        />
      )}

      {/* Markdown Report Body */}
      {!isLoading && !reportError && reportText && (
        <div className="surface-card rounded-2xl p-6 sm:p-8 print:bg-white print:border-none">
          <div className="prose prose-invert max-w-none prose-headings:text-white prose-headings:font-bold prose-p:text-slate-300 prose-p:leading-relaxed prose-li:text-slate-300 prose-strong:text-sky-300 prose-code:text-emerald-300 prose-code:bg-[#0B0E15] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-table:border prose-table:border-white/[0.08] prose-th:bg-[#0B0E15] prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2 print:prose-neutral">
            <ReactMarkdown>{reportText}</ReactMarkdown>
          </div>

          <div className="mt-8 pt-5 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <MessageSquare className="w-4 h-4 text-sky-400" />
              <span>Bulgular hakkında derinlemesine soru sormak ister misiniz?</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskQuestionAboutSection('Bu rapordaki stratejik önerileri öncelik sırasına koyup somut KPI hedefleriyle açıklar mısın?')
              }
              className="px-3.5 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-xs font-semibold transition whitespace-nowrap"
            >
              Danışmana Sor →
            </button>
          </div>
        </div>
      )}

      {!isLoading && !reportText && !reportError && (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <FileText className="w-9 h-9 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-200">Rapor Henüz Oluşturulmadı</h3>
          <p className="text-xs text-slate-400">
            Seçili motor ile yönetici özetini oluşturmak için butona tıklayın.
          </p>
          <button
            type="button"
            onClick={() => onGenerateReport()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#090B10] font-bold text-xs transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Analizi Başlat</span>
          </button>
        </div>
      )}

      {/* Multi-Agent Council */}
      {!isLoading && reportText && (
        <MultiAgentCouncilView context={context} reportText={reportText} aiConfig={aiConfig} />
      )}

      {/* Dual-AI Model Arena */}
      {!isLoading && reportText && (
        <ModelCompareView
          context={context}
          aiConfig={aiConfig}
          providerStatus={providerStatus}
        />
      )}

      <ReportDispatcherModal
        isOpen={isDispatcherOpen}
        onClose={() => setIsDispatcherOpen(false)}
        reportText={reportText || ''}
        filename={context.filename}
        aiConfig={aiConfig}
      />

      <DataReelModal
        isOpen={isReelOpen}
        onClose={() => setIsReelOpen(false)}
        context={context}
        reportText={reportText}
        engineLabel={activeInfo.modelLabel}
      />
    </div>
  );
};
