import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

interface SmartAiLoaderProps {
  title?: string;
  subtitle?: string;
  modelLabel?: string;
}

export const SmartAiLoader: React.FC<SmartAiLoaderProps> = ({
  title = 'Analiz İşleniyor',
  subtitle,
  modelLabel = 'DataGravity AI',
}) => {
  const steps = [
    `1/4 Veri şeması ve eksik hücreler taranıyor...`,
    `2/4 ${modelLabel} istatistiksel kalıpları inceliyor...`,
    `3/4 Korelasyon ve anomali sinyalleri çıkarılıyor...`,
    `4/4 Rapor ve öneriler sentezleniyor...`,
  ];

  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % steps.length);
    }, 1500);
    return () => clearInterval(interval);
  }, [steps.length]);

  const progress = ((stepIdx + 1) / steps.length) * 100;

  return (
    <div className="surface-card rounded-2xl p-8 sm:p-10 text-center space-y-5 max-w-lg mx-auto">
      <div className="w-12 h-12 mx-auto rounded-xl bg-sky-500/12 border border-sky-500/25 flex items-center justify-center text-sky-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>

      <div className="space-y-1">
        <h3 className="text-base font-bold text-slate-100">{title}</h3>
        <p className="text-xs text-slate-400">
          {subtitle || `${modelLabel} veri kümenizi değerlendiriyor`}
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="px-3.5 py-2.5 rounded-lg bg-[#0B0E15] border border-white/[0.07] text-xs font-mono text-sky-300 truncate">
          {steps[stepIdx]}
        </div>
        <div className="w-full h-1.5 bg-[#0B0E15] rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-500 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
