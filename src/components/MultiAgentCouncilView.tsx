import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Users,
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-100">Multi-Agent Veri Konseyi</h3>
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${engineInfo.badgeClass}`}>
                {crossProviderActive ? 'Çapraz Sağlayıcı (Gemini 4 + Claude 5)' : engineInfo.shortName}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Veri Bilimci, İş Stratejisti ve Kalite Denetçisi verinizi 3 bağımsız perspektiften değerlendirir.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchCouncil}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-white font-semibold text-xs transition disabled:opacity-50 whitespace-nowrap"
        >
          {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isLoading ? 'Değerlendiriliyor...' : agents.length > 0 ? 'Konseyi Yenile' : 'Konseyi Topla'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!isLoading && agents.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {agents.map((agent) => {
              const isActive = agent.id === activeAgentId;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setActiveAgentId(agent.id)}
                  className={`p-3.5 rounded-xl text-left border transition flex items-start gap-3 ${
                    isActive
                      ? 'bg-[#0B0E15] border-sky-500/60'
                      : 'bg-[#0B0E15]/60 border-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-lg flex-shrink-0"
                    style={{ backgroundColor: `${agent.color}1F` }}
                  >
                    {agent.avatar}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-100 truncate">{agent.name}</span>
                      {agent.qualityScore !== undefined && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-mono font-bold tabular-nums">
                          %{agent.qualityScore}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 block truncate">{agent.role}</span>
                    {agent.modelUsed && (
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-white/[0.05] text-[10px] font-mono text-slate-400 truncate max-w-full">
                        {agent.modelUsed}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {activeAgent && (
            <div className="p-5 rounded-xl bg-[#0B0E15] border border-white/[0.08] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{activeAgent.avatar}</span>
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      {activeAgent.name}
                      {activeAgent.modelUsed && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-slate-300">
                          {activeAgent.modelUsed}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">{activeAgent.keyFocus}</div>
                  </div>
                </div>
                {activeAgent.qualityScore !== undefined && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/12 border border-amber-500/25 text-amber-300 text-xs font-mono font-bold tabular-nums">
                    <Award className="w-4 h-4" />
                    <span>{activeAgent.qualityScore}/100</span>
                  </div>
                )}
              </div>

              <div className="prose prose-invert max-w-none text-xs text-slate-300 prose-headings:text-slate-100 prose-strong:text-sky-300 prose-code:text-emerald-300">
                <ReactMarkdown>{activeAgent.analysis}</ReactMarkdown>
              </div>
            </div>
          )}

          {councilSummary && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{councilSummary}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
