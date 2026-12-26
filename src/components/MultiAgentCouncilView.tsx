import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  RefreshCw,
  Award,
  AlertTriangle,
  CheckCircle2,
  Play,
} from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext } from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';

interface AgentAnalysis {
  id: 'data_scientist' | 'business_strategist' | 'data_auditor';
  name: string;
  role: string;
  avatar: string;
  color: string;
  analysis: string;
  keyFocus: string;
  qualityScore?: number;
  modelUsed?: string;
}

interface MultiAgentCouncilViewProps {
  context: DatasetAnalysisContext;
  reportText: string;
  aiConfig: AiRuntimeConfig;
}

const INDEX_COLORS = ['text-[#B88600]', 'text-[#F0651A]', 'text-[#146C43]'];

export const MultiAgentCouncilView: React.FC<MultiAgentCouncilViewProps> = ({
  context,
  reportText,
  aiConfig,
}) => {
  const [agents, setAgents] = useState<AgentAnalysis[]>([]);
  const [activeAgentId, setActiveAgentId] = useState<string>('data_scientist');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [councilSummary, setCouncilSummary] = useState<string | null>(null);
  const [crossProviderActive, setCrossProviderActive] = useState(false);

  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  const fetchCouncil = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await aiFetch(
        '/api/multi-agent-analysis',
        {
          dataContext: context.contextMarkdown || reportText,
          allData: context.allData,
          filename: context.filename,
          crossProvider: true,
        },
        aiConfig
      );
      if (Array.isArray(data.agents) && data.agents.length > 0) {
        setAgents(data.agents);
        setActiveAgentId(data.agents[0].id);
        setCouncilSummary(data.councilSummary || null);
        setCrossProviderActive(Boolean(data.crossProviderActive));
      } else {
        throw new Error('Konsey yanıtı geçerli biçimde alınamadı.');
      }
    } catch (err: any) {
      setError(err.message || 'Multi-Agent Konseyi çalıştırılamadı.');
    } finally {
      setIsLoading(false);
    }
  };

  const activeAgent = agents.find((a) => a.id === activeAgentId) || agents[0];

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D5E00] font-semibold">
              02 · MULTI-AGENT VERİ KONSEYİ
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${engineInfo.badgeClass}`}
            >
              {crossProviderActive
                ? 'Çapraz Sağlayıcı (Gemini 4 + Claude 5)'
                : engineInfo.shortName}
            </span>
          </div>
          <h3 className="font-display text-xl font-bold text-[#16171B]">
            Üç bağımsız uzman değerlendirmesi
          </h3>
          <p className="text-xs text-[#5F6570]">
            Veri Bilimci, İş Stratejisti ve Kalite Denetçisi verinizi farklı açılardan inceler.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchCouncil}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#146C43] text-[#146C43] hover:bg-[#146C43] hover:text-white font-semibold text-xs transition disabled:opacity-50 whitespace-nowrap"
        >
          {isLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Play className="w-3.5 h-3.5" />
          )}
          <span>
            {isLoading
              ? 'Değerlendiriliyor...'
              : agents.length > 0
              ? 'Konseyi Yenile'
              : 'Konseyi Topla'}
          </span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!isLoading && agents.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {agents.map((agent, idx) => {
              const isActive = agent.id === activeAgentId;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setActiveAgentId(agent.id)}
                  className={`p-4 rounded-2xl text-left border transition flex flex-col gap-2 ${
                    isActive
                      ? 'bg-[#16171B] border-[#16171B] text-[#FFF9EC]'
                      : 'bg-[#FAF6EA] border-[#E6E2D8] text-[#16171B] hover:border-[#D4CFC2]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-display text-2xl font-bold leading-none ${
                        isActive ? 'text-[#FDC70C]' : INDEX_COLORS[idx % INDEX_COLORS.length]
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    {agent.qualityScore !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums ${
                          isActive
                            ? 'bg-[#FDC70C] text-[#16171B]'
                            : 'bg-[#FDF3D2] text-[#7D5E00]'
                        }`}
                      >
                        %{agent.qualityScore}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="font-display text-sm font-bold block">{agent.name}</span>
                    <span
                      className={`text-[11px] block mt-0.5 ${
                        isActive ? 'text-[#B7BBC4]' : 'text-[#5F6570]'
                      }`}
                    >
                      {agent.role}
                    </span>
                  </div>
                  {agent.modelUsed && (
                    <span
                      className={`text-[10px] font-mono truncate ${
                        isActive ? 'text-[#9A9FA8]' : 'text-[#7C828D]'
                      }`}
                    >
                      {agent.modelUsed}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeAgent && (
            <div className="p-6 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E6E2D8]">
                <div>
                  <div className="font-display text-base font-bold text-[#16171B] flex flex-wrap items-center gap-2">
                    <span>{activeAgent.name}</span>
                    {activeAgent.modelUsed && (
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white border border-[#E6E2D8] text-[#5F6570]">
                        {activeAgent.modelUsed}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#5F6570] mt-0.5">{activeAgent.keyFocus}</div>
                </div>
                {activeAgent.qualityScore !== undefined && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF3D2] border border-[#F3D878] text-[#7D5E00] text-xs font-mono font-bold tabular-nums">
                    <Award className="w-3.5 h-3.5" />
                    <span>{activeAgent.qualityScore}/100</span>
                  </div>
                )}
              </div>

              <div className="editorial-prose text-xs max-w-none">
                <ReactMarkdown>{activeAgent.analysis}</ReactMarkdown>
              </div>
            </div>
          )}

          {councilSummary && (
            <div className="p-3.5 rounded-xl bg-[#E7F5EC] border border-[#B7DFC7] text-xs text-[#146C43] font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{councilSummary}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
