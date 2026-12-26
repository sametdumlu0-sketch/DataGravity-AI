import React, { useState, useEffect, useRef } from 'react';
import {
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

const NODE_ACCENTS = ['#FDC70C', '#F0651A', '#34C38F'];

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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B84308] font-semibold">
              BİLGİ AĞI · KNOWLEDGE GRAPH
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${engineInfo.badgeClass}`}
            >
              {engineInfo.shortName}
            </span>
          </div>
          <h3 className="font-display text-xl font-bold text-[#16171B]">
            Çoklu veri seti ilişki haritası
          </h3>
          <p className="text-xs text-[#5F6570]">
            Ortak anahtar (Primary/Foreign Key) ve semantik bağlantıları keşfedin.
          </p>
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-[#146C43] text-[#146C43] hover:bg-[#146C43] hover:text-white transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Veri Seti Ekle</span>
          </button>
          <button
            type="button"
            onClick={fetchKnowledgeGraph}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#16171B] hover:bg-[#2A2C34] text-[#FFF9EC] transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Tara</span>
          </button>
        </div>
      </div>

      {graphData?.summary && (
        <div className="px-4 py-3 rounded-xl bg-[#FAF6EA] border border-[#E6E2D8] text-xs text-[#16171B]">
          {graphData.summary}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Intentional Charcoal #16171B Architecture Diagram Viewport */}
        <div className="lg:col-span-2 bg-[#16171B] border border-[#262830] rounded-2xl relative h-[360px] overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-16 w-60 h-60 rounded-full bg-[#FDC70C]/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -right-16 w-60 h-60 rounded-full bg-[#146C43]/15 blur-3xl"
          />

          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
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
                  stroke={NODE_ACCENTS[idx % NODE_ACCENTS.length]}
                  strokeWidth="0.6"
                  strokeDasharray="1.5 1.2"
                  opacity="0.85"
                />
              );
            })}
          </svg>

          {nodes.map((node, idx) => {
            const pos = getNodeCoords(idx, nodes.length);
            const isSelected = selectedNode?.id === node.id;
            const accent = NODE_ACCENTS[idx % NODE_ACCENTS.length];
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNode(node)}
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  transform: 'translate(-50%, -50%)',
                  borderColor: isSelected ? accent : '#323540',
                }}
                className="absolute w-52 p-4 rounded-2xl border bg-[#202229] hover:bg-[#252830] text-left transition"
              >
                <div className="flex items-center gap-2 mb-2.5">
                  <Database className="w-4 h-4 flex-shrink-0" style={{ color: accent }} />
                  <span className="font-display text-xs font-bold text-[#FFF9EC] truncate">
                    {node.label}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {node.columns.slice(0, 3).map((col) => (
                    <span
                      key={col}
                      className="px-2 py-0.5 rounded-full bg-white/8 text-[10px] font-mono text-[#D6D9E0] truncate max-w-[90px]"
                    >
                      {col}
                    </span>
                  ))}
                  {node.columns.length > 3 && (
                    <span className="text-[10px] text-[#9A9FA8] font-mono">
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#146C43]/25 border border-[#34C38F]/40 text-[#86EFAC] text-[10px] font-mono"
                >
                  <Link2 className="w-3 h-3" />
                  <span>{edge.relation}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Selected Node Details */}
        <div className="bg-[#FAF6EA] border border-[#E6E2D8] rounded-2xl p-4 space-y-3 h-[360px] flex flex-col">
          <div className="flex items-center gap-2 pb-2.5 border-b border-[#E6E2D8]">
            <Table className="w-4 h-4 text-[#146C43]" />
            <h4 className="font-display text-xs font-bold text-[#16171B]">Seçili Tablo Şeması</h4>
          </div>

          {selectedNode ? (
            <div className="flex-1 flex flex-col min-h-0 space-y-2.5">
              <div className="text-xs font-mono font-semibold text-[#16171B] truncate">
                {selectedNode.label}
              </div>
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {selectedNode.columns.map((col) => (
                  <div
                    key={col}
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#E6E2D8] flex items-center justify-between text-[11px] font-mono"
                  >
                    <span className="text-[#16171B] truncate">{col}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#146C43] flex-shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-[#5F6570]">
              İncelemek için bir düğüm seçin
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
