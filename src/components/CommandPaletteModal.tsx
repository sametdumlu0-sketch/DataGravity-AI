import React, { useState, useEffect } from 'react';
import {
  Search,
  FileText,
  Presentation,
  Globe,
  Sparkles,
  Stethoscope,
  FlaskConical,
  MessageSquare,
  Upload,
  ArrowRight,
  X,
  Zap,
  Code2,
  Settings,
  Cpu,
  Terminal,
} from 'lucide-react';
import { EngineMode, WorkspaceTab } from '../types/data';

interface CommandItem {
  id: string;
  title: string;
  category: string;
  icon: React.ElementType;
  badge?: string;
  action: () => void;
}

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onSwitchEngine: (mode: EngineMode) => void;
  onOpenSettings: () => void;
  onTriggerPPTXExport?: () => void;
  onResetDataset?: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  onSwitchEngine,
  onOpenSettings,
  onTriggerPPTXExport,
  onResetDataset,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) setSearchTerm('');
  }, [isOpen]);

  if (!isOpen) return null;

  const commands: CommandItem[] = [
    { id: 'report', title: 'Yönetici Raporu & Model Arenası', category: 'Görünüm', icon: FileText, action: () => { onSelectTab('report'); onClose(); } },
    { id: 'chat', title: 'Veri Danışmanına Soru Sor', category: 'Görünüm', icon: MessageSquare, action: () => { onSelectTab('chat'); onClose(); } },
    { id: 'charts', title: 'Görsel Keşif, Korelasyon & 3D Evren', category: 'Görünüm', icon: Globe, action: () => { onSelectTab('charts'); onClose(); } },
    { id: 'insights', title: 'What-If Simülatörü & Kök Neden Analizi', category: 'Görünüm', icon: Zap, action: () => { onSelectTab('insights'); onClose(); } },
    { id: 'table', title: 'Veri Stüdyosu (Tablo, Doktor, Sentetik)', category: 'Görünüm', icon: Stethoscope, action: () => { onSelectTab('table'); onClose(); } },
    { id: 'mlops', title: 'Python/SQL Üretici & ML Model API', category: 'Görünüm', icon: Code2, action: () => { onSelectTab('mlops'); onClose(); } },
    { id: 'eng-gemini', title: 'Gemini 4 Carbon Motoruna Geç', category: 'Motor', icon: Sparkles, badge: 'Gemini 4', action: () => { onSwitchEngine('gemini'); onClose(); } },
    { id: 'eng-claude', title: 'Claude 5 (Fable 5.2 / Opus 5.6) Motoruna Geç', category: 'Motor', icon: Cpu, badge: 'Claude 5', action: () => { onSwitchEngine('claude'); onClose(); } },
    { id: 'eng-python', title: 'Lokal Python ML Motoruna Geç', category: 'Motor', icon: Terminal, badge: 'Kotasız', action: () => { onSwitchEngine('python'); onClose(); } },
    { id: 'settings', title: 'API Anahtarları & Model Ayarları', category: 'Ayarlar', icon: Settings, action: () => { onOpenSettings(); onClose(); } },
    ...(onTriggerPPTXExport
      ? [{ id: 'pptx', title: 'PowerPoint (.pptx) Sunum İndir', category: 'Dışa Aktar', icon: Presentation, badge: '4 Slayt', action: () => { onTriggerPPTXExport(); onClose(); } }]
      : []),
    ...(onResetDataset
      ? [{ id: 'reset', title: 'Yeni Veri Seti Yükle', category: 'Veri Seti', icon: Upload, action: () => { onResetDataset(); onClose(); } }]
      : []),
  ];

  const filtered = commands.filter(
    (c) =>
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-[#11151E] border border-white/10 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3.5 border-b border-white/[0.08] flex items-center gap-2.5 bg-[#0B0E15]">
          <Search className="w-4 h-4 text-sky-400" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Sekme, motor veya komut ara..."
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          <button type="button" onClick={onClose} className="p-1 rounded-md text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2 max-h-80 overflow-y-auto space-y-0.5">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">Eşleşen komut bulunamadı.</div>
          ) : (
            filtered.map((cmd) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={cmd.action}
                  className="w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between hover:bg-white/[0.05] transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 rounded-lg bg-white/[0.04] text-slate-400 group-hover:text-sky-400">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-200 block">{cmd.title}</span>
                      <span className="text-[10px] text-slate-500">{cmd.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {cmd.badge && (
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-[10px] font-mono text-slate-400">
                        {cmd.badge}
                      </span>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-sky-400" />
                  </div>
                </button>
              );
            })
          )}
        </div>
        <div className="px-4 py-2 border-t border-white/[0.07] bg-[#0B0E15] flex justify-between text-[10px] font-mono text-slate-500">
          <span>DataGravity Command Palette</span>
          <span>ESC kapat</span>
        </div>
      </div>
    </div>
  );
};
