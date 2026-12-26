import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Trash2, HelpCircle, Download, Loader2 } from 'lucide-react';
import { ChatMessage, DatasetAnalysisContext } from '../types/data';
import { downloadMarkdownFile } from '../utils/exportUtils';
import { getEngineDisplayInfo } from '../utils/apiClient';

interface DataChatViewProps {
  context: DatasetAnalysisContext;
  chatHistory: ChatMessage[];
  onSendMessage: (question: string) => Promise<void>;
  onClearHistory: () => void;
  isLoading: boolean;
}

export const DataChatView: React.FC<DataChatViewProps> = ({
  context,
  chatHistory,
  onSendMessage,
  onClearHistory,
  isLoading,
}) => {
  const [inputQuestion, setInputQuestion] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuestion.trim() || isLoading) return;
    const q = inputQuestion.trim();
    setInputQuestion('');
    onSendMessage(q);
  };

  const handleExportChat = () => {
    const md = chatHistory
      .map(
        (m) =>
          `### ${m.role === 'user' ? 'Kullanıcı' : 'Veri Danışmanı'} (${m.timestamp})\n\n${m.content}`
      )
      .join('\n\n---\n\n');
    downloadMarkdownFile(
      `# ${context.filename} — Veri Sohbeti\n\n${md}`,
      `${context.filename}_sohbet.md`
    );
  };

  const suggestedChips = [
    'Bu veri setinde aykırı (outlier) değerler var mı?',
    'Sayısal sütunların ortalama ve medyan değerleri nelerdir?',
    'Sütunlar arasındaki en güçlü korelasyon hangisi?',
    'Bu verilerle hangi ML modeli en iyi sonucu verir?',
  ];

  return (
    <div className="surface-card rounded-2xl flex flex-col h-[640px] overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#E6E2D8] bg-white flex items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#146C43] font-semibold block">
            VERİ DANIŞMANI
          </span>
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-display text-lg font-bold text-[#16171B]">
              Etkileşimli Analiz Sohbeti
            </h2>
            <span className="text-[11px] text-[#5F6570] font-mono hidden sm:inline">
              {context.filename}
            </span>
          </div>
        </div>

        {chatHistory.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#16171B] bg-[#FAF6EA] hover:bg-[#F2ECDC] border border-[#E6E2D8] transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dışa Aktar</span>
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#5F6570] hover:text-[#B84308] bg-white hover:bg-[#FCE6D9] border border-[#E6E2D8] transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Temizle</span>
            </button>
          </div>
        )}
      </div>

      {/* Suggestion Pills */}
      <div className="px-6 py-3 border-b border-[#E6E2D8] bg-[#FAF6EA] overflow-x-auto scrollbar-none flex items-center gap-2">
        {suggestedChips.map((chip, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => !isLoading && onSendMessage(chip)}
            disabled={isLoading}
            className="px-3.5 py-1.5 rounded-full bg-white hover:bg-[#FDF3D2] border border-[#E6E2D8] text-[#16171B] text-[11px] font-medium whitespace-nowrap transition flex-shrink-0"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FFFDF8]">
        {chatHistory.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
            <HelpCircle className="w-8 h-8 text-[#B7B0A0]" />
            <div className="max-w-sm space-y-1">
              <h3 className="font-display text-base font-bold text-[#16171B]">
                Veriniz hakkında soru sorun
              </h3>
              <p className="text-xs text-[#5F6570]">
                Ortalama, korelasyon, anomali veya stratejik öneriler isteyin. Yanıtlar aktif motora göre üretilir.
              </p>
            </div>
          </div>
        )}

        {chatHistory.map((msg) => {
          const badge = msg.usedEngine ? getEngineDisplayInfo(msg.usedEngine, msg.usedModel) : null;
          return (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#16171B] text-[#FFF9EC] font-medium rounded-tr-sm'
                    : msg.isError
                    ? 'bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] rounded-tl-sm'
                    : 'bg-[#FAF6EA] border border-[#E6E2D8] text-[#16171B] rounded-tl-sm'
                }`}
              >
                <div className={msg.role === 'user' ? '' : 'editorial-prose text-xs max-w-none'}>
                  {msg.role === 'user' ? msg.content : <ReactMarkdown>{msg.content}</ReactMarkdown>}
                </div>

                <div
                  className={`flex items-center gap-3 mt-2 text-[10px] font-mono ${
                    msg.role === 'user'
                      ? 'text-[#FDC70C] justify-end'
                      : 'text-[#5F6570] justify-between'
                  }`}
                >
                  {badge && !msg.isError && <span className="truncate">{badge.modelLabel}</span>}
                  <span className="tabular-nums">
                    {msg.timestamp}
                    {msg.latencyMs ? ` · ${msg.latencyMs}ms` : ''}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] text-xs text-[#5F6570]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#146C43]" />
              <span>Veriler inceleniyor...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-[#E6E2D8] bg-white">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputQuestion}
            onChange={(e) => setInputQuestion(e.target.value)}
            placeholder="Veri setiniz hakkında bir soru yazın..."
            disabled={isLoading}
            className="flex-1 bg-[#FAF6EA] border border-[#E6E2D8] rounded-full px-5 py-2.5 text-xs text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#146C43] transition"
          />
          <button
            type="submit"
            disabled={!inputQuestion.trim() || isLoading}
            className="px-5 py-2.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] disabled:opacity-40 text-[#FFF9EC] text-xs font-semibold transition inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gönder</span>
          </button>
        </div>
      </form>
    </div>
  );
};
