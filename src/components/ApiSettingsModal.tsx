import React, { useState, useEffect } from 'react';
import {
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16171B]/55 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E6E2D8] rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        {/* Compact Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E2D8]">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#146C43] font-semibold block">
              BYOK &amp; MODEL YAPILANDIRMASI
            </span>
            <h2 className="font-display text-lg font-bold text-[#16171B]">
              API &amp; Model Ayarları
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#5F6570] hover:text-[#16171B] hover:bg-[#FAF6EA] transition"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Body — fits comfortably above the fold at 1280×712 */}
        <div className="p-5 space-y-4">
          {/* Status Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FDF3D2]/60 border border-[#F3D878] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#16171B]">Gemini 4</span>
              {providerStatus?.geminiConfigured || draft.geminiApiKey.trim().length > 8 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#146C43]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Hazır
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#7D5E00]">
                  <AlertCircle className="w-3.5 h-3.5" /> Anahtar Yok
                </span>
              )}
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-[#FCE6D9]/60 border border-[#F6C3A6] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#16171B]">Claude 5</span>
              {providerStatus?.claudeConfigured || draft.anthropicApiKey.trim().length > 8 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#146C43]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Hazır
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#B84308]">
                  <AlertCircle className="w-3.5 h-3.5" /> Anahtar Yok
                </span>
              )}
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-[#E7F5EC] border border-[#B7DFC7] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#16171B]">Python ML</span>
              {providerStatus?.pythonAvailable ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#146C43]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#B84308]">
                  <AlertCircle className="w-3.5 h-3.5" /> Kontrol Et
                </span>
              )}
            </div>
          </div>

          {/* Gemini 4 */}
          <div className="space-y-2.5 p-3.5 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#16171B] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FDC70C]" />
                Google Gemini 4
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-[#7D5E00] hover:underline"
              >
                AI Studio Anahtarı Al
              </a>
            </div>

            <select
              id="settings-gemini-model"
              value={draft.geminiModel}
              onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
              className="w-full px-3.5 py-2 rounded-full bg-white border border-[#E6E2D8] text-xs text-[#16171B] font-medium focus:outline-none focus:border-[#146C43]"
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
                  placeholder="GEMINI_API_KEY (tarayıcıda saklanır)..."
                  className="w-full px-3.5 py-2 pr-9 rounded-full bg-white border border-[#E6E2D8] text-xs font-mono text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#146C43]"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5F6570] hover:text-[#16171B]"
                >
                  {showGeminiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {draft.geminiApiKey && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, geminiApiKey: '' })}
                  className="p-2 rounded-full bg-white hover:bg-[#FCE6D9] text-[#5F6570] hover:text-[#B84308] border border-[#E6E2D8]"
                  title="Anahtarı temizle"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Claude 5 */}
          <div className="space-y-2.5 p-3.5 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#16171B] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#F0651A]" />
                Anthropic Claude 5
              </label>
              <a
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-[#B84308] hover:underline"
              >
                Claude Console Anahtarı Al
              </a>
            </div>

            <select
              id="settings-claude-model"
              value={draft.claudeModel}
              onChange={(e) => setDraft({ ...draft, claudeModel: e.target.value })}
              className="w-full px-3.5 py-2 rounded-full bg-white border border-[#E6E2D8] text-xs text-[#16171B] font-medium focus:outline-none focus:border-[#F0651A]"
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
                  placeholder="ANTHROPIC_API_KEY (tarayıcıda saklanır)..."
                  className="w-full px-3.5 py-2 pr-9 rounded-full bg-white border border-[#E6E2D8] text-xs font-mono text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#F0651A]"
                />
                <button
                  type="button"
                  onClick={() => setShowClaudeKey((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5F6570] hover:text-[#16171B]"
                >
                  {showClaudeKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {draft.anthropicApiKey && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, anthropicApiKey: '' })}
                  className="p-2 rounded-full bg-white hover:bg-[#FCE6D9] text-[#5F6570] hover:text-[#B84308] border border-[#E6E2D8]"
                  title="Anahtarı temizle"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Fallback + Privacy */}
          <label className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] cursor-pointer gap-3">
            <div>
              <span className="text-xs font-bold text-[#16171B] block">
                Otomatik Yedek Motor (Auto-Fallback)
              </span>
              <span className="text-[11px] text-[#5F6570]">
                Kota veya anahtar hatasında diğer sağlayıcıya ya da Python ML motoruna geçer.
              </span>
            </div>
            <input
              type="checkbox"
              checked={draft.autoFallback}
              onChange={(e) => setDraft({ ...draft, autoFallback: e.target.checked })}
              className="w-4 h-4 accent-[#146C43] rounded flex-shrink-0"
            />
          </label>

          <div className="flex items-start gap-2 text-[11px] text-[#5F6570] px-1">
            <ShieldCheck className="w-4 h-4 text-[#146C43] flex-shrink-0 mt-0.5" />
            <span>
              Anahtarlar yalnızca tarayıcı <code className="font-mono text-[#16171B]">localStorage</code> alanında tutulur ve istek başlığıyla gönderilir; sunucu diskine kaydedilmez.
            </span>
          </div>

          {testMessage && (
            <div className="text-xs text-[#146C43] bg-[#E7F5EC] border border-[#B7DFC7] rounded-xl px-3.5 py-2">
              {testMessage}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-[#E6E2D8] bg-[#FAF6EA] rounded-b-3xl">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-[#146C43] border border-[#146C43] hover:bg-[#146C43] hover:text-white transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>Bağlantıyı Test Et</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-semibold text-[#5F6570] hover:text-[#16171B] transition"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC] transition"
            >
              Ayarları Kaydet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
