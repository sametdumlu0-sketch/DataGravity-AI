import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Download,
  X,
  Rows,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Target,
} from 'lucide-react';
import { DatasetAnalysisContext } from '../types/data';

interface DataReelModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: DatasetAnalysisContext;
  reportText?: string | null;
  engineLabel?: string;
}

const TOTAL_SLIDES = 4;
const SLIDE_DURATION_MS = 5000;

export const DataReelModal: React.FC<DataReelModalProps> = ({
  isOpen,
  onClose,
  context,
  engineLabel = 'DataGravity AI v3.0',
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const reelFrameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || !isPlaying) return;
    const interval = 50;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setActiveSlide((curr) => (curr + 1) % TOTAL_SLIDES);
          return 0;
        }
        return prev + (interval / SLIDE_DURATION_MS) * 100;
      });
    }, interval);
    return () => clearInterval(timer);
  }, [isOpen, isPlaying, activeSlide]);

  if (!isOpen) return null;

  const handleDownload = async () => {
    if (!reelFrameRef.current) return;
    try {
      const canvas = await html2canvas(reelFrameRef.current, { useCORS: true });
      const link = document.createElement('a');
      link.download = `data_reel_slide_${activeSlide + 1}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      // ignore export error
    }
  };

  const topNumeric = context.numericStats[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16171B]/70 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col items-center max-w-sm w-full"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-11 right-0 p-2 rounded-full bg-white text-[#16171B] hover:bg-[#FDC70C] transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Intentional Charcoal 9:16 Data Reel Canvas */}
        <div
          ref={reelFrameRef}
          className="w-[340px] h-[580px] bg-[#16171B] border border-[#2C2F38] rounded-3xl p-6 flex flex-col justify-between select-none shadow-2xl"
        >
          {/* Progress */}
          <div className="flex items-center gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
              <div key={idx} className="flex-1 h-1 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FDC70C] transition-all duration-75"
                  style={{
                    width: idx < activeSlide ? '100%' : idx === activeSlide ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-3 text-xs">
            <span className="font-display font-bold text-[#FFF9EC]">DataGravity Reel</span>
            <span className="font-mono text-[10px] text-[#9A9FA8] truncate max-w-[140px]">
              {context.filename}
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-center text-center space-y-5 my-4">
            {activeSlide === 0 && (
              <>
                <Rows className="w-8 h-8 text-[#FDC70C] mx-auto" />
                <div>
                  <span className="text-[10px] font-mono text-[#FDC70C] uppercase tracking-widest">
                    Slayt 1 / 4 · Genel Özet
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#FFF9EC] mt-1">
                    Veri Kümesi Profili
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-3 text-left">
                  <div className="p-3.5 rounded-2xl bg-[#202229] border border-white/10">
                    <span className="text-[10px] font-mono text-[#9A9FA8] block">SATIR</span>
                    <span className="font-display text-xl font-bold text-[#FFF9EC] tabular-nums">
                      {context.rowCount.toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#202229] border border-white/10">
                    <span className="text-[10px] font-mono text-[#9A9FA8] block">SÜTUN</span>
                    <span className="font-display text-xl font-bold text-[#34C38F] tabular-nums">
                      {context.columnCount}
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#202229] border border-white/10 flex items-center gap-2.5 text-left">
                  <ShieldCheck className="w-5 h-5 text-[#34C38F] flex-shrink-0" />
                  <span className="text-[11px] text-[#D6D9E0]">
                    Analiz motoru: <strong className="text-[#FFF9EC]">{engineLabel}</strong>
                  </span>
                </div>
              </>
            )}

            {activeSlide === 1 && (
              <>
                <TrendingUp className="w-8 h-8 text-[#34C38F] mx-auto" />
                <div>
                  <span className="text-[10px] font-mono text-[#34C38F] uppercase tracking-widest">
                    Slayt 2 / 4 · Dağılım
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#FFF9EC] mt-1">
                    {topNumeric?.columnName || 'Sayısal Özet'}
                  </h3>
                </div>
                {topNumeric && (
                  <div className="p-4 rounded-2xl bg-[#202229] border border-white/10 space-y-2 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-[#9A9FA8]">Ortalama</span>
                      <span className="text-[#34C38F] font-bold">{topNumeric.mean}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9A9FA8]">Medyan</span>
                      <span className="text-[#FFF9EC]">{topNumeric.median}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9A9FA8]">Aralık</span>
                      <span className="text-[#FDC70C]">
                        {topNumeric.min} – {topNumeric.max}
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeSlide === 2 && (
              <>
                <AlertTriangle className="w-8 h-8 text-[#F0651A] mx-auto" />
                <div>
                  <span className="text-[10px] font-mono text-[#F0651A] uppercase tracking-widest">
                    Slayt 3 / 4 · Bulgular
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#FFF9EC] mt-1">
                    Anomali &amp; Kalite
                  </h3>
                </div>
                <div className="p-4 rounded-2xl bg-[#202229] border border-white/10 text-xs text-[#D6D9E0] text-left space-y-2">
                  <p>
                    Sayısal sütun sayısı:{' '}
                    <strong className="text-[#FFF9EC]">{context.numericStats.length}</strong>
                  </p>
                  <p>
                    Kategorik sütun sayısı:{' '}
                    <strong className="text-[#FFF9EC]">{context.categoricalStats.length}</strong>
                  </p>
                  <p>Detaylı anomali ve kök neden dağılımı platformda hazırlandı.</p>
                </div>
              </>
            )}

            {activeSlide === 3 && (
              <>
                <Target className="w-8 h-8 text-[#FDC70C] mx-auto" />
                <div>
                  <span className="text-[10px] font-mono text-[#FDC70C] uppercase tracking-widest">
                    Slayt 4 / 4 · Aksiyon
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#FFF9EC] mt-1">
                    Sonraki Adım
                  </h3>
                </div>
                <div className="p-4 rounded-2xl bg-[#202229] border border-white/10 text-xs text-[#D6D9E0] text-left">
                  PowerPoint (.pptx) sunumunu indirip ekibinizle paylaşın veya What-If Simülatörü ile senaryoları test edin.
                </div>
              </>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveSlide((p) => (p === 0 ? TOTAL_SLIDES - 1 : p - 1));
                  setProgress(0);
                }}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-[#FFF9EC]"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="p-2 rounded-full bg-[#FDC70C] text-[#16171B]"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSlide((p) => (p + 1) % TOTAL_SLIDES);
                  setProgress(0);
                }}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-[#FFF9EC]"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FFF9EC] text-xs font-semibold"
            >
              <Download className="w-3 h-3" /> PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
