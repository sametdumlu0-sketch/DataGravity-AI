import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, X, Bot, AlertCircle, Loader2 } from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext, WorkspaceTab } from '../types/data';
import { aiFetch } from '../utils/apiClient';

interface JarvisVoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: DatasetAnalysisContext | null;
  aiConfig: AiRuntimeConfig;
  onSelectTab: (tab: WorkspaceTab) => void;
}

export const JarvisVoiceAssistantModal: React.FC<JarvisVoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  context,
  aiConfig,
  onSelectTab,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'tr-TR';

      recognition.onstart = () => {
        setIsListening(true);
        setErrorMsg(null);
      };
      recognition.onresult = (event: any) => {
        let current = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
        }
        setTranscript(current);
        if (event.results[0].isFinal) {
          handleCommand(current);
        }
      };
      recognition.onerror = (e: any) => {
        setIsListening(false);
        setErrorMsg(
          e.error === 'not-allowed'
            ? 'Mikrofon izni reddedildi.'
            : 'Ses algılanamadı veya zaman aşımına uğradı.'
        );
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    } else {
      setErrorMsg('Tarayıcınız ses tanımayı (Web Speech API) desteklemiyor.');
    }

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isOpen) return null;

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'tr-TR';
    u.onstart = () => setIsSpeaking(true);
    u.onend = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(u);
  };

  const handleCommand = async (cmd: string) => {
    if (!cmd.trim()) return;
    setIsThinking(true);
    setErrorMsg(null);
    const l = cmd.toLowerCase();
    if (l.includes('grafik') || l.includes('görsel') || l.includes('korelasyon')) onSelectTab('charts');
    else if (l.includes('simül') || l.includes('kök neden')) onSelectTab('insights');
    else if (l.includes('tablo') || l.includes('temizle')) onSelectTab('table');
    else if (l.includes('kod') || l.includes('sql') || l.includes('model')) onSelectTab('mlops');
    else if (l.includes('rapor') || l.includes('özet')) onSelectTab('report');
    else if (l.includes('sohbet')) onSelectTab('chat');

    try {
      const data = await aiFetch<{ answer: string }>(
        '/api/ask',
        {
          dataContext: context?.contextMarkdown || 'Veri seti yüklü değil.',
          allData: context?.allData || [],
          filename: context?.filename,
          question: `Sesli komut: ${cmd}. Kısa ve net yanıtla.`,
        },
        aiConfig
      );
      const ans = data.answer || 'Komut işlendi.';
      setAiResponse(ans);
      speak(ans.replace(/[*#`]/g, ''));
    } catch (err: any) {
      setErrorMsg(err.message || 'Yanıt alınamadı.');
    } finally {
      setIsThinking(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      setAiResponse(null);
      setErrorMsg(null);
      try {
        recognitionRef.current?.start();
      } catch {
        setErrorMsg('Mikrofon başlatılamadı.');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16171B]/55 backdrop-blur-sm animate-fadeIn"
      onClick={() => {
        window.speechSynthesis?.cancel();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#E6E2D8] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 relative text-center"
      >
        <button
          type="button"
          onClick={() => {
            window.speechSynthesis?.cancel();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#5F6570] hover:text-[#16171B] hover:bg-[#FAF6EA]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B84308] font-semibold">
            SESLİ ASİSTAN
          </span>
          <h3 className="font-display text-xl font-bold text-[#16171B]">Jarvis</h3>
          <p className="text-xs text-[#5F6570]">
            Örn: &quot;Grafikleri aç&quot;, &quot;Ortalama değerler nedir?&quot;, &quot;Anomali var mı?&quot;
          </p>
        </div>

        <button
          type="button"
          onClick={toggleListening}
          className={`w-24 h-24 mx-auto rounded-full border-2 flex items-center justify-center transition ${
            isListening
              ? 'bg-[#FCE6D9] border-[#F0651A] text-[#F0651A]'
              : isThinking
              ? 'bg-[#FDF3D2] border-[#FDC70C] text-[#7D5E00]'
              : 'bg-[#FAF6EA] border-[#E6E2D8] text-[#146C43] hover:border-[#146C43]'
          }`}
        >
          {isThinking ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : isListening ? (
            <MicOff className="w-8 h-8" />
          ) : isSpeaking ? (
            <Volume2 className="w-8 h-8 text-[#146C43]" />
          ) : (
            <Mic className="w-8 h-8" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleListening}
          className={`px-6 py-2.5 rounded-full text-xs font-semibold transition ${
            isListening
              ? 'bg-[#F0651A] text-white'
              : 'bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC]'
          }`}
        >
          {isListening ? 'Dinlemeyi Durdur' : 'Konuşmak İçin Tıkla'}
        </button>

        {transcript && (
          <div className="p-3 rounded-xl bg-[#FAF6EA] border border-[#E6E2D8] text-xs font-mono text-[#16171B] italic">
            &quot;{transcript}&quot;
          </div>
        )}

        {aiResponse && (
          <div className="p-4 rounded-2xl bg-[#E7F5EC] border border-[#B7DFC7] text-left text-xs text-[#16171B] space-y-1.5">
            <div className="flex items-center gap-1.5 text-[#146C43] font-semibold">
              <Bot className="w-3.5 h-3.5" /> Jarvis Yanıtı
            </div>
            <p className="leading-relaxed">{aiResponse}</p>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center justify-center gap-2">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
