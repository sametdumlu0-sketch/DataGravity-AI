import React, { useState, useEffect, useRef } from 'react';
import {
  Share2,
  Database,
  Link2,
  RefreshCw,
  CheckCircle2,
  Table,
  Plus,
} from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext } from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';
import { parseCSVBuffer, parseExcelBuffer, parseJSONString } from '../utils/dataAnalyzer';

interface KnowledgeGraphViewProps {
  context: DatasetAnalysisContext;
  allDatasets: DatasetAnalysisContext[];
  onAddDatasets: (datasets: DatasetAnalysisContext[]) => void;
  aiConfig: AiRuntimeConfig;
}

interface GraphNode {
  id: string;
  label: string;
  type: string;
  columns: string[];
}

interface GraphEdge {
  source: string;
  target: string;
  relation: string;
  description: string;
}

interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  summary: string;
}

export const KnowledgeGraphView: React.FC<KnowledgeGraphViewProps> = ({
  context,
  allDatasets,
  onAddDatasets,
  aiConfig,
}) => {
  const datasets = allDatasets.length > 0 ? allDatasets : [context];
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  const fetchKnowledgeGraph = async () => {
    setIsLoading(true);
    try {
      const payload = {
        datasets: datasets.map((d) => ({
          filename: d.filename,
          columns: d.columns.map((c) => c.name),
          sampleRows: (d.allData || []).slice(0, 5),
        })),
      };

      const data = await aiFetch<GraphData>('/api/link-datasets', payload, aiConfig);
      setGraphData(data);
      if (data.nodes && data.nodes.length > 0) {
        setSelectedNode(data.nodes[0]);
      }
    } catch {
      const fallbackNodes: GraphNode[] = datasets.map((d, idx) => ({
        id: `t${idx + 1}`,
        label: d.filename,
        type: 'dataset',
        columns: d.columns.map((c) => c.name),
      }));
      setGraphData({
        nodes: fallbackNodes,
        edges: [],
        summary: 'Yerel düğüm haritası oluşturuldu.',
      });
      setSelectedNode(fallbackNodes[0] || null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchKnowledgeGraph();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasets.length, context.filename]);

  const handleAddFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const added: DatasetAnalysisContext[] = [];
    for (const f of Array.from(e.target.files)) {
      try {
        const lower = f.name.toLowerCase();
        if (lower.endsWith('.csv') || lower.endsWith('.txt')) {
          added.push(parseCSVBuffer(await f.arrayBuffer(), f.name));
        } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
          added.push(parseExcelBuffer(await f.arrayBuffer(), f.name));
        } else if (lower.endsWith('.json')) {
          added.push(parseJSONString(await f.text(), f.name));
        }
      } catch {
        // skip unreadable file
      }
    }
    if (added.length > 0) {
      onAddDatasets(added);
    }
    e.target.value = '';
  };

  // Compute node positions evenly on a clean circle/row for SVG edges
  const nodes = graphData?.nodes || [];
  const edges = graphData?.edges || [];
  const getNodeCoords = (idx: number, total: number) => {
    if (total === 1) return { x: 50, y: 50 };
    if (total === 2) return idx === 0 ? { x: 26, y: 50 } : { x: 74, y: 50 };
    const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
    return {
      x: 50 + Math.cos(angle) * 32,
      y: 50 + Math.sin(angle) * 30,
    };
  };

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-100">Veri Bilgi Ağı (Knowledge Graph)</h3>
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${engineInfo.badgeClass}`}>
                {engineInfo.shortName}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Çoklu veri setleri arasındaki ortak anahtar (Primary/Foreign Key) ve semantik ilişkileri keşfedin.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".csv,.xlsx,.xls,.json"
            onChange={handleAddFiles}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Veri Seti Ekle</span>
          </button>
          <button
            type="button"
            onClick={fetchKnowledgeGraph}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-slate-200 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Tara</span>
          </button>
        </div>
      </div>

      {graphData?.summary && (
        <div className="px-4 py-3 rounded-xl bg-[#0B0E15] border border-white/[0.07] text-xs text-slate-300">
          {graphData.summary}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Visual Graph Canvas */}
        <div className="lg:col-span-2 bg-[#0B0E15] border border-white/[0.08] rounded-xl relative h-[360px] overflow-hidden">
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
            {edges.map((edge, idx) => {
              const sIdx = nodes.findIndex((n) => n.id === edge.source);
              const tIdx = nodes.findIndex((n) => n.id === edge.target);
              if (sIdx === -1 || tIdx === -1) return null;
              const p1 = getNodeCoords(sIdx, nodes.length);
              const p2 = getNodeCoords(tIdx, nodes.length);
              return (
                <line
                  key={idx}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#0ea5e9"
                  strokeWidth="0.6"
                  strokeDasharray="1.5 1.2"
                  opacity="0.8"
                />
              );
            })}
          </svg>

          {nodes.map((node, idx) => {
            const pos = getNodeCoords(idx, nodes.length);
            const isSelected = selectedNode?.id === node.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNode(node)}
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute w-48 p-3.5 rounded-xl border text-left transition ${
                  isSelected
                    ? 'bg-[#131d2d] border-sky-400 shadow-lg'
                    : 'bg-[#11151E] border-white/[0.12] hover:border-white/30'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Database className="w-4 h-4 text-sky-400 flex-shrink-0" />
                  <span className="text-xs font-bold text-white truncate">{node.label}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {node.columns.slice(0, 3).map((col) => (
                    <span
                      key={col}
                      className="px-1.5 py-0.5 rounded bg-white/[0.05] text-[10px] font-mono text-slate-300 truncate max-w-[85px]"
                    >
                      {col}
                    </span>
                  ))}
                  {node.columns.length > 3 && (
                    <span className="text-[10px] text-slate-500 font-mono">
                      +{node.columns.length - 3}
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          {edges.length > 0 && (
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
              {edges.map((edge, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/12 border border-emerald-500/25 text-emerald-300 text-[10px] font-mono"
                >
                  <Link2 className="w-3 h-3" />
                  <span>{edge.relation}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Selected Node Details */}
        <div className="bg-[#0B0E15] border border-white/[0.08] rounded-xl p-4 space-y-3 h-[360px] flex flex-col">
          <div className="flex items-center gap-2 pb-2.5 border-b border-white/[0.07]">
            <Table className="w-4 h-4 text-sky-400" />
            <h4 className="text-xs font-bold text-slate-200">Seçili Tablo Şeması</h4>
          </div>

          {selectedNode ? (
            <div className="flex-1 flex flex-col min-h-0 space-y-2.5">
              <div className="text-xs font-mono font-bold text-white truncate">
                {selectedNode.label}
              </div>
              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {selectedNode.columns.map((col) => (
                  <div
                    key={col}
                    className="px-2.5 py-1.5 rounded-lg bg-[#11151E] border border-white/[0.06] flex items-center justify-between text-[11px] font-mono"
                  >
                    <span className="text-slate-200 truncate">{col}</span>
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
              İncelemek için bir düğüm seçin
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
