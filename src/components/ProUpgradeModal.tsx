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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#11151E] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative text-center">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/12 border border-amber-500/25 text-amber-300 text-xs font-bold">
            <Crown className="w-3.5 h-3.5" />
            <span>DataGravity Pro</span>
          </div>
          <h3 className="text-xl font-bold text-white">Gelişmiş Özelliklerin Kilidini Açın</h3>
          <p className="text-xs text-slate-400">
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
            <div key={idx} className="p-2.5 rounded-lg bg-[#0B0E15] border border-white/[0.06] flex items-center gap-2.5 text-slate-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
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
          className="w-full py-3 rounded-xl font-bold text-xs bg-sky-500 hover:bg-sky-400 text-[#090B10] transition flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-4 h-4" />
          <span>Ücretsiz Demo Pro Aktifleştir</span>
        </button>
      </div>
    </div>
  );
};
