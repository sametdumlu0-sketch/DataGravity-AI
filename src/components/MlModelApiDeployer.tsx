import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Terminal,
  BarChart2,
  CheckCircle2,
  AlertTriangle,
  Code2,
  Send,
} from 'lucide-react';
import { AiRuntimeConfig, DatasetAnalysisContext } from '../types/data';
import { aiFetch, getActiveModelId, getEngineDisplayInfo } from '../utils/apiClient';

interface FeatureImportance {
  feature: string;
  importance: number;
}

interface DeployedModelInfo {
  modelName: string;
  targetVariable: string;
  modelMetrics: {
    accuracy: string;
    f1Score: string;
    rocAuc: string;
  };
  featureImportances: FeatureImportance[];
  curlCode: string;
  pythonCode: string;
  jsCode: string;
  usedModel?: string;
}

interface PredictionResponse {
  prediction: string;
  confidenceScore: number;
  explanation: string;
  recommendedAction: string;
}

interface MlModelApiDeployerProps {
  context: DatasetAnalysisContext;
  aiConfig: AiRuntimeConfig;
}

export const MlModelApiDeployer: React.FC<MlModelApiDeployerProps> = ({
  context,
  aiConfig,
}) => {
  const [targetVariable, setTargetVariable] = useState('');
  const [modelInfo, setModelInfo] = useState<DeployedModelInfo | null>(null);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployError, setDeployError] = useState<string | null>(null);

  const [inputValues, setInputValues] = useState<Record<string, any>>({});
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictionResult, setPredictionResult] = useState<PredictionResponse | null>(null);
  const [predictError, setPredictError] = useState<string | null>(null);

  const [activeCodeTab, setActiveCodeTab] = useState<'curl' | 'python' | 'js'>('curl');
  const [copiedCode, setCopiedCode] = useState(false);

  const engineInfo = getEngineDisplayInfo(aiConfig.engineMode, getActiveModelId(aiConfig));

  useEffect(() => {
    if (context.columns.length > 0) {
      setTargetVariable(context.columns[context.columns.length - 1].name);
      setModelInfo(null);
      setPredictionResult(null);
    }
  }, [context.filename, context.columns]);

  const handleDeployModel = async () => {
    if (!targetVariable) return;
    setIsDeploying(true);
    setDeployError(null);
    setModelInfo(null);
    setPredictionResult(null);

    try {
      const data = await aiFetch<DeployedModelInfo>(
        '/api/deploy-model',
        {
          dataContext: context.contextMarkdown,
          targetVariable,
          sampleRows: context.allData.slice(0, 5),
          allData: context.allData,
          filename: context.filename,
        },
        aiConfig
      );
      setModelInfo(data);

      const initialInputs: Record<string, any> = {};
      context.columns.forEach((col) => {
        if (col.name !== targetVariable) {
          initialInputs[col.name] = context.allData[0]?.[col.name] ?? '';
        }
      });
      setInputValues(initialInputs);
    } catch (err: any) {
      setDeployError(err.message || 'ML Modeli eğitilemedi.');
    } finally {
      setIsDeploying(false);
    }
  };

  const handlePredict = async () => {
    setIsPredicting(true);
    setPredictError(null);
    try {
      const data = await aiFetch<PredictionResponse>(
        '/api/predict-model',
        {
          targetVariable,
          inputData: inputValues,
          dataContext: context.contextMarkdown,
          allData: context.allData,
          filename: context.filename,
        },
        aiConfig
      );
      setPredictionResult(data);
    } catch (err: any) {
      setPredictError(err.message || 'Tahmin alınamadı.');
    } finally {
      setIsPredicting(false);
    }
  };

  const copyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const maxImportance = Math.max(
    ...(modelInfo?.featureImportances || []).map((f) => Number(f.importance) || 0),
    1
  );

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D5E00] font-semibold">
              03 · MLOPS &amp; REST API WORKBENCH
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono ${engineInfo.badgeClass}`}
            >
              {engineInfo.modelLabel}
            </span>
          </div>
          <h3 className="font-display text-xl font-bold text-[#16171B]">
            ML Model Eğitici &amp; Canlı Tahmin İstemcisi
          </h3>
          <p className="text-xs text-[#5F6570]">
            Hedef değişkeni seçin; RandomForest modeli eğitilsin, öznitelik önemlilikleri ve REST API örnekleri oluşturulsun.
          </p>
        </div>
      </div>

      {/* Target selector */}
      <div className="p-4 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
        <div className="flex-1 space-y-1">
          <label className="font-mono text-[10px] uppercase tracking-wider text-[#5F6570] block">
            Hedef Değişken (Target)
          </label>
          <select
            value={targetVariable}
            onChange={(e) => setTargetVariable(e.target.value)}
            className="w-full bg-white border border-[#E6E2D8] rounded-full px-4 py-2 text-xs text-[#16171B] font-medium focus:outline-none focus:border-[#146C43]"
          >
            {context.columns.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleDeployModel}
          disabled={isDeploying}
          className="px-6 py-2.5 rounded-full bg-[#FDC70C] hover:bg-[#F2BA00] disabled:opacity-50 text-[#16171B] font-bold text-xs transition inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          {isDeploying ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          <span>{isDeploying ? 'Eğitiliyor...' : 'Modeli Eğit & API Oluştur'}</span>
        </button>
      </div>

      {deployError && (
        <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{deployError}</span>
        </div>
      )}

      {modelInfo && (
        <div className="space-y-5">
          {/* Metrics Strip */}
          <div className="p-5 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#146C43] block">
                EĞİTİLEN MODEL
              </span>
              <h4 className="font-display text-base font-bold text-[#16171B]">
                {modelInfo.modelName}
              </h4>
              <p className="text-xs text-[#5F6570]">
                Hedef: <span className="font-mono text-[#16171B] font-medium">{modelInfo.targetVariable}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {[
                ['Doğruluk / R²', modelInfo.modelMetrics?.accuracy || '-', 'text-[#146C43]'],
                ['F1 / MAE', modelInfo.modelMetrics?.f1Score || '-', 'text-[#B84308]'],
                ['Tip / AUC', modelInfo.modelMetrics?.rocAuc || '-', 'text-[#7D5E00]'],
              ].map(([label, val, color]) => (
                <div
                  key={label}
                  className="px-4 py-2 rounded-xl bg-white border border-[#E6E2D8] text-center min-w-[100px]"
                >
                  <span className="text-[10px] font-mono uppercase text-[#5F6570] block">
                    {label}
                  </span>
                  <span className={`font-display text-sm font-bold tabular-nums ${color}`}>
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Feature Importances Bars */}
          {Array.isArray(modelInfo.featureImportances) && modelInfo.featureImportances.length > 0 && (
            <div className="p-5 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#16171B]">
                <BarChart2 className="w-4 h-4 text-[#146C43]" />
                <span>Öznitelik Önemlilikleri (Feature Importances)</span>
              </div>
              <div className="space-y-2.5">
                {modelInfo.featureImportances.map((fi, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-[#16171B]">{fi.feature}</span>
                      <span className="text-[#146C43] font-semibold tabular-nums">
                        %{fi.importance}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white border border-[#E6E2D8] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          idx === 0 ? 'bg-[#146C43]' : idx === 1 ? 'bg-[#F0651A]' : 'bg-[#FDC70C]'
                        }`}
                        style={{
                          width: `${Math.min(100, (Number(fi.importance) / maxImportance) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mini Postman Workbench */}
          <div className="p-5 rounded-2xl bg-[#FAF6EA] border border-[#E6E2D8] space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E6E2D8]">
              <h4 className="font-display text-sm font-bold text-[#16171B] flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#146C43]" />
                Canlı Tahmin Test İstemcisi
              </h4>
              <span className="text-[10px] font-mono text-[#5F6570]">POST /api/predict-model</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {context.columns
                .filter((c) => c.name !== targetVariable)
                .map((col) => (
                  <div key={col.name} className="space-y-1">
                    <label className="text-[11px] font-mono text-[#5F6570] truncate block">
                      {col.name}
                    </label>
                    <input
                      type="text"
                      value={inputValues[col.name] ?? ''}
                      onChange={(e) =>
                        setInputValues({ ...inputValues, [col.name]: e.target.value })
                      }
                      className="w-full bg-white border border-[#E6E2D8] rounded-full px-3.5 py-1.5 text-xs font-mono text-[#16171B] focus:outline-none focus:border-[#146C43]"
                    />
                  </div>
                ))}
            </div>

            <button
              type="button"
              onClick={handlePredict}
              disabled={isPredicting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#16171B] hover:bg-[#2A2C34] disabled:opacity-50 text-[#FFF9EC] font-semibold text-xs transition"
            >
              {isPredicting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FDC70C]" />
              ) : (
                <Send className="w-3.5 h-3.5 text-[#FDC70C]" />
              )}
              <span>{isPredicting ? 'Tahmin Yapılıyor...' : 'Canlı Tahmin Çalıştır'}</span>
            </button>

            {predictError && (
              <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs">
                {predictError}
              </div>
            )}

            {predictionResult && (
              <div className="p-4 rounded-2xl bg-white border border-[#B7DFC7] space-y-2 animate-fadeIn">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#146C43]">
                    <CheckCircle2 className="w-4 h-4" /> Tahmin Sonucu
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E7F5EC] text-[#146C43] font-mono text-[11px] font-bold tabular-nums">
                    %{predictionResult.confidenceScore} güven
                  </span>
                </div>
                <div className="font-display text-lg font-bold text-[#16171B] font-mono">
                  {predictionResult.prediction}
                </div>
                <p className="text-xs text-[#5F6570]">{predictionResult.explanation}</p>
                {predictionResult.recommendedAction && (
                  <p className="text-[11px] text-[#7D5E00] bg-[#FDF3D2] border border-[#F3D878] rounded-xl p-3">
                    <strong>Öneri:</strong> {predictionResult.recommendedAction}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Code Snippets — Intentional Charcoal #16171B Code Block */}
          <div className="p-5 rounded-2xl bg-[#16171B] border border-[#262830] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FFF9EC]">
                <Code2 className="w-4 h-4 text-[#FDC70C]" />
                <span>API İstek Örnekleri</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-0.5 rounded-full bg-white/10 text-[11px]">
                  {(['curl', 'python', 'js'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setActiveCodeTab(t)}
                      className={`px-3 py-1 rounded-full font-mono font-semibold transition ${
                        activeCodeTab === t
                          ? 'bg-[#FDC70C] text-[#16171B]'
                          : 'text-[#B7BBC4] hover:text-white'
                      }`}
                    >
                      {t === 'js' ? 'JavaScript' : t === 'python' ? 'Python' : 'cURL'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyCode(
                      activeCodeTab === 'curl'
                        ? modelInfo.curlCode
                        : activeCodeTab === 'python'
                        ? modelInfo.pythonCode
                        : modelInfo.jsCode
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FFF9EC] text-[11px]"
                >
                  {copiedCode ? (
                    <Check className="w-3 h-3 text-[#34C38F]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedCode ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              </div>
            </div>

            <pre className="bg-[#0F1013] border border-[#2B2D36] rounded-xl p-4 text-[11px] font-mono text-[#E6E4DC] overflow-x-auto">
              <code>
                {activeCodeTab === 'curl'
                  ? modelInfo.curlCode
                  : activeCodeTab === 'python'
                  ? modelInfo.pythonCode
                  : modelInfo.jsCode}
              </code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
