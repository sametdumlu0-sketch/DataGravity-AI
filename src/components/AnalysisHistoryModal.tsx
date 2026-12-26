import React from 'react';
import { X, History, FileSpreadsheet, ChevronRight, FileText, Clock } from 'lucide-react';

interface HistoryItem {
  id: string;
  filename: string;
  rowCount: number;
  columnCount: number;
  report: string;
  usedModel?: string;
  createdAt: string;
}

interface AnalysisHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: HistoryItem[];
  onSelectHistoryItem: (item: HistoryItem) => void;
}

export const AnalysisHistoryModal: React.FC<AnalysisHistoryModalProps> = ({
  isOpen,
  onClose,
  historyList,
  onSelectHistoryItem,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#11151E] border border-white/10 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pb-3 border-b border-white/[0.08]">
          <div className="p-2 rounded-lg bg-sky-500/12 border border-sky-500/25 text-sky-400">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Analiz Geçmişi</h3>
            <p className="text-xs text-slate-400">
              Gemini 4, Claude 5 ve Python ML ile oluşturduğunuz kayıtlı raporlar.
            </p>
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
          {historyList.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-slate-500 text-xs">
              <FileText className="w-7 h-7 mx-auto text-slate-600" />
              <p>Henüz kaydedilmiş bir analiziniz bulunmuyor.</p>
            </div>
          ) : (
            historyList.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectHistoryItem(item);
                  onClose();
                }}
                className="w-full p-3.5 rounded-xl bg-[#0B0E15] border border-white/[0.07] hover:border-sky-500/40 transition flex items-center justify-between text-left group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-white/[0.04] text-sky-400 flex-shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-100 block truncate">
                      {item.filename}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 mt-0.5 font-mono">
                      <span>{item.rowCount}×{item.columnCount}</span>
                      {item.usedModel && <span className="text-sky-400">{item.usedModel}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                      </span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-sky-400 flex-shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
