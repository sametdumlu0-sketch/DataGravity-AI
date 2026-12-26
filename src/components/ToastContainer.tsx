import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message: string;
}

interface ToastContextType {
  addToast: (type: ToastType, title: string, message: string) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (type: ToastType, title: string, message: string) => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, type, title, message }]);

    setTimeout(() => {
      removeToast(id);
    }, 5500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[9999] space-y-3 max-w-md w-full px-4 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start space-x-3 p-4 rounded-2xl border shadow-lg transition-all duration-300 animate-fadeIn bg-white ${
              toast.type === 'error'
                ? 'border-[#FCA5A5] text-[#991B1B]'
                : toast.type === 'warning'
                ? 'border-[#F3D878] text-[#7D5E00]'
                : toast.type === 'success'
                ? 'border-[#B7DFC7] text-[#146C43]'
                : 'border-[#E6E2D8] text-[#16171B]'
            }`}
          >
            <div className="flex-shrink-0 mt-0.5">
              {toast.type === 'error' && <XCircle className="w-4 h-4 text-[#B91C1C]" />}
              {toast.type === 'warning' && <AlertTriangle className="w-4 h-4 text-[#B88600]" />}
              {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#146C43]" />}
              {toast.type === 'info' && <Info className="w-4 h-4 text-[#F0651A]" />}
            </div>

            <div className="flex-1 text-xs space-y-0.5">
              <h4 className="font-display font-bold text-[#16171B]">{toast.title}</h4>
              <p className="text-[#5F6570] leading-relaxed">{toast.message}</p>
            </div>

            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-[#7C828D] hover:text-[#16171B] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    return {
      addToast: (type: ToastType, title: string, message: string) => {
        console.warn(`[Toast Fallback - ${type}]: ${title} - ${message}`);
      },
      removeToast: () => {},
    };
  }
  return context;
};
