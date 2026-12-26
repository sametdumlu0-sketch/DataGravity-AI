import React from 'react';
import { X, CheckCircle2, Crown, Sparkles } from 'lucide-react';

interface ProUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgradeSuccess: () => void;
}

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  isOpen,
  onClose,
  onUpgradeSuccess,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16171B]/55 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E6E2D8] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 relative text-center"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#5F6570] hover:text-[#16171B] hover:bg-[#FAF6EA]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF3D2] border border-[#F3D878] text-[#7D5E00] text-xs font-mono uppercase tracking-wider font-semibold">
            <Crown className="w-3.5 h-3.5" />
            <span>DataGravity Pro</span>
          </div>
          <h3 className="font-display text-2xl font-bold text-[#16171B]">
            Gelişmiş özelliklerin kilidini açın
          </h3>
          <p className="text-xs text-[#5F6570]">
            Demo aktivasyon ile Jarvis Sesli Asistan dahil tüm araçları hemen deneyebilirsiniz.
          </p>
        </div>

        <div className="space-y-2 text-left text-xs">
          {[
            'Gemini 4 Carbon & Claude Fable 5.2 / Opus 5.6 tam erişimi',
            'Jarvis Sesli Asistan Modu (Türkçe Web Speech API)',
            'Çapraz Sağlayıcı Multi-Agent Konseyi & Model Arenası',
            '3D Veri Evreni, Korelasyon Matrisi & Knowledge Graph',
            'PowerPoint (.pptx), CSV/JSON ve Slack Dispatcher dışa aktarımı',
          ].map((f, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-[#FAF6EA] border border-[#E6E2D8] flex items-center gap-2.5 text-[#16171B]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#146C43] flex-shrink-0" />
              <span>{f}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            onUpgradeSuccess();
            onClose();
          }}
          className="w-full py-3 rounded-full font-bold text-xs bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC] transition flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-4 h-4 text-[#FDC70C]" />
          <span>Ücretsiz Demo Pro Aktifleştir</span>
        </button>
      </div>
    </div>
  );
};
