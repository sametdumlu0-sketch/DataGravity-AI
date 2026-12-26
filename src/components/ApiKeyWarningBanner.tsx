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
    <div className="mb-6 px-5 py-4 rounded-2xl bg-[#FDF3D2] border border-[#F3D878] flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
      <div className="flex items-start gap-3">
        <KeyRound className="w-4 h-4 text-[#7D5E00] mt-0.5 flex-shrink-0" />
        <div className="text-xs">
          <p className="font-semibold text-[#16171B]">
            Bulut AI API anahtarı henüz tanımlanmadı
          </p>
          <p className="text-[#5F6570] mt-0.5">
            Gemini 4 veya Claude 5 anahtarınızı girin ya da kotasız yerel Python ML motoruyla devam edin.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          className="px-4 py-1.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC] font-semibold text-xs transition whitespace-nowrap"
        >
          Anahtar Ekle
        </button>
        <button
          type="button"
          onClick={onSwitchToPython}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#146C43] text-[#146C43] hover:bg-[#146C43] hover:text-white font-semibold text-xs transition whitespace-nowrap"
        >
          <Terminal className="w-3 h-3" />
          <span>Python ML ile Devam Et</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1.5 rounded-full text-[#7D5E00] hover:bg-[#F3D878]/40 transition"
          aria-label="Kapat"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
