import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  BarChart3,
  FileSpreadsheet,
  Download,
  RotateCcw,
  MessageSquare,
  Search,
  Mic,
  User,
  History,
  LogOut,
  ChevronDown,
  Presentation,
  Printer,
  FileText,
  Globe,
  Cpu,
  Terminal,
  Settings,
  SlidersHorizontal,
  Code2,
} from 'lucide-react';
import {
  AiRuntimeConfig,
  DatasetAnalysisContext,
  EngineMode,
  ProviderStatus,
  WorkspaceTab,
} from '../types/data';
import { getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';

interface NavbarProps {
  currentFilename?: string;
  rowCount?: number;
  columnCount?: number;
  allDatasets: DatasetAnalysisContext[];
  activeDatasetIdx: number;
  onSelectDatasetIdx: (idx: number) => void;
  onReset: () => void;
  onExportReport?: () => void;
  onExportPPTX?: () => void;
  onExportMarkdown?: () => void;
  onExportHTML?: () => void;
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  onOpenCommandPalette: () => void;
  onOpenJarvis: () => void;
  onOpenSettings: () => void;
  user?: { name: string; email: string; plan?: string } | null;
  onOpenAuthModal: () => void;
  onOpenHistoryModal: () => void;
  onOpenProModal: () => void;
  onLogout: () => void;
  aiConfig: AiRuntimeConfig;
  setEngineMode: (mode: EngineMode) => void;
  providerStatus: ProviderStatus | null;
}

const TABS: Array<{ id: WorkspaceTab; label: string; icon: React.ElementType }> = [
  { id: 'report', label: 'Yönetici Raporu', icon: FileText },
  { id: 'chat', label: 'Veri Danışmanı', icon: MessageSquare },
  { id: 'charts', label: 'Görsel Keşif', icon: BarChart3 },
  { id: 'insights', label: 'Simülasyon & Kök Neden', icon: SlidersHorizontal },
  { id: 'table', label: 'Veri Stüdyosu', icon: FileSpreadsheet },
  { id: 'mlops', label: 'Kod & ML MLOps', icon: Code2 },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentFilename,
  rowCount,
  columnCount,
  allDatasets,
  activeDatasetIdx,
  onSelectDatasetIdx,
  onReset,
  onExportReport,
  onExportPPTX,
  onExportMarkdown,
  onExportHTML,
  activeTab,
  setActiveTab,
  onOpenCommandPalette,
  onOpenJarvis,
  onOpenSettings,
  user,
  onOpenAuthModal,
  onOpenHistoryModal,
  onLogout,
  aiConfig,
  setEngineMode,
  providerStatus,
}) => {
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [showDatasetDropdown, setShowDatasetDropdown] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const datasetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(event.target as Node)) {
        setShowExportDropdown(false);
      }
      if (datasetRef.current && !datasetRef.current.contains(event.target as Node)) {
        setShowDatasetDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));
  const hasAnyCloudKey =
    Boolean(providerStatus?.geminiConfigured) ||
    Boolean(providerStatus?.claudeConfigured) ||
    aiConfig.geminiApiKey.trim().length > 8 ||
    aiConfig.anthropicApiKey.trim().length > 8;

  return (
    <header className="sticky top-0 z-40 bg-[#090B10]/90 backdrop-blur-xl border-b border-white/[0.08]">
      {/* TIER 1: Global Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center text-[#090B10]">
              <BarChart3 className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-extrabold text-sm tracking-tight text-white">DataGravity</span>
              <span className="text-xs font-mono text-sky-400">v3.0</span>
            </div>
          </div>

          {/* Search / Command Trigger */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden lg:flex items-center justify-between w-64 h-8 px-3 rounded-lg bg-[#11151E] hover:bg-[#171c28] border border-white/[0.08] text-slate-400 text-xs transition"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span>Komut ara...</span>
            </span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[10px] font-mono text-slate-400">
              Ctrl K
            </kbd>
          </button>

          {/* Tri-Engine Switcher Pill */}
          <div className="flex items-center p-0.5 rounded-lg bg-[#11151E] border border-white/[0.08] text-[11px] font-semibold">
            <button
              id="engine-gemini-btn"
              type="button"
              onClick={() => setEngineMode('gemini')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition ${
                aiConfig.engineMode === 'gemini'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
              title="Google Gemini 4 (Carbon / Neon / Helium)"
            >
              <Sparkles className="w-3 h-3" />
              <span className="hidden sm:inline">Gemini 4</span>
            </button>
            <button
              id="engine-claude-btn"
              type="button"
              onClick={() => setEngineMode('claude')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition ${
                aiConfig.engineMode === 'claude'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
              title="Anthropic Claude 5 (Fable 5.2 / Opus 5.6 / Sonnet 5.6)"
            >
              <Cpu className="w-3 h-3" />
              <span className="hidden sm:inline">Claude 5</span>
            </button>
            <button
              id="engine-python-btn"
              type="button"
              onClick={() => setEngineMode('python')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition ${
                aiConfig.engineMode === 'python'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
              title="Lokal Python ML Motoru (Pandas / Scikit-Learn)"
            >
              <Terminal className="w-3 h-3" />
              <span className="hidden sm:inline">Python ML</span>
            </button>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Model & API Settings */}
            <button
              id="open-settings-btn"
              type="button"
              onClick={onOpenSettings}
              className="h-8 px-2.5 rounded-lg bg-[#11151E] hover:bg-[#171c28] border border-white/[0.08] text-slate-300 text-[11px] font-medium flex items-center gap-1.5 transition"
              title="API Anahtarları & Model Seçimi"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  aiConfig.engineMode === 'python'
                    ? 'bg-emerald-400'
                    : hasAnyCloudKey
                    ? activeInfo.dotClass
                    : 'bg-slate-500'
                }`}
              />
              <span className="hidden md:inline font-mono">{activeInfo.shortName}</span>
              <Settings className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Jarvis Voice Button */}
            <button
              type="button"
              onClick={onOpenJarvis}
              className="w-8 h-8 rounded-lg bg-[#11151E] hover:bg-[#171c28] border border-white/[0.08] text-slate-300 hover:text-sky-300 flex items-center justify-center transition"
              title="Jarvis Sesli Asistan"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>

            {/* History (accessible anytime when signed in) */}
            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenHistoryModal}
                  className="hidden sm:flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#11151E] hover:bg-[#171c28] border border-white/[0.08] text-slate-300 text-xs font-medium transition"
                  title="Geçmiş Analizlerim"
                >
                  <History className="w-3.5 h-3.5 text-slate-400" />
                </button>
                <div className="hidden md:flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs">
                  <User className="w-3.5 h-3.5 text-sky-400" />
                  <span className="font-semibold text-slate-200 max-w-[80px] truncate">
                    {user.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-8 h-8 rounded-lg bg-[#11151E] hover:bg-rose-500/15 text-slate-400 hover:text-rose-300 border border-white/[0.08] flex items-center justify-center transition"
                  title="Çıkış Yap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="h-8 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#090B10] text-xs font-bold transition flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Giriş</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TIER 2: Workspace Tabs Bar */}
      {currentFilename && (
        <div className="border-t border-white/[0.06] bg-[#0B0E15]/85">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between gap-3">
            {/* 6 Focused Workspace Tabs */}
            <nav className="flex items-center gap-0.5 overflow-x-auto scrollbar-none h-full">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}-btn`}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-full px-3 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition whitespace-nowrap ${
                      isActive
                        ? 'border-sky-400 text-white'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-sky-400' : 'text-slate-500'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Dataset Switcher + Export + Reset */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {allDatasets.length > 1 ? (
                <div className="relative hidden md:block" ref={datasetRef}>
                  <button
                    type="button"
                    onClick={() => setShowDatasetDropdown((v) => !v)}
                    className="h-7 px-2.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] font-mono text-slate-200 flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-3 h-3 text-emerald-400" />
                    <span className="max-w-[110px] truncate">{currentFilename}</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>
                  {showDatasetDropdown && (
                    <div className="absolute right-0 mt-1.5 w-60 bg-[#11151E] border border-white/10 rounded-xl shadow-2xl p-1.5 z-50 space-y-0.5">
                      {allDatasets.map((ds, idx) => (
                        <button
                          key={`${ds.filename}-${idx}`}
                          type="button"
                          onClick={() => {
                            onSelectDatasetIdx(idx);
                            setShowDatasetDropdown(false);
                          }}
                          className={`w-full px-2.5 py-2 text-left rounded-lg text-xs flex items-center justify-between transition ${
                            idx === activeDatasetIdx
                              ? 'bg-sky-500/15 text-sky-300 font-semibold'
                              : 'text-slate-300 hover:bg-white/[0.05]'
                          }`}
                        >
                          <span className="truncate">{ds.filename}</span>
                          <span className="text-[10px] font-mono text-slate-500 ml-2 tabular-nums">
                            {ds.rowCount}×{ds.columnCount}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden xl:flex items-center gap-1.5 px-2.5 h-7 rounded-md bg-white/[0.03] border border-white/[0.07] text-[11px] font-mono text-slate-400">
                  <FileSpreadsheet className="w-3 h-3 text-emerald-400" />
                  <span className="max-w-[130px] truncate text-slate-300">{currentFilename}</span>
                  <span className="tabular-nums">{rowCount}×{columnCount}</span>
                </div>
              )}

              {/* Export Dropdown */}
              <div className="relative" ref={exportRef}>
                <button
                  type="button"
                  onClick={() => setShowExportDropdown((v) => !v)}
                  className="h-7 px-2.5 rounded-md bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] text-slate-200 text-xs font-medium flex items-center gap-1 transition"
                >
                  <Download className="w-3 h-3" />
                  <span className="hidden sm:inline">Dışa Aktar</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>
                {showExportDropdown && (
                  <div className="absolute right-0 mt-1.5 w-52 bg-[#11151E] border border-white/10 rounded-xl shadow-2xl p-1.5 z-50 space-y-0.5 animate-fadeIn">
                    {onExportPPTX && (
                      <button
                        type="button"
                        onClick={() => { onExportPPTX(); setShowExportDropdown(false); }}
                        className="w-full px-3 py-2 text-left text-xs text-amber-300 hover:bg-white/[0.06] rounded-lg flex items-center gap-2 font-medium"
                      >
                        <Presentation className="w-3.5 h-3.5" />
                        <span>PowerPoint (.pptx)</span>
                      </button>
                    )}
                    {onExportMarkdown && (
                      <button
                        type="button"
                        onClick={() => { onExportMarkdown(); setShowExportDropdown(false); }}
                        className="w-full px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] rounded-lg flex items-center gap-2"
                      >
                        <FileText className="w-3.5 h-3.5 text-sky-400" />
                        <span>Markdown (.md)</span>
                      </button>
                    )}
                    {onExportHTML && (
                      <button
                        type="button"
                        onClick={() => { onExportHTML(); setShowExportDropdown(false); }}
                        className="w-full px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] rounded-lg flex items-center gap-2"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-400" />
                        <span>HTML Raporu (.html)</span>
                      </button>
                    )}
                    {onExportReport && (
                      <button
                        type="button"
                        onClick={() => { onExportReport(); setShowExportDropdown(false); }}
                        className="w-full px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/[0.06] rounded-lg flex items-center gap-2 border-t border-white/[0.08] mt-1 pt-2"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-400" />
                        <span>PDF / Yazdır</span>
                      </button>
                    )}
                    {!onExportPPTX && !onExportReport && (
                      <div className="px-3 py-2 text-[11px] text-slate-500 text-center">
                        Rapor hazır olduğunda aktif olur
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onReset}
                className="h-7 px-2.5 rounded-md bg-white/[0.03] hover:bg-rose-500/15 text-slate-400 hover:text-rose-300 border border-white/[0.08] text-xs font-medium flex items-center gap-1 transition"
                title="Yeni Veri Seti Yükle"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Yeni</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
