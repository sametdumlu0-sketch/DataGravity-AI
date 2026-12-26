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
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FDC70C', '#F0651A', '#146C43'],
      });
    } catch (err: any) {
      setError(err.message || 'Rapor iletilemedi.');
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16171B]/55 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E6E2D8] rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#5F6570] hover:text-[#16171B] hover:bg-[#FAF6EA]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="pb-3 border-b border-[#E6E2D8]">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B84308] font-semibold block">
            RAPOR DAĞITICI
          </span>
          <h3 className="font-display text-lg font-bold text-[#16171B]">Slack / E-posta Özeti</h3>
          <p className="text-xs text-[#5F6570]">{engineInfo.modelLabel} ile özet formatı hazırlar</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTargetType('slack')}
            className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 text-xs font-semibold transition ${
              targetType === 'slack'
                ? 'bg-[#16171B] border-[#16171B] text-[#FFF9EC]'
                : 'bg-[#FAF6EA] border-[#E6E2D8] text-[#5F6570]'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-[#FDC70C]" />
            <span>Slack</span>
          </button>
          <button
            type="button"
            onClick={() => setTargetType('email')}
            className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 text-xs font-semibold transition ${
              targetType === 'email'
                ? 'bg-[#146C43] border-[#146C43] text-white'
                : 'bg-[#FAF6EA] border-[#E6E2D8] text-[#5F6570]'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>E-posta Özeti</span>
          </button>
        </div>

        <input
          type="text"
          value={targetUrl}
          onChange={(e) => setTargetUrl(e.target.value)}
          placeholder="Slack Webhook URL (opsiyonel — boş bırakılırsa önizleme üretilir)"
          className="w-full bg-[#FAF6EA] border border-[#E6E2D8] rounded-full px-4 py-2.5 text-xs font-mono text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#146C43]"
        />

        {error && (
          <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {resultMessage && (
          <div className="p-3 rounded-xl bg-[#E7F5EC] border border-[#B7DFC7] text-[#146C43] text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{resultMessage}</span>
          </div>
        )}
        {formattedPayload?.formattedMessage && (
          <pre className="bg-[#FAF6EA] border border-[#E6E2D8] rounded-2xl p-4 text-xs text-[#16171B] whitespace-pre-wrap max-h-44 overflow-y-auto font-sans">
            {formattedPayload.formattedMessage}
          </pre>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-semibold text-[#5F6570] hover:text-[#16171B]"
          >
            Kapat
          </button>
          <button
            type="button"
            onClick={handleDispatch}
            disabled={isDispatching}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#16171B] hover:bg-[#2A2C34] disabled:opacity-50 text-[#FFF9EC] font-semibold text-xs transition"
          >
            {isDispatching ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FDC70C]" />
            ) : (
              <Send className="w-3.5 h-3.5 text-[#FDC70C]" />
            )}
            <span>{isDispatching ? 'Hazırlanıyor...' : 'Hazırla ve Paylaş'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
