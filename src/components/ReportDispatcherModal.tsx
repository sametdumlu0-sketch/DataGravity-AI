import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Send,
  RefreshCw,
  X,
  MessageSquare,
  Mail,
  CheckCircle2,
  AlertTriangle,
  Share2,
} from 'lucide-react';
import { AiRuntimeConfig } from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';

interface ReportDispatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportText: string;
  filename?: string;
  aiConfig: AiRuntimeConfig;
}

export const ReportDispatcherModal: React.FC<ReportDispatcherModalProps> = ({
  isOpen,
  onClose,
  reportText,
  filename,
  aiConfig,
}) => {
  const [targetType, setTargetType] = useState<'slack' | 'email'>('slack');
  const [targetUrl, setTargetUrl] = useState('');
  const [isDispatching, setIsDispatching] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formattedPayload, setFormattedPayload] = useState<any | null>(null);

  if (!isOpen) return null;

  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  const handleDispatch = async () => {
    setIsDispatching(true);
    setError(null);
    setResultMessage(null);
    setFormattedPayload(null);

    try {
      const data = await aiFetch(
        '/api/dispatch-report',
        { targetType, targetUrl, reportText, filename },
        aiConfig
      );
      setResultMessage(data.message || 'Rapor hazırlandı!');
      setFormattedPayload(data.dispatchPayload);
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 }, colors: ['#0ea5e9', '#10b981', '#f59e0b'] });
    } catch (err: any) {
      setError(err.message || 'Rapor iletilemedi.');
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#11151E] border border-white/10 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white">
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pb-3 border-b border-white/[0.08]">
          <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Rapor Dağıtıcı (Slack / E-posta)</h3>
            <p className="text-xs text-slate-400">{engineInfo.modelLabel} ile özet formatı hazırlar</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTargetType('slack')}
            className={`p-3 rounded-xl border text-left flex items-center gap-2.5 text-xs font-semibold transition ${
              targetType === 'slack'
                ? 'bg-sky-500/12 border-sky-500/40 text-sky-200'
                : 'bg-[#0B0E15] border-white/[0.07] text-slate-400'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-sky-400" />
            <span>Slack</span>
          </button>
          <button
            type="button"
            onClick={() => setTargetType('email')}
            className={`p-3 rounded-xl border text-left flex items-center gap-2.5 text-xs font-semibold transition ${
              targetType === 'email'
                ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-200'
                : 'bg-[#0B0E15] border-white/[0.07] text-slate-400'
            }`}
          >
            <Mail className="w-4 h-4 text-emerald-400" />
            <span>E-posta Özeti</span>
          </button>
        </div>

        <input
          type="text"
          value={targetUrl}
          onChange={(e) => setTargetUrl(e.target.value)}
          placeholder="Slack Webhook URL (opsiyonel — boş bırakılırsa önizleme üretilir)"
          className="w-full bg-[#0B0E15] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
        />

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {resultMessage && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{resultMessage}</span>
          </div>
        )}
        {formattedPayload?.formattedMessage && (
          <pre className="bg-[#0B0E15] border border-white/[0.08] rounded-xl p-3.5 text-xs text-slate-300 whitespace-pre-wrap max-h-44 overflow-y-auto font-sans">
            {formattedPayload.formattedMessage}
          </pre>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-xs text-slate-400 hover:text-white">
            Kapat
          </button>
          <button
            type="button"
            onClick={handleDispatch}
            disabled={isDispatching}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] font-bold text-xs transition"
          >
            {isDispatching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>{isDispatching ? 'Hazırlanıyor...' : 'Hazırla ve Paylaş'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
