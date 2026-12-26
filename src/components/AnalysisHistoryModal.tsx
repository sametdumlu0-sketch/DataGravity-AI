import React from 'react';
import { X, FileSpreadsheet, ChevronRight, FileText, Clock } from 'lucide-react';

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16171B]/55 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E6E2D8] rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#5F6570] hover:text-[#16171B] hover:bg-[#FAF6EA]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="pb-3 border-b border-[#E6E2D8]">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#146C43] font-semibold block">
            KAYITLI RAPORLAR
          </span>
          <h3 className="font-display text-lg font-bold text-[#16171B]">Analiz Geçmişi</h3>
          <p className="text-xs text-[#5F6570]">
            Gemini 4, Claude 5 ve Python ML ile oluşturduğunuz kayıtlı raporlar.
          </p>
        </div>

        <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
          {historyList.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-[#5F6570] text-xs">
              <FileText className="w-7 h-7 mx-auto text-[#B7B0A0]" />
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
                className="w-full p-3.5 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] hover:border-[#146C43] transition flex items-center justify-between text-left group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-[#146C43] flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#16171B] block truncate">
                      {item.filename}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#5F6570] mt-0.5 font-mono">
                      <span>
                        {item.rowCount}×{item.columnCount}
                      </span>
                      {item.usedModel && <span className="text-[#B84308]">{item.usedModel}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                      </span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#7C828D] group-hover:text-[#16171B] flex-shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
