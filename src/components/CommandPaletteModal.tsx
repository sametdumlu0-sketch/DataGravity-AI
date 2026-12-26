import React, { useState, useEffect } from 'react';
import {
  Search,
  FileText,
  Presentation,
  Globe,
  Sparkles,
  Stethoscope,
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
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-[#16171B]/55 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E6E2D8] rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[#E6E2D8] flex items-center gap-2.5 bg-[#FAF6EA]">
          <Search className="w-4 h-4 text-[#146C43]" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Sekme, motor veya komut ara..."
            className="w-full bg-transparent text-xs text-[#16171B] placeholder-[#7C828D] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-[#5F6570] hover:text-[#16171B] hover:bg-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2 max-h-80 overflow-y-auto space-y-0.5">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5F6570]">
              Eşleşen komut bulunamadı.
            </div>
          ) : (
            filtered.map((cmd) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={cmd.action}
                  className="w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between hover:bg-[#FAF6EA] transition group"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-[#5F6570] group-hover:text-[#146C43]" />
                    <div>
                      <span className="text-xs font-semibold text-[#16171B] block">{cmd.title}</span>
                      <span className="text-[10px] font-mono text-[#7C828D]">{cmd.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {cmd.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF6EA] border border-[#E6E2D8] text-[10px] font-mono text-[#5F6570]">
                        {cmd.badge}
                      </span>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 text-[#7C828D] group-hover:text-[#16171B]" />
                  </div>
                </button>
              );
            })
          )}
        </div>
        <div className="px-4 py-2.5 border-t border-[#E6E2D8] bg-[#FAF6EA] flex justify-between text-[10px] font-mono text-[#5F6570]">
          <span>DataGravity Command Palette</span>
          <span>ESC kapat</span>
        </div>
      </div>
    </div>
  );
};
