import React, { useState } from 'react';
import { X, Mail, Lock, User, ArrowRight, LogIn, UserPlus } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: any, token: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const endpoint = activeTab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = activeTab === 'login' ? { email, password } : { name, email, password };
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const text = await response.text();
      const data = text.trim() ? JSON.parse(text) : {};
      if (!response.ok || data.success === false) {
        throw new Error(data.error || 'E-posta veya şifre hatalı.');
      }
      onLoginSuccess(data.user, data.token);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Giriş yapılamadı.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16171B]/55 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E6E2D8] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#5F6570] hover:text-[#16171B] hover:bg-[#FAF6EA]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#146C43] font-semibold">
            DATAGRAVITY HESABI
          </span>
          <h3 className="font-display text-xl font-bold text-[#16171B]">
            {activeTab === 'login' ? 'Tekrar hoş geldiniz' : 'Yeni hesap oluşturun'}
          </h3>
        </div>

        <div className="flex justify-center gap-1.5 p-1 rounded-full bg-[#FAF6EA] border border-[#E6E2D8]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setErrorMsg(null);
            }}
            className={`flex-1 py-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'login'
                ? 'bg-[#16171B] text-[#FFF9EC]'
                : 'text-[#5F6570] hover:text-[#16171B]'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" /> Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setErrorMsg(null);
            }}
            className={`flex-1 py-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'register'
                ? 'bg-[#16171B] text-[#FFF9EC]'
                : 'text-[#5F6570] hover:text-[#16171B]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> Kayıt Ol
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {activeTab === 'register' && (
            <div className="relative">
              <User className="w-4 h-4 text-[#7C828D] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ad Soyad"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF6EA] border border-[#E6E2D8] rounded-full text-xs text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#146C43]"
              />
            </div>
          )}
          <div className="relative">
            <Mail className="w-4 h-4 text-[#7C828D] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@sirket.com"
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF6EA] border border-[#E6E2D8] rounded-full text-xs text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#146C43]"
            />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#7C828D] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Şifre"
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF6EA] border border-[#E6E2D8] rounded-full text-xs text-[#16171B] placeholder-[#7C828D] focus:outline-none focus:border-[#146C43]"
            />
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs text-center">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-full bg-[#FDC70C] hover:bg-[#F2BA00] disabled:opacity-50 text-[#16171B] font-bold text-xs flex items-center justify-center gap-1.5 transition"
          >
            <span>
              {isLoading
                ? 'İşleniyor...'
                : activeTab === 'login'
                ? 'Giriş Yap'
                : 'Hesap Oluştur'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
