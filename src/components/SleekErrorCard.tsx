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
    <div className="p-5 rounded-2xl bg-[#FCE6D9] border border-[#F6C3A6] space-y-3 max-w-xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 text-[#B84308] flex-shrink-0">
            {formatted.isRateLimit ? (
              <Activity className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
          </div>
          <div>
            <h4 className="font-display text-sm font-bold text-[#16171B]">{formatted.title}</h4>
            <p className="text-xs text-[#5F3420] mt-1 leading-relaxed">{formatted.message}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC] text-xs font-semibold flex-shrink-0 transition"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Tekrar</span>
          </button>
        )}
      </div>

      {formatted.isRateLimit && onRetry && countdown > 0 && (
        <p className="text-[11px] font-mono text-[#B84308]">
          {countdown} saniye içinde otomatik yeniden denenecek...
        </p>
      )}
    </div>
  );
};
