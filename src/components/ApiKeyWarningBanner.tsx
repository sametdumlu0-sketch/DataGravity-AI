import React, { useState } from 'react';
import { KeyRound, Terminal, X } from 'lucide-react';
import { EngineMode } from '../types/data';

interface ApiKeyWarningBannerProps {
  hasKey: boolean;
  engineMode: EngineMode;
  onOpenSettings: () => void;
  onSwitchToPython: () => void;
}

export const ApiKeyWarningBanner: React.FC<ApiKeyWarningBannerProps> = ({
  hasKey,
  engineMode,
  onOpenSettings,
  onSwitchToPython,
}) => {
  const [dismissed, setDismissed] = useState(false);

  if (hasKey || engineMode === 'python' || dismissed) return null;

  return (
    <div className="mb-5 p-4 rounded-xl bg-[#16140f] border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-amber-500/12 border border-amber-500/25 text-amber-400 flex-shrink-0">
          <KeyRound className="w-4 h-4" />
        </div>
        <div className="text-xs">
          <p className="font-semibold text-amber-200">
            Bulut AI API anahtarı yapılandırılmadı
          </p>
          <p className="text-slate-400 mt-0.5">
            Gemini 4 veya Claude 5 anahtarınızı girerek bulut analizini kullanabilir ya da kotasız Python ML motoruna geçebilirsiniz.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#090B10] font-bold text-xs transition whitespace-nowrap"
        >
          API Anahtarı Gir
        </button>
        <button
          type="button"
          onClick={onSwitchToPython}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-semibold text-xs transition whitespace-nowrap"
        >
          <Terminal className="w-3 h-3" />
          <span>Python ML</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300"
          aria-label="Kapat"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
