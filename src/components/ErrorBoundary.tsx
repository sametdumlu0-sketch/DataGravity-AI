import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9EC] text-[#16171B] flex items-center justify-center p-6 font-sans">
          <div className="max-w-lg w-full bg-white border border-[#E6E2D8] rounded-3xl p-8 shadow-xl space-y-6 text-center">
            <div className="w-14 h-14 bg-[#FCE6D9] border border-[#F6C3A6] rounded-full flex items-center justify-center text-[#B84308] mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-[#16171B]">
                Arayüzde Bir Hata Oluştu
              </h2>
              <p className="text-xs text-[#5F6570] leading-relaxed">
                Analiz paneli beklenmeyen bir hatayla karşılaştı ancak uygulamanız güvenle korumaya alındı.
              </p>
            </div>

            {this.state.error && (
              <div className="p-4 rounded-xl bg-[#16171B] text-left text-xs font-mono text-[#F79A63] overflow-x-auto max-h-36">
                <code>{this.state.error.toString()}</code>
              </div>
            )}

            <button
              type="button"
              onClick={this.handleReset}
              className="w-full px-5 py-3 rounded-full bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC] font-semibold text-xs transition flex items-center justify-center space-x-2"
            >
              <RefreshCw className="w-4 h-4 text-[#FDC70C]" />
              <span>Uygulamayı Sıfırla ve Yeniden Başlat</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
