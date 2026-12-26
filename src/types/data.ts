export type ColumnDataType = 'numeric' | 'categorical' | 'boolean' | 'datetime';

export type EngineMode = 'gemini' | 'claude' | 'python';
export type WorkspaceTab = 'report' | 'chat' | 'charts' | 'insights' | 'table' | 'mlops';

export interface AiModelOption {
  id: string;
  name: string;
  shortName: string;
  provider: 'gemini' | 'claude';
  tier: 'flagship' | 'frontier' | 'balanced' | 'fast';
  badge: string;
  contextWindow: string;
  description: string;
}

export interface AiRuntimeConfig {
  engineMode: EngineMode;
  geminiModel: string;
  claudeModel: string;
  geminiApiKey: string;
  anthropicApiKey: string;
  autoFallback: boolean;
}

export interface ProviderStatus {
  geminiConfigured: boolean;
  geminiKeyCount: number;
  claudeConfigured: boolean;
  claudeKeyCount: number;
  pythonAvailable: boolean;
}

export interface ModelComparisonSide {
  engine: EngineMode;
  model: string;
  report: string;
  latencyMs: number;
  isOffline?: boolean;
  error?: string;
}

export interface ModelComparisonResponse {
  left: ModelComparisonSide;
  right: ModelComparisonSide;
  consensusSummary: string;
}

export interface NumericColumnStats {
  columnName: string;
  count: number;
  mean: number;
  std: number;
  min: number;
  q25: number;
  median: number;
  q75: number;
  max: number;
  nullCount: number;
}

export interface CategoricalColumnStats {
  columnName: string;
  count: number;
  unique: number;
  topValue: string;
  topFreq: number;
  nullCount: number;
  topCategories: { value: string; count: number; percentage: number }[];
}

export interface ColumnInfo {
  name: string;
  type: ColumnDataType;
  nullCount: number;
  nullPercentage: number;
  sampleValues: (string | number | boolean | null)[];
}

export interface ExcelFileData {
  filename: string;
  buffer: ArrayBuffer;
  sheetNames: string[];
}

export interface DatasetAnalysisContext {
  filename: string;
  rowCount: number;
  columnCount: number;
  columns: ColumnInfo[];
  numericStats: NumericColumnStats[];
  categoricalStats: CategoricalColumnStats[];
  headRows: Record<string, any>[];
  allData: Record<string, any>[];
  contextMarkdown: string;
  detectedEncoding?: string;
  activeSheetName?: string;
  availableSheets?: string[];
  isSummarizedForLLM?: boolean;
}

export type ChartType = 'bar' | 'line' | 'pie' | 'area';

export interface AIChartRecommendation {
  id: string;
  type: ChartType;
  title: string;
  description: string;
  reasoning: string;
  xAxisKey: string;
  yAxisKey: string;
  aggregateType?: 'sum' | 'avg' | 'count' | 'max' | 'min';
  color?: string;
  data: Record<string, any>[];
}

export interface SampleDataset {
  id: string;
  title: string;
  description: string;
  category: string;
  iconName: string;
  csvData: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isError?: boolean;
  usedEngine?: EngineMode;
  usedModel?: string;
  latencyMs?: number;
}

export interface AnalysisSection {
  id: string;
  title: string;
  icon: string;
  content: string;
}

export interface SimulatorCoefficient {
  driver: string;
  target: string;
  elasticity: number;
  description: string;
}

export interface SimulatorResponse {
  baselineStats: Record<string, number>;
  coefficients: SimulatorCoefficient[];
  insightSummary?: string;
  usedEngine?: EngineMode;
  usedModel?: string;
  isOffline?: boolean;
}

export interface EngineMeta {
  usedEngine?: EngineMode;
  usedModel?: string;
  latencyMs?: number;
  isOffline?: boolean;
}
