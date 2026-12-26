import React, { useState, useEffect } from 'react';
import {
  Zap,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Terminal,
  Cpu,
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-100">ML Model Eğitici & REST API Workbench</h3>
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono ${engineInfo.badgeClass}`}>
                {engineInfo.modelLabel}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Hedef değişkeni seçin; RandomForest modeli eğitilsin, öznitelik önemlilikleri ve canlı tahmin istemcisi oluşturulsun.
            </p>
          </div>
        </div>
      </div>

      {/* Target selector */}
      <div className="p-4 rounded-xl bg-[#0B0E15] border border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
        <div className="flex-1 space-y-1">
          <label className="text-[11px] font-semibold text-slate-400 block">
            Hedef Değişken (Target)
          </label>
          <select
            value={targetVariable}
            onChange={(e) => setTargetVariable(e.target.value)}
            className="w-full bg-[#11151E] border border-white/10 rounded-lg px-3 py-2 text-xs text-slate-100 font-medium focus:outline-none focus:border-sky-500"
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
          className="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-[#090B10] font-bold text-xs transition inline-flex items-center justify-center gap-2 whitespace-nowrap h-[34px]"
        >
          {isDeploying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{isDeploying ? 'Eğitiliyor...' : 'Modeli Eğit & API Oluştur'}</span>
        </button>
      </div>

      {deployError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{deployError}</span>
        </div>
      )}

      {modelInfo && (
        <div className="space-y-5">
          {/* Metrics Strip */}
          <div className="p-4 rounded-xl bg-[#0B0E15] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-400">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">{modelInfo.modelName}</h4>
                <p className="text-xs text-slate-400">
                  Hedef: <span className="font-mono text-sky-300">{modelInfo.targetVariable}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {[
                ['Doğruluk / R²', modelInfo.modelMetrics?.accuracy || '-', 'text-emerald-400'],
                ['F1 / MAE', modelInfo.modelMetrics?.f1Score || '-', 'text-sky-400'],
                ['Tip / AUC', modelInfo.modelMetrics?.rocAuc || '-', 'text-amber-400'],
              ].map(([label, val, color]) => (
                <div key={label} className="px-3 py-1.5 rounded-lg bg-[#11151E] border border-white/[0.07] text-center min-w-[90px]">
                  <span className="text-[10px] text-slate-500 block">{label}</span>
                  <span className={`text-xs font-mono font-bold tabular-nums ${color}`}>{val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Feature Importances Bars */}
          {Array.isArray(modelInfo.featureImportances) && modelInfo.featureImportances.length > 0 && (
            <div className="p-5 rounded-xl bg-[#0B0E15] border border-white/[0.08] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <BarChart2 className="w-4 h-4 text-sky-400" />
                <span>Öznitelik Önemlilikleri (Feature Importances)</span>
              </div>
              <div className="space-y-2.5">
                {modelInfo.featureImportances.map((fi, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-slate-300">{fi.feature}</span>
                      <span className="text-sky-300 font-bold tabular-nums">%{fi.importance}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#11151E] overflow-hidden">
                      <div
                        className="h-full bg-sky-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, (Number(fi.importance) / maxImportance) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mini Postman Workbench */}
          <div className="p-5 rounded-xl bg-[#0B0E15] border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.07]">
              <h4 className="text-xs font-bold text-slate-100 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                Canlı Tahmin Test İstemcisi
              </h4>
              <span className="text-[10px] font-mono text-slate-500">POST /api/predict-model</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {context.columns
                .filter((c) => c.name !== targetVariable)
                .map((col) => (
                  <div key={col.name} className="space-y-1">
                    <label className="text-[11px] font-mono text-slate-400 truncate block">{col.name}</label>
                    <input
                      type="text"
                      value={inputValues[col.name] ?? ''}
                      onChange={(e) => setInputValues({ ...inputValues, [col.name]: e.target.value })}
                      className="w-full bg-[#11151E] border border-white/10 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                ))}
            </div>

            <button
              type="button"
              onClick={handlePredict}
              disabled={isPredicting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs transition"
            >
              {isPredicting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{isPredicting ? 'Tahmin Yapılıyor...' : 'Canlı Tahmin Çalıştır'}</span>
            </button>

            {predictError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                {predictError}
              </div>
            )}

            {predictionResult && (
              <div className="p-4 rounded-xl bg-[#11151E] border border-emerald-500/30 space-y-2 animate-fadeIn">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" /> Tahmin Sonucu
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[11px] font-bold tabular-nums">
                    %{predictionResult.confidenceScore} güven
                  </span>
                </div>
                <div className="text-base font-extrabold text-white font-mono">
                  {predictionResult.prediction}
                </div>
                <p className="text-xs text-slate-300">{predictionResult.explanation}</p>
                {predictionResult.recommendedAction && (
                  <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5">
                    <strong>Öneri:</strong> {predictionResult.recommendedAction}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Code Snippets */}
          <div className="p-5 rounded-xl bg-[#0B0E15] border border-white/[0.08] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <Code2 className="w-4 h-4 text-sky-400" />
                <span>API İstek Örnekleri</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-0.5 rounded-lg bg-[#11151E] border border-white/[0.08] text-[11px]">
                  {(['curl', 'python', 'js'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setActiveCodeTab(t)}
                      className={`px-2.5 py-1 rounded-md font-mono font-semibold transition ${
                        activeCodeTab === t ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-slate-200'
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
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-[11px]"
                >
                  {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCode ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              </div>
            </div>

            <pre className="bg-[#11151E] border border-white/[0.07] rounded-lg p-3.5 text-[11px] font-mono text-emerald-300 overflow-x-auto">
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
