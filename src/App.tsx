import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { FileUploadSection } from './components/FileUploadSection';
import { DatasetOverviewCards } from './components/DatasetOverviewCards';
import { ExecutiveReportView } from './components/ExecutiveReportView';
import { DataChatView } from './components/DataChatView';
import { DataVisualizerView } from './components/DataVisualizerView';
import { DataTableStatsView } from './components/DataTableStatsView';
import { MlOpsStudioView } from './components/MlOpsStudioView';
import { WhatIfSimulator } from './components/WhatIfSimulator';
import { RootCauseAnalystView } from './components/RootCauseAnalystView';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { JarvisVoiceAssistantModal } from './components/JarvisVoiceAssistantModal';
import { AuthModal } from './components/AuthModal';
import { ProUpgradeModal } from './components/ProUpgradeModal';
import { AnalysisHistoryModal } from './components/AnalysisHistoryModal';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider, useToast } from './components/ToastContainer';
import { ApiKeyWarningBanner } from './components/ApiKeyWarningBanner';
import {
  AiRuntimeConfig,
  ChatMessage,
  DatasetAnalysisContext,
  EngineMeta,
  EngineMode,
  ProviderStatus,
  WorkspaceTab,
} from './types/data';
import {
  aiFetch,
  buildAiHeaders,
  getActiveModelId,
  getEngineDisplayInfo,
  getStoredAiConfig,
  saveAiConfig,
} from './utils/apiClient';
import {
  downloadPPTXPresentation,
  downloadMarkdownFile,
  downloadHTMLFile,
} from './utils/exportUtils';
import { formatErrorMessage } from './utils/errorMapper';

function MainApp() {
  const [aiConfig, setAiConfig] = useState<AiRuntimeConfig>(() => getStoredAiConfig());
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);

  const [allDatasets, setAllDatasets] = useState<DatasetAnalysisContext[]>([]);
  const [activeDatasetIdx, setActiveDatasetIdx] = useState<number>(0);
  const datasetContext = allDatasets[activeDatasetIdx] || null;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('report');

  const [executiveReport, setExecutiveReport] = useState<string | null>(null);
  const [reportMeta, setReportMeta] = useState<EngineMeta>({});
  const [reportError, setReportError] = useState<string | null>(null);
  const [audioScript, setAudioScript] = useState<string | null>(null);
  const [isReportLoading, setIsReportLoading] = useState<boolean>(false);

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isJarvisOpen, setIsJarvisOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState<{
    id?: string;
    name: string;
    email: string;
    plan?: string;
  } | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('user');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return null;
        }
      }
    }
    return null;
  });

  const [demoProUnlocked, setDemoProUnlocked] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('datagravity_demo_pro') === '1';
    }
    return false;
  });

  const [authToken, setAuthToken] = useState<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem('token') : null
  );
  const [userHistoryList, setUserHistoryList] = useState<any[]>([]);

  const { addToast } = useToast();

  const refreshProviderStatus = useCallback(async (overrideCfg?: AiRuntimeConfig) => {
    const cfg = overrideCfg || aiConfig;
    try {
      const res = await fetch('/api/models', { headers: buildAiHeaders(cfg) });
      const data = await res.json();
      if (data?.status) {
        setProviderStatus(data.status);
      }
    } catch {
      // ignore offline check
    }
  }, [aiConfig]);

  useEffect(() => {
    refreshProviderStatus(aiConfig);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateAiConfig = (next: AiRuntimeConfig) => {
    setAiConfig(next);
    saveAiConfig(next);
  };

  const fetchUserHistory = async (token: string) => {
    try {
      const res = await fetch('/api/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (Array.isArray(data.history)) {
        setUserHistoryList(data.history);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (authToken) {
      fetch('/api/auth/me', { headers: { Authorization: `Bearer ${authToken}` } })
        .then((res) => res.json())
        .then((data) => {
          if (data.user) {
            setCurrentUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
            fetchUserHistory(authToken);
          }
        })
        .catch(() => {});
    }
  }, [authToken]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const generateReport = async (
    ctxOverride?: DatasetAnalysisContext,
    focusArea?: string,
    cfgOverride?: AiRuntimeConfig,
    forcePython = false
  ) => {
    const ctx = ctxOverride || datasetContext;
    if (!ctx) return;
    const cfg = cfgOverride || aiConfig;
    const effectiveCfg: AiRuntimeConfig = forcePython ? { ...cfg, engineMode: 'python' } : cfg;

    setIsReportLoading(true);
    setReportError(null);

    try {
      const data = await aiFetch(
        '/api/analyze',
        {
          dataContext: ctx.contextMarkdown,
          allData: ctx.allData,
          filename: ctx.filename,
          focusArea,
        },
        effectiveCfg
      );

      setExecutiveReport(data.report);
      setAudioScript(data.audioScript || null);
      setReportMeta({
        usedEngine: data.usedEngine || (data.isOffline ? 'python' : effectiveCfg.engineMode),
        usedModel: data.usedModel || getActiveModelId(effectiveCfg),
        latencyMs: data.latencyMs,
        isOffline: Boolean(data.isOffline),
      });

      const info = getEngineDisplayInfo(data.usedEngine || effectiveCfg.engineMode, data.usedModel);
      addToast(
        'success',
        data.isOffline ? 'Python ML Raporu Hazır' : 'Rapor Hazır',
        `${info.modelLabel} ile analiz tamamlandı.`
      );

      if (authToken) {
        fetch('/api/history', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            filename: ctx.filename,
            rowCount: ctx.rowCount,
            columnCount: ctx.columnCount,
            report: data.report,
            usedModel: data.usedModel || info.modelLabel,
          }),
        })
          .then(() => fetchUserHistory(authToken))
          .catch(() => {});
      }
    } catch (err: any) {
      setReportError(err.message || 'Analiz raporu oluşturulamadı.');
      setAudioScript(null);
      addToast('error', 'Rapor Hatası', err.message || 'Analiz tamamlanamadı.');
    } finally {
      setIsReportLoading(false);
    }
  };

  const handleEngineModeChange = (newMode: EngineMode) => {
    const nextCfg: AiRuntimeConfig = { ...aiConfig, engineMode: newMode };
    updateAiConfig(nextCfg);
    if (datasetContext) {
      generateReport(datasetContext, undefined, nextCfg, newMode === 'python');
    }
  };

  const handleUpdateModel = (provider: 'gemini' | 'claude', modelId: string) => {
    const nextCfg: AiRuntimeConfig =
      provider === 'gemini'
        ? { ...aiConfig, geminiModel: modelId }
        : { ...aiConfig, claudeModel: modelId };
    updateAiConfig(nextCfg);
  };

  const handleDatasetLoaded = (context: DatasetAnalysisContext) => {
    setAllDatasets([context]);
    setActiveDatasetIdx(0);
    setExecutiveReport(null);
    setReportError(null);
    setChatHistory([]);
    setActiveTab('report');
    window.scrollTo({ top: 0, behavior: 'auto' });
    generateReport(context, undefined, aiConfig, aiConfig.engineMode === 'python');
  };

  const handleMultipleDatasetsLoaded = (contexts: DatasetAnalysisContext[]) => {
    if (!contexts || contexts.length === 0) return;
    setAllDatasets(contexts);
    setActiveDatasetIdx(0);
    setExecutiveReport(null);
    setReportError(null);
    setChatHistory([]);
    setActiveTab('report');
    window.scrollTo({ top: 0, behavior: 'auto' });
    generateReport(contexts[0], undefined, aiConfig, aiConfig.engineMode === 'python');
    if (contexts.length > 1) {
      addToast('success', `${contexts.length} Veri Seti Yüklendi`, 'Görsel Keşif → Knowledge Graph ile ilişkileri inceleyebilirsiniz.');
    }
  };

  const handleAddDatasets = (newDatasets: DatasetAnalysisContext[]) => {
    setAllDatasets((prev) => [...prev, ...newDatasets]);
    addToast('success', 'Veri Seti Eklendi', `${newDatasets.length} yeni tablo Knowledge Graph ağına dahil edildi.`);
  };

  const handleSelectDatasetIdx = (idx: number) => {
    const target = allDatasets[idx];
    if (!target || idx === activeDatasetIdx) return;
    setActiveDatasetIdx(idx);
    setChatHistory([]);
    setExecutiveReport(null);
    generateReport(target, undefined, aiConfig, aiConfig.engineMode === 'python');
  };

  const handleSendMessage = async (question: string) => {
    if (!datasetContext) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: question,
      timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    };

    setChatHistory((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      const data = await aiFetch(
        '/api/ask',
        {
          dataContext: datasetContext.contextMarkdown,
          allData: datasetContext.allData,
          filename: datasetContext.filename,
          question,
          chatHistory: chatHistory.map((m) => ({ role: m.role, content: m.content })),
        },
        aiConfig
      );

      setChatHistory((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.answer,
          timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          usedEngine: data.usedEngine || (data.isOffline ? 'python' : aiConfig.engineMode),
          usedModel: data.usedModel,
          latencyMs: data.latencyMs,
        },
      ]);
    } catch (err: any) {
      const formatted = formatErrorMessage(err);
      setChatHistory((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `**${formatted.title}:** ${formatted.message}`,
          timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleAskQuestionFromView = (questionText: string) => {
    setActiveTab('chat');
    handleSendMessage(questionText);
  };

  const handleReset = () => {
    setAllDatasets([]);
    setActiveDatasetIdx(0);
    setExecutiveReport(null);
    setReportMeta({});
    setReportError(null);
    setChatHistory([]);
    setActiveTab('report');
  };

  const handleLoginSuccess = (user: any, token: string) => {
    setCurrentUser(user);
    setAuthToken(token);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    addToast('success', 'Giriş Başarılı', `Hoş geldiniz, ${user.name}`);
    fetchUserHistory(token);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUserHistoryList([]);
  };

  const handleUpgradeToProSuccess = async () => {
    if (authToken) {
      try {
        const res = await fetch('/api/auth/upgrade-pro', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = await res.json();
        if (data.user) {
          setCurrentUser(data.user);
          localStorage.setItem('user', JSON.stringify(data.user));
        }
      } catch {
        // fall through to demo unlock
      }
    }
    setDemoProUnlocked(true);
    localStorage.setItem('datagravity_demo_pro', '1');
    addToast('success', 'Pro Özellikler Aktif', 'Jarvis Sesli Asistan ve tüm gelişmiş özellikler açıldı.');
  };

  const hasAnyCloudKey =
    Boolean(providerStatus?.geminiConfigured) ||
    Boolean(providerStatus?.claudeConfigured) ||
    aiConfig.geminiApiKey.trim().length > 8 ||
    aiConfig.anthropicApiKey.trim().length > 8;

  const activeEngineLabel = getEngineDisplayInfo(
    reportMeta.usedEngine || aiConfig.engineMode,
    reportMeta.usedModel || getActiveModelId(aiConfig)
  ).modelLabel;

  return (
    <div className="min-h-screen text-[#16171B] flex flex-col font-sans selection:bg-[#FDC70C] selection:text-[#16171B]">
      <Navbar
        currentFilename={datasetContext?.filename}
        rowCount={datasetContext?.rowCount}
        columnCount={datasetContext?.columnCount}
        allDatasets={allDatasets}
        activeDatasetIdx={activeDatasetIdx}
        onSelectDatasetIdx={handleSelectDatasetIdx}
        onReset={handleReset}
        onExportReport={executiveReport ? () => window.print() : undefined}
        onExportPPTX={
          executiveReport
            ? () =>
                downloadPPTXPresentation(
                  executiveReport,
                  `${datasetContext?.filename || 'rapor'}_sunum.pptx`,
                  datasetContext?.filename,
                  activeEngineLabel
                )
            : undefined
        }
        onExportMarkdown={
          executiveReport
            ? () => downloadMarkdownFile(executiveReport, `${datasetContext?.filename || 'rapor'}_rapor.md`)
            : undefined
        }
        onExportHTML={
          executiveReport
            ? () =>
                downloadHTMLFile(
                  executiveReport,
                  `${datasetContext?.filename || 'rapor'}_rapor.html`,
                  `${datasetContext?.filename || 'DataGravity'} — Yönetici Raporu`,
                  activeEngineLabel
                )
            : undefined
        }
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenJarvis={() => {
          if (currentUser?.plan === 'pro' || demoProUnlocked) {
            setIsJarvisOpen(true);
          } else {
            setIsProModalOpen(true);
          }
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        user={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
        onOpenProModal={() => setIsProModalOpen(true)}
        onLogout={handleLogout}
        aiConfig={aiConfig}
        setEngineMode={handleEngineModeChange}
        providerStatus={providerStatus}
      />

      <ApiSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={aiConfig}
        onSaveConfig={updateAiConfig}
        providerStatus={providerStatus}
        onRefreshStatus={refreshProviderStatus}
      />

      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectTab={setActiveTab}
        onSwitchEngine={handleEngineModeChange}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onResetDataset={datasetContext ? handleReset : undefined}
        onTriggerPPTXExport={
          executiveReport
            ? () =>
                downloadPPTXPresentation(
                  executiveReport,
                  `${datasetContext?.filename || 'rapor'}_sunum.pptx`,
                  datasetContext?.filename,
                  activeEngineLabel
                )
            : undefined
        }
      />

      <JarvisVoiceAssistantModal
        isOpen={isJarvisOpen}
        onClose={() => setIsJarvisOpen(false)}
        context={datasetContext}
        aiConfig={aiConfig}
        onSelectTab={setActiveTab}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      <ProUpgradeModal
        isOpen={isProModalOpen}
        onClose={() => setIsProModalOpen(false)}
        onUpgradeSuccess={handleUpgradeToProSuccess}
      />

      <AnalysisHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        historyList={userHistoryList}
        onSelectHistoryItem={(item) => {
          if (!datasetContext) {
            setAllDatasets([
              {
                filename: item.filename,
                rowCount: item.rowCount || 0,
                columnCount: item.columnCount || 0,
                columns: [],
                numericStats: [],
                categoricalStats: [],
                headRows: [],
                allData: [],
                contextMarkdown: `Kayıtlı geçmiş rapor: ${item.filename}`,
              },
            ]);
            setActiveDatasetIdx(0);
          }
          setExecutiveReport(item.report);
          setReportMeta({ usedModel: item.usedModel });
          setActiveTab('report');
          addToast('success', 'Geçmiş Rapor Yüklendi', item.filename);
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <ApiKeyWarningBanner
          hasKey={hasAnyCloudKey}
          engineMode={aiConfig.engineMode}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onSwitchToPython={() => handleEngineModeChange('python')}
        />

        {!datasetContext ? (
          <FileUploadSection
            onDatasetLoaded={handleDatasetLoaded}
            onDatasetsLoaded={handleMultipleDatasetsLoaded}
            isLoading={isReportLoading}
            setIsLoading={setIsReportLoading}
            aiConfig={aiConfig}
            setEngineMode={handleEngineModeChange}
            onUpdateModel={handleUpdateModel}
          />
        ) : (
          <div className="space-y-6">
            <DatasetOverviewCards context={datasetContext} aiConfig={aiConfig} />

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {activeTab === 'report' && (
                  <ExecutiveReportView
                    context={datasetContext}
                    aiConfig={aiConfig}
                    providerStatus={providerStatus}
                    reportText={executiveReport}
                    reportMeta={reportMeta}
                    reportError={reportError}
                    audioScript={audioScript}
                    isLoading={isReportLoading}
                    onGenerateReport={(focus) =>
                      generateReport(datasetContext, focus, aiConfig, aiConfig.engineMode === 'python')
                    }
                    onGenerateOfflineReport={() =>
                      generateReport(datasetContext, undefined, aiConfig, true)
                    }
                    onAskQuestionAboutSection={handleAskQuestionFromView}
                  />
                )}

                {activeTab === 'chat' && (
                  <DataChatView
                    context={datasetContext}
                    chatHistory={chatHistory}
                    onSendMessage={handleSendMessage}
                    onClearHistory={() => setChatHistory([])}
                    isLoading={isChatLoading}
                  />
                )}

                {activeTab === 'charts' && (
                  <DataVisualizerView
                    context={datasetContext}
                    allDatasets={allDatasets}
                    onAddDatasets={handleAddDatasets}
                    aiConfig={aiConfig}
                    onAskQuestion={handleAskQuestionFromView}
                  />
                )}

                {activeTab === 'insights' && (
                  <div className="space-y-6">
                    <WhatIfSimulator context={datasetContext} aiConfig={aiConfig} />
                    <RootCauseAnalystView context={datasetContext} aiConfig={aiConfig} />
                  </div>
                )}

                {activeTab === 'table' && (
                  <DataTableStatsView context={datasetContext} aiConfig={aiConfig} />
                )}

                {activeTab === 'mlops' && (
                  <MlOpsStudioView context={datasetContext} aiConfig={aiConfig} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </main>

      <footer className="mt-10 bg-[#16171B] text-[#B7BBC4] border-t border-[#262830]">
        <div className="tri-divider opacity-90" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-[#FDC70C] inline-flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" aria-hidden="true">
                <path
                  d="M6 17v-5m6 5V7m6 10v-3"
                  stroke="#146C43"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="font-display font-bold text-[#FFF9EC]">DataGravity AI</span>
            <span className="font-mono text-[11px] text-[#7C828D]">v3.0</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FDC70C]" /> Gemini 4 Carbon
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F0651A]" /> Claude 5 Fable / Opus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34C38F]" /> Python ML
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <MainApp />
      </ToastProvider>
    </ErrorBoundary>
  );
}
