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
    '1/4 Veri şeması ve eksik hücreler taranıyor...',
    `2/4 ${modelLabel} istatistiksel kalıpları inceliyor...`,
    '3/4 Korelasyon ve anomali sinyalleri çıkarılıyor...',
    '4/4 Rapor ve öneriler sentezleniyor...',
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
      <div className="w-11 h-11 mx-auto rounded-full bg-[#FDF3D2] border border-[#F3D878] flex items-center justify-center text-[#16171B]">
        <Loader2 className="w-5 h-5 animate-spin text-[#146C43]" />
      </div>

      <div className="space-y-1">
        <h3 className="font-display text-lg font-bold text-[#16171B]">{title}</h3>
        <p className="text-xs text-[#5F6570]">
          {subtitle || `${modelLabel} veri kümenizi değerlendiriyor`}
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="px-4 py-2.5 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-xs font-mono text-[#146C43] truncate">
          {steps[stepIdx]}
        </div>
        <div className="w-full h-1.5 bg-[#FAF6EA] rounded-full overflow-hidden border border-[#E6E2D8]">
          <div
            className="h-full bg-[#146C43] rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
