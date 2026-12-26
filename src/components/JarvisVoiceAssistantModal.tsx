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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#11151E] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative text-center">
        <button
          type="button"
          onClick={() => {
            window.speechSynthesis?.cancel();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1">
          <h3 className="text-lg font-bold text-white">Jarvis Sesli Asistan</h3>
          <p className="text-xs text-slate-400">
            Örn: &quot;Grafikleri aç&quot;, &quot;Ortalama değerler nedir?&quot;, &quot;Anomali var mı?&quot;
          </p>
        </div>

        <button
          type="button"
          onClick={toggleListening}
          className={`w-24 h-24 mx-auto rounded-full border-2 flex items-center justify-center transition ${
            isListening
              ? 'bg-rose-500/20 border-rose-400 text-rose-300'
              : isThinking
              ? 'bg-sky-500/20 border-sky-400 text-sky-300'
              : 'bg-[#0B0E15] border-white/15 text-sky-400 hover:border-sky-400'
          }`}
        >
          {isThinking ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : isListening ? (
            <MicOff className="w-8 h-8" />
          ) : isSpeaking ? (
            <Volume2 className="w-8 h-8 text-emerald-400" />
          ) : (
            <Mic className="w-8 h-8" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleListening}
          className={`px-5 py-2 rounded-lg text-xs font-bold transition ${
            isListening ? 'bg-rose-600 text-white' : 'bg-sky-500 hover:bg-sky-400 text-[#090B10]'
          }`}
        >
          {isListening ? 'Dinlemeyi Durdur' : 'Konuşmak İçin Tıkla'}
        </button>

        {transcript && (
          <div className="p-2.5 rounded-lg bg-[#0B0E15] border border-white/[0.07] text-xs font-mono text-slate-300 italic">
            &quot;{transcript}&quot;
          </div>
        )}

        {aiResponse && (
          <div className="p-3.5 rounded-xl bg-[#0B0E15] border border-sky-500/25 text-left text-xs text-slate-200 space-y-1.5">
            <div className="flex items-center gap-1.5 text-sky-400 font-semibold">
              <Bot className="w-3.5 h-3.5" /> Jarvis Yanıtı
            </div>
            <p className="leading-relaxed">{aiResponse}</p>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center justify-center gap-2">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
