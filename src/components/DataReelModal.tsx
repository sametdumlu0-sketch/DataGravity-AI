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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative flex flex-col items-center max-w-sm w-full">
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-11 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-200"
        >
          <X className="w-4 h-4" />
        </button>

        <div
          ref={reelFrameRef}
          className="w-[340px] h-[580px] bg-[#090B10] border border-white/15 rounded-3xl p-6 flex flex-col justify-between select-none"
        >
          {/* Progress */}
          <div className="flex items-center gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
              <div key={idx} className="flex-1 h-1 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-75"
                  style={{
                    width: idx < activeSlide ? '100%' : idx === activeSlide ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-3 text-xs">
            <span className="font-bold text-white">DataGravity Reel</span>
            <span className="font-mono text-[10px] text-slate-400 truncate max-w-[140px]">
              {context.filename}
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-center text-center space-y-5 my-4">
            {activeSlide === 0 && (
              <>
                <Rows className="w-8 h-8 text-sky-400 mx-auto" />
                <div>
                  <span className="text-[10px] font-mono text-sky-400 uppercase tracking-widest">
                    Slayt 1 / 4 · Genel Özet
                  </span>
                  <h3 className="text-xl font-extrabold text-white mt-1">Veri Kümesi Profili</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 text-left">
                  <div className="p-3 rounded-xl bg-[#11151E] border border-white/10">
                    <span className="text-[10px] text-slate-400 block">Satır</span>
                    <span className="text-lg font-mono font-bold text-white tabular-nums">
                      {context.rowCount.toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#11151E] border border-white/10">
                    <span className="text-[10px] text-slate-400 block">Sütun</span>
                    <span className="text-lg font-mono font-bold text-emerald-400 tabular-nums">
                      {context.columnCount}
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#11151E] border border-white/10 flex items-center gap-2.5 text-left">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <span className="text-[11px] text-slate-300">
                    Analiz motoru: <strong className="text-white">{engineLabel}</strong>
                  </span>
                </div>
              </>
            )}

            {activeSlide === 1 && (
              <>
                <TrendingUp className="w-8 h-8 text-emerald-400 mx-auto" />
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">
                    Slayt 2 / 4 · Dağılım
                  </span>
                  <h3 className="text-xl font-extrabold text-white mt-1">
                    {topNumeric?.columnName || 'Sayısal Özet'}
                  </h3>
                </div>
                {topNumeric && (
                  <div className="p-4 rounded-xl bg-[#11151E] border border-white/10 space-y-2 text-xs font-mono">
                    <div className="flex justify-between"><span className="text-slate-400">Ortalama</span><span className="text-emerald-400 font-bold">{topNumeric.mean}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Medyan</span><span className="text-white">{topNumeric.median}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Aralık</span><span className="text-sky-300">{topNumeric.min} – {topNumeric.max}</span></div>
                  </div>
                )}
              </>
            )}

            {activeSlide === 2 && (
              <>
                <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
                <div>
                  <span className="text-[10px] font-mono text-amber-400 uppercase tracking-widest">
                    Slayt 3 / 4 · Bulgular
                  </span>
                  <h3 className="text-xl font-extrabold text-white mt-1">Anomali & Kalite</h3>
                </div>
                <div className="p-4 rounded-xl bg-[#11151E] border border-white/10 text-xs text-slate-300 text-left space-y-2">
                  <p>Sayısal sütun sayısı: <strong className="text-white">{context.numericStats.length}</strong></p>
                  <p>Kategorik sütun sayısı: <strong className="text-white">{context.categoricalStats.length}</strong></p>
                  <p>Detaylı anomali ve kök neden dağılımı platformda hazırlandı.</p>
                </div>
              </>
            )}

            {activeSlide === 3 && (
              <>
                <Target className="w-8 h-8 text-sky-400 mx-auto" />
                <div>
                  <span className="text-[10px] font-mono text-sky-400 uppercase tracking-widest">
                    Slayt 4 / 4 · Aksiyon
                  </span>
                  <h3 className="text-xl font-extrabold text-white mt-1">Sonraki Adım</h3>
                </div>
                <div className="p-4 rounded-xl bg-[#11151E] border border-white/10 text-xs text-slate-300 text-left">
                  PowerPoint (.pptx) sunumunu indirip ekibinizle paylaşın veya What-If Simülatörü ile senaryoları test edin.
                </div>
              </>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => { setActiveSlide((p) => (p === 0 ? TOTAL_SLIDES - 1 : p - 1)); setProgress(0); }} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300">
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setIsPlaying((p) => !p)} className="p-2 rounded-lg bg-sky-500 text-[#090B10]">
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button type="button" onClick={() => { setActiveSlide((p) => (p + 1) % TOTAL_SLIDES); setProgress(0); }} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300">
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
            <button type="button" onClick={handleDownload} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold">
              <Download className="w-3 h-3" /> PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
