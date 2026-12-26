import React, { useState, useEffect } from 'react';
import {
  X,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Cpu,
  Terminal,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AiRuntimeConfig, ProviderStatus } from '../types/data';
import { GEMINI_MODEL_OPTIONS, CLAUDE_MODEL_OPTIONS, buildAiHeaders } from '../utils/apiClient';

interface ApiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: AiRuntimeConfig;
  onSaveConfig: (next: AiRuntimeConfig) => void;
  providerStatus: ProviderStatus | null;
  onRefreshStatus: (override?: AiRuntimeConfig) => Promise<void>;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  providerStatus,
  onRefreshStatus,
}) => {
  const [draft, setDraft] = useState<AiRuntimeConfig>(config);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showClaudeKey, setShowClaudeKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
      setTestMessage(null);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveConfig(draft);
    onRefreshStatus(draft);
    onClose();
  };

  const handleTest = async () => {
    setTesting(true);
    setTestMessage(null);
    try {
      const res = await fetch('/api/check-key', {
        headers: buildAiHeaders(draft),
      });
      const data = await res.json();
      await onRefreshStatus(draft);
      setTestMessage(data.message || 'Durum güncellendi.');
    } catch {
      setTestMessage('Sunucu bağlantısı kontrol edilemedi.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#11151E] border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-500/12 border border-sky-500/25 text-sky-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">API & Model Ayarları</h2>
              <p className="text-xs text-slate-400">
                Google Gemini 4, Anthropic Claude 5 ve Python ML yapılandırması
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] transition"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Provider Status Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[#0B0E15] border border-white/[0.07] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-semibold text-slate-200">Gemini 4</span>
              </div>
              {providerStatus?.geminiConfigured || draft.geminiApiKey.trim().length > 8 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Hazır
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <AlertCircle className="w-3.5 h-3.5" /> Anahtar Yok
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-[#0B0E15] border border-white/[0.07] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-semibold text-slate-200">Claude 5</span>
              </div>
              {providerStatus?.claudeConfigured || draft.anthropicApiKey.trim().length > 8 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Hazır
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <AlertCircle className="w-3.5 h-3.5" /> Anahtar Yok
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-[#0B0E15] border border-white/[0.07] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-semibold text-slate-200">Python ML</span>
              </div>
              {providerStatus?.pythonAvailable ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400">
                  <AlertCircle className="w-3.5 h-3.5" /> Kontrol Et
                </span>
              )}
            </div>
          </div>

          {/* Gemini 4 Configuration */}
          <div className="space-y-3 p-4 rounded-xl bg-[#0B0E15] border border-white/[0.07]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-sky-300 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" /> Google Gemini 4 Model & API Anahtarı
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-sky-400 hover:underline"
              >
                AI Studio Anahtarı Al
              </a>
            </div>

            <select
              id="settings-gemini-model"
              value={draft.geminiModel}
              onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#11151E] border border-white/10 text-xs text-slate-100 font-medium focus:outline-none focus:border-sky-500"
            >
              {GEMINI_MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.id}) — {m.badge} · {m.contextWindow}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  id="settings-gemini-key"
                  type={showGeminiKey ? 'text' : 'password'}
                  value={draft.geminiApiKey}
                  onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                  placeholder="Sunucu .env anahtarını geçersiz kılmak için GEMINI_API_KEY girin..."
                  className="w-full px-3 py-2 pr-9 rounded-lg bg-[#11151E] border border-white/10 text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showGeminiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {draft.geminiApiKey && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, geminiApiKey: '' })}
                  className="p-2 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 text-slate-400 hover:text-rose-300 border border-white/[0.08]"
                  title="Anahtarı temizle"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Claude 5 Configuration */}
          <div className="space-y-3 p-4 rounded-xl bg-[#0B0E15] border border-white/[0.07]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-amber-300 flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5" /> Anthropic Claude 5 Model & API Anahtarı
              </label>
              <a
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-amber-400 hover:underline"
              >
                Claude Console Anahtarı Al
              </a>
            </div>

            <select
              id="settings-claude-model"
              value={draft.claudeModel}
              onChange={(e) => setDraft({ ...draft, claudeModel: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#11151E] border border-white/10 text-xs text-slate-100 font-medium focus:outline-none focus:border-amber-500"
            >
              {CLAUDE_MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.id}) — {m.badge} · {m.contextWindow}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  id="settings-claude-key"
                  type={showClaudeKey ? 'text' : 'password'}
                  value={draft.anthropicApiKey}
                  onChange={(e) => setDraft({ ...draft, anthropicApiKey: e.target.value })}
                  placeholder="Sunucu .env anahtarını geçersiz kılmak için ANTHROPIC_API_KEY girin..."
                  className="w-full px-3 py-2 pr-9 rounded-lg bg-[#11151E] border border-white/10 text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowClaudeKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showClaudeKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {draft.anthropicApiKey && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, anthropicApiKey: '' })}
                  className="p-2 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 text-slate-400 hover:text-rose-300 border border-white/[0.08]"
                  title="Anahtarı temizle"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Fallback toggle */}
          <label className="flex items-center justify-between p-4 rounded-xl bg-[#0B0E15] border border-white/[0.07] cursor-pointer">
            <div>
              <span className="text-xs font-bold text-slate-200 block">
                Otomatik Yedek Motor (Auto-Fallback)
              </span>
              <span className="text-[11px] text-slate-400">
                Kota aşımı veya anahtar hatasında otomatik olarak diğer AI sağlayıcısına veya Python ML motoruna geçer.
              </span>
            </div>
            <input
              type="checkbox"
              checked={draft.autoFallback}
              onChange={(e) => setDraft({ ...draft, autoFallback: e.target.checked })}
              className="w-4 h-4 accent-sky-500 rounded"
            />
          </label>

          {/* Privacy note */}
          <div className="flex items-start gap-2.5 text-[11px] text-slate-400 bg-white/[0.02] border border-white/[0.06] rounded-lg p-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span>
              Tarayıcıda girdiğiniz API anahtarları yalnızca kendi <code className="font-mono text-slate-300">localStorage</code> alanınızda saklanır, sunucu diskine kaydedilmez ve sadece istek başlığı olarak iletilir.
            </span>
          </div>

          {testMessage && (
            <div className="text-xs text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-lg px-3 py-2">
              {testMessage}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/[0.08] bg-[#0B0E15]">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>Bağlantıyı Test Et</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-200 transition"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-lg text-xs font-bold bg-sky-500 hover:bg-sky-400 text-[#090B10] transition"
            >
              Ayarları Kaydet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
