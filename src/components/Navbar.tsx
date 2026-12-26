import React, { useState, useRef, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  RotateCcw,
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
  Settings,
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

const TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'report', label: 'Yönetici Raporu' },
  { id: 'chat', label: 'Veri Danışmanı' },
  { id: 'charts', label: 'Görsel Keşif' },
  { id: 'insights', label: 'Simülasyon & Kök Neden' },
  { id: 'table', label: 'Veri Stüdyosu' },
  { id: 'mlops', label: 'Kod & ML MLOps' },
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
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E6E2D8]">
      {/* Tier 1: Global Editorial Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Circular Gold/Green Brand Emblem */}
          <button
            type="button"
            onClick={currentFilename ? onReset : undefined}
            className={`flex items-center gap-2.5 flex-shrink-0 text-left ${
              currentFilename ? 'cursor-pointer' : 'cursor-default'
            }`}
            title={currentFilename ? 'Ana sayfaya dön' : 'DataGravity AI'}
          >
            <span className="w-9 h-9 rounded-full bg-[#FDC70C] flex items-center justify-center flex-shrink-0 border border-[#EAB400]">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
                <path
                  d="M6 17v-5m6 5V7m6 10v-3"
                  stroke="#146C43"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="flex items-baseline gap-1.5">
              <span className="font-display font-bold text-base tracking-tight text-[#16171B]">
                DataGravity
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#146C43] font-medium">
                v3.0
              </span>
            </span>
          </button>

          {/* Center: Tri-Engine Pill Switcher + Command Search */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center p-1 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-[11px] font-semibold">
              <button
                id="engine-gemini-btn"
                type="button"
                onClick={() => setEngineMode('gemini')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition whitespace-nowrap ${
                  aiConfig.engineMode === 'gemini'
                    ? 'bg-[#FDC70C] text-[#16171B]'
                    : 'text-[#5F6570] hover:text-[#16171B]'
                }`}
                title="Google Gemini 4 (Carbon / Neon / Helium)"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    aiConfig.engineMode === 'gemini' ? 'bg-[#16171B]' : 'bg-[#FDC70C]'
                  }`}
                />
                <span className="hidden sm:inline">Gemini 4</span>
                <span className="sm:hidden">G4</span>
              </button>
              <button
                id="engine-claude-btn"
                type="button"
                onClick={() => setEngineMode('claude')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition whitespace-nowrap ${
                  aiConfig.engineMode === 'claude'
                    ? 'bg-[#F0651A] text-white'
                    : 'text-[#5F6570] hover:text-[#16171B]'
                }`}
                title="Anthropic Claude 5 (Fable 5.2 / Opus 5.6 / Sonnet 5.6)"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    aiConfig.engineMode === 'claude' ? 'bg-white' : 'bg-[#F0651A]'
                  }`}
                />
                <span className="hidden sm:inline">Claude 5</span>
                <span className="sm:hidden">C5</span>
              </button>
              <button
                id="engine-python-btn"
                type="button"
                onClick={() => setEngineMode('python')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition whitespace-nowrap ${
                  aiConfig.engineMode === 'python'
                    ? 'bg-[#146C43] text-white'
                    : 'text-[#5F6570] hover:text-[#16171B]'
                }`}
                title="Lokal Python ML Motoru (Pandas / Scikit-Learn)"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    aiConfig.engineMode === 'python' ? 'bg-white' : 'bg-[#146C43]'
                  }`}
                />
                <span className="hidden sm:inline">Python ML</span>
                <span className="sm:hidden">ML</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="hidden xl:flex items-center justify-between w-44 h-8 px-3 rounded-full bg-white hover:bg-[#FAF6EA] border border-[#E6E2D8] text-[#5F6570] text-xs transition"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Search className="w-3.5 h-3.5 text-[#7C828D]" />
                <span>Komut ara</span>
              </span>
              <kbd className="text-[10px] font-mono text-[#7C828D]">Ctrl K</kbd>
            </button>
          </div>

          {/* Right: DataAIT Tiered CTA Cluster (Orange text -> Gold pill -> Charcoal pill) */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={onOpenJarvis}
              className="h-9 px-2.5 rounded-full text-[#F0651A] hover:bg-[#FCE6D9] text-xs font-semibold flex items-center gap-1.5 transition"
              title="Jarvis Sesli Asistan"
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Jarvis</span>
            </button>

            <button
              id="open-settings-btn"
              type="button"
              onClick={onOpenSettings}
              className="h-9 px-3.5 rounded-full bg-[#FDC70C] hover:bg-[#F2BA00] text-[#16171B] text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
              title="API Anahtarları & Model Seçimi"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  aiConfig.engineMode === 'python'
                    ? 'bg-[#146C43]'
                    : hasAnyCloudKey
                    ? 'bg-[#16171B]'
                    : 'bg-[#F0651A]'
                }`}
              />
              <span className="hidden md:inline font-mono text-[11px]">{activeInfo.shortName}</span>
              <Settings className="w-3.5 h-3.5" />
            </button>

            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenHistoryModal}
                  className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-[#FAF6EA] hover:bg-[#F2ECDC] border border-[#E6E2D8] text-[#16171B] transition"
                  title="Geçmiş Analizlerim"
                >
                  <History className="w-3.5 h-3.5" />
                </button>
                <div className="hidden md:flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#16171B] text-[#FFF9EC] text-xs font-medium">
                  <User className="w-3.5 h-3.5 text-[#FDC70C]" />
                  <span className="max-w-[90px] truncate">{user.name}</span>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-9 h-9 rounded-full bg-white hover:bg-[#FCE6D9] text-[#5F6570] hover:text-[#B84308] border border-[#E6E2D8] flex items-center justify-center transition"
                  title="Çıkış Yap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="h-9 px-4 rounded-full bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC] text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Giriş Yap</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tier 2: Workspace Navigation Bar */}
      {currentFilename && (
        <div className="border-t border-[#E6E2D8] bg-[#FFF9EC]/95">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between gap-3">
            <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none h-full">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}-btn`}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-full px-3 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
                      isActive
                        ? 'border-[#146C43] text-[#146C43]'
                        : 'border-transparent text-[#5F6570] hover:text-[#16171B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 flex-shrink-0">
              {allDatasets.length > 1 ? (
                <div className="relative hidden md:block" ref={datasetRef}>
                  <button
                    type="button"
                    onClick={() => setShowDatasetDropdown((v) => !v)}
                    className="h-7 px-3 rounded-full bg-white hover:bg-[#FAF6EA] border border-[#E6E2D8] text-[11px] font-mono text-[#16171B] flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-3 h-3 text-[#146C43]" />
                    <span className="max-w-[115px] truncate">{currentFilename}</span>
                    <ChevronDown className="w-3 h-3 text-[#5F6570]" />
                  </button>
                  {showDatasetDropdown && (
                    <div className="absolute right-0 mt-1.5 w-64 bg-white border border-[#E6E2D8] rounded-2xl shadow-lg p-1.5 z-50 space-y-0.5 animate-fadeIn">
                      {allDatasets.map((ds, idx) => (
                        <button
                          key={`${ds.filename}-${idx}`}
                          type="button"
                          onClick={() => {
                            onSelectDatasetIdx(idx);
                            setShowDatasetDropdown(false);
                          }}
                          className={`w-full px-3 py-2 text-left rounded-xl text-xs flex items-center justify-between transition ${
                            idx === activeDatasetIdx
                              ? 'bg-[#E7F5EC] text-[#146C43] font-semibold'
                              : 'text-[#16171B] hover:bg-[#FAF6EA]'
                          }`}
                        >
                          <span className="truncate">{ds.filename}</span>
                          <span className="text-[10px] font-mono text-[#5F6570] ml-2 tabular-nums">
                            {ds.rowCount}×{ds.columnCount}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden lg:flex items-center gap-1.5 px-3 h-7 rounded-full bg-white border border-[#E6E2D8] text-[11px] font-mono text-[#5F6570]">
                  <span className="max-w-[130px] truncate text-[#16171B] font-medium">
                    {currentFilename}
                  </span>
                  <span className="tabular-nums text-[#146C43]">
                    {rowCount}×{columnCount}
                  </span>
                </div>
              )}

              <div className="relative" ref={exportRef}>
                <button
                  type="button"
                  onClick={() => setShowExportDropdown((v) => !v)}
                  className="h-7 px-3 rounded-full border border-[#146C43] text-[#146C43] hover:bg-[#146C43] hover:text-white text-[11px] font-semibold flex items-center gap-1 transition whitespace-nowrap"
                >
                  <Download className="w-3 h-3" />
                  <span className="hidden sm:inline">Dışa Aktar</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
                {showExportDropdown && (
                  <div className="absolute right-0 mt-1.5 w-52 bg-white border border-[#E6E2D8] rounded-2xl shadow-lg p-1.5 z-50 space-y-0.5 animate-fadeIn">
                    {onExportPPTX && (
                      <button
                        type="button"
                        onClick={() => {
                          onExportPPTX();
                          setShowExportDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#16171B] hover:bg-[#FDF3D2] rounded-xl flex items-center gap-2 font-medium"
                      >
                        <Presentation className="w-3.5 h-3.5 text-[#B88600]" />
                        <span>PowerPoint (.pptx)</span>
                      </button>
                    )}
                    {onExportMarkdown && (
                      <button
                        type="button"
                        onClick={() => {
                          onExportMarkdown();
                          setShowExportDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#16171B] hover:bg-[#FAF6EA] rounded-xl flex items-center gap-2"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#F0651A]" />
                        <span>Markdown (.md)</span>
                      </button>
                    )}
                    {onExportHTML && (
                      <button
                        type="button"
                        onClick={() => {
                          onExportHTML();
                          setShowExportDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#16171B] hover:bg-[#E7F5EC] rounded-xl flex items-center gap-2"
                      >
                        <Globe className="w-3.5 h-3.5 text-[#146C43]" />
                        <span>HTML Raporu (.html)</span>
                      </button>
                    )}
                    {onExportReport && (
                      <button
                        type="button"
                        onClick={() => {
                          onExportReport();
                          setShowExportDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#16171B] hover:bg-[#FAF6EA] rounded-xl flex items-center gap-2 border-t border-[#E6E2D8] mt-1 pt-2"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#5F6570]" />
                        <span>PDF / Yazdır</span>
                      </button>
                    )}
                    {!onExportPPTX && !onExportReport && (
                      <div className="px-3 py-2 text-[11px] text-[#5F6570] text-center">
                        Rapor hazır olduğunda aktif olur
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onReset}
                className="h-7 px-3 rounded-full bg-white hover:bg-[#FCE6D9] text-[#5F6570] hover:text-[#B84308] border border-[#E6E2D8] text-[11px] font-medium flex items-center gap-1 transition whitespace-nowrap"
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
