import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Send,
  Bot,
  User,
  Trash2,
  HelpCircle,
  Download,
  Loader2,
} from 'lucide-react';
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
      .map((m) => `### ${m.role === 'user' ? 'Kullanıcı' : 'Veri Danışmanı'} (${m.timestamp})\n\n${m.content}`)
      .join('\n\n---\n\n');
    downloadMarkdownFile(`# ${context.filename} — Veri Sohbeti\n\n${md}`, `${context.filename}_sohbet.md`);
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
      <div className="px-5 py-3.5 border-b border-white/[0.08] bg-[#0B0E15] flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-sky-500/12 border border-sky-500/25 text-sky-400">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">Etkileşimli Veri Danışmanı</h2>
            <p className="text-[11px] text-slate-400 font-mono">{context.filename}</p>
          </div>
        </div>

        {chatHistory.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportChat}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dışa Aktar</span>
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-rose-300 bg-white/[0.04] border border-white/[0.07] transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Temizle</span>
            </button>
          </div>
        )}
      </div>

      {/* Prompt Chips */}
      <div className="px-5 py-2.5 border-b border-white/[0.06] bg-[#0B0E15]/60 overflow-x-auto scrollbar-none flex items-center gap-2">
        {suggestedChips.map((chip, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => !isLoading && onSendMessage(chip)}
            disabled={isLoading}
            className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 text-[11px] whitespace-nowrap transition flex-shrink-0"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {chatHistory.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-400">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div className="max-w-sm space-y-1">
              <h3 className="text-sm font-bold text-slate-200">Veriniz hakkında soru sorun</h3>
              <p className="text-xs text-slate-400">
                Ortalama, korelasyon, anomali veya stratejik öneriler isteyin. Yanıtlar aktif motora göre anında üretilir.
              </p>
            </div>
          </div>
        )}

        {chatHistory.map((msg) => {
          const badge = msg.usedEngine ? getEngineDisplayInfo(msg.usedEngine, msg.usedModel) : null;
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-sky-500/12 border border-sky-500/25 flex items-center justify-center text-sky-400 flex-shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-sky-500 text-[#090B10] font-medium rounded-tr-sm'
                    : msg.isError
                    ? 'bg-rose-950/50 border border-rose-500/30 text-rose-200 rounded-tl-sm'
                    : 'bg-[#0B0E15] border border-white/[0.08] text-slate-200 rounded-tl-sm'
                }`}
              >
                <div className={msg.role === 'user' ? '' : 'prose prose-invert max-w-none prose-xs prose-p:my-1 prose-code:text-emerald-300'}>
                  {msg.role === 'user' ? msg.content : <ReactMarkdown>{msg.content}</ReactMarkdown>}
                </div>

                <div className={`flex items-center gap-2 mt-1.5 text-[10px] font-mono ${msg.role === 'user' ? 'text-[#090B10]/70 justify-end' : 'text-slate-500 justify-between'}`}>
                  {badge && !msg.isError && (
                    <span className="truncate">{badge.modelLabel}</span>
                  )}
                  <span className="tabular-nums">
                    {msg.timestamp}
                    {msg.latencyMs ? ` · ${msg.latencyMs}ms` : ''}
                  </span>
                </div>
              </div>

              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-lg bg-white/[0.06] border border-white/[0.09] flex items-center justify-center text-slate-300 flex-shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-sky-500/12 border border-sky-500/25 flex items-center justify-center text-sky-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-[#0B0E15] border border-white/[0.08] text-xs text-slate-400">
              Veriler inceleniyor...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-white/[0.08] bg-[#0B0E15]">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputQuestion}
            onChange={(e) => setInputQuestion(e.target.value)}
            placeholder="Veri setiniz hakkında bir soru yazın..."
            disabled={isLoading}
            className="flex-1 bg-[#11151E] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition"
          />
          <button
            type="submit"
            disabled={!inputQuestion.trim() || isLoading}
            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-[#090B10] text-xs font-bold transition flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gönder</span>
          </button>
        </div>
      </form>
    </div>
  );
};
