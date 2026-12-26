import React, { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw, Activity } from 'lucide-react';
import { formatErrorMessage } from '../utils/errorMapper';

interface SleekErrorCardProps {
  error: any;
  onRetry?: () => void;
  autoRetryCountdownSeconds?: number;
}

export const SleekErrorCard: React.FC<SleekErrorCardProps> = ({
  error,
  onRetry,
  autoRetryCountdownSeconds = 4,
}) => {
  const formatted = formatErrorMessage(error);
  const [countdown, setCountdown] = useState(autoRetryCountdownSeconds);

  useEffect(() => {
    if (!formatted.isRateLimit || !onRetry) return;
    setCountdown(autoRetryCountdownSeconds);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onRetry();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [error, formatted.isRateLimit, autoRetryCountdownSeconds, onRetry]);

  return (
    <div className="p-5 rounded-2xl bg-[#16140f] border border-amber-500/25 space-y-3 max-w-xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-amber-500/12 border border-amber-500/25 text-amber-400 flex-shrink-0">
            {formatted.isRateLimit ? <Activity className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">{formatted.title}</h4>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{formatted.message}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-xs font-semibold flex-shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Tekrar</span>
          </button>
        )}
      </div>

      {formatted.isRateLimit && onRetry && countdown > 0 && (
        <p className="text-[11px] font-mono text-amber-300">
          {countdown} saniye içinde otomatik yeniden denenecek...
        </p>
      )}
    </div>
  );
};
