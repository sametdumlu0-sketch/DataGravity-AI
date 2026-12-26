import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  GEMINI_MODELS,
  CLAUDE_MODELS,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_CLAUDE_MODEL,
  EngineMode,
  getGeminiKeys,
  getAnthropicKeys,
  generateTextWithAI,
  extractJsonFromText,
} from './server/aiEngine';
import { runPythonOfflineAnalysis, checkPythonAvailable } from './server/pythonRunner';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'datagravity_ai_v3_secret_jwt_key_2026';

app.use(express.json({ limit: '25mb' }));

// Simple single-source-of-truth JSON Database Store
const DB_FILE_PATH = path.join(process.cwd(), 'data_store.json');

interface DbUser {
  id: string;
  name: string;
  email: string;
  password: string;
  plan: string;
}

interface DbStore {
  users: DbUser[];
  history: any[];
}

function readDb(): DbStore {
  try {
    if (!fs.existsSync(DB_FILE_PATH)) {
      const initial: DbStore = { users: [], history: [] };
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(initial, null, 2));
      return initial;
    }
    const content = fs.readFileSync(DB_FILE_PATH, 'utf8');
    const parsed = JSON.parse(content);
    return {
      users: Array.isArray(parsed?.users) ? parsed.users : [],
      history: Array.isArray(parsed?.history) ? parsed.history : [],
    };
  } catch {
    return { users: [], history: [] };
  }
}

function writeDb(data: DbStore) {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('Failed to write db:', e);
  }
}

interface RequestAiContext {
  engineMode: EngineMode;
  model?: string;
  allowFallback: boolean;
  geminiApiKey?: string;
  anthropicApiKey?: string;
}

function getHeaderString(req: express.Request, name: string): string | undefined {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0]?.trim() || undefined;
  return typeof val === 'string' && val.trim() ? val.trim() : undefined;
}

function getRequestAiContext(req: express.Request): RequestAiContext {
  const rawEngine = String(req.body?.engineMode || process.env.DEFAULT_ENGINE || 'gemini').toLowerCase();
  const engineMode: EngineMode =
    rawEngine === 'claude' ? 'claude' : rawEngine === 'python' ? 'python' : 'gemini';

  return {
    engineMode,
    model: typeof req.body?.model === 'string' ? req.body.model.trim() : undefined,
    allowFallback: req.body?.allowFallback !== false,
    geminiApiKey: getHeaderString(req, 'x-gemini-api-key'),
    anthropicApiKey: getHeaderString(req, 'x-anthropic-api-key'),
  };
}

function buildPythonPayload(reqBody: any, action: string) {
  const datasetCtx = reqBody?.datasetContext;
  const rows = reqBody?.allData || reqBody?.rows || reqBody?.sampleRows || datasetCtx?.allData || [];
  return {
    ...reqBody,
    action,
    allData: Array.isArray(rows) ? rows : [],
    filename: reqBody?.filename || datasetCtx?.filename || 'Veri Seti',
    contextMarkdown: reqBody?.dataContext || datasetCtx?.contextMarkdown || '',
  };
}

function handleApiError(err: any, res: express.Response) {
  const message = err?.message || 'Bir sunucu hatası oluştu.';
  console.error('API Error:', message);
  const lower = message.toLowerCase();

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate_limit') ||
    lower.includes('rate limit')
  ) {
    return res.status(429).json({
      error: 'AI API kota sınırı (429 Rate Limit) aşıldı. Lütfen birkaç saniye bekleyin veya başka bir motora geçin.',
      isQuotaExceeded: true,
    });
  }

  if (
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('api_key') ||
    lower.includes('authentication') ||
    lower.includes('unauthenticated') ||
    lower.includes('tanımlı değil')
  ) {
    return res.status(401).json({
      error: 'API anahtarı bulunamadı veya geçersiz. Ayarlar (API & Model) penceresinden Gemini 4 veya Claude 5 anahtarınızı girebilirsiniz.',
      isInvalidKey: true,
    });
  }

  return res.status(500).json({ error: message });
}

// Helper for cloud AI call with automatic Python fallback
async function runWithFallback<T>(
  req: express.Request,
  res: express.Response,
  action: string,
  cloudTask: (ctx: RequestAiContext) => Promise<T>
) {
  const ctx = getRequestAiContext(req);

  if (ctx.engineMode === 'python') {
    try {
      const pyResult = await runPythonOfflineAnalysis(buildPythonPayload(req.body, action));
      return res.json(pyResult);
    } catch (pyErr: any) {
      return res.status(500).json({ error: `Python analiz hatası: ${pyErr.message}` });
    }
  }

  try {
    const result = await cloudTask(ctx);
    return res.json(result);
  } catch (err: any) {
    if (ctx.allowFallback) {
      console.warn(`[${action}] Cloud AI failed, falling back to Python ML engine:`, err?.message || err);
      try {
        const pyResult = await runPythonOfflineAnalysis(buildPythonPayload(req.body, action));
        return res.json(pyResult);
      } catch (pyErr: any) {
        console.error(`[${action}] Python fallback failed:`, pyErr?.message || pyErr);
      }
    }
    return handleApiError(err, res);
  }
}

// ============================================================
// System & Model Discovery Endpoints
// ============================================================

app.get('/api/health', async (_req, res) => {
  const pythonAvailable = await checkPythonAvailable();
  res.json({
    status: 'ok',
    version: '3.0.0',
    pythonAvailable,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/models', async (req, res) => {
  const geminiKeys = getGeminiKeys(getHeaderString(req, 'x-gemini-api-key'));
  const claudeKeys = getAnthropicKeys(getHeaderString(req, 'x-anthropic-api-key'));
  const pythonAvailable = await checkPythonAvailable();

  const envDefaultEngine = String(process.env.DEFAULT_ENGINE || 'gemini').toLowerCase();
  const defaultEngine: EngineMode =
    envDefaultEngine === 'claude' ? 'claude' : envDefaultEngine === 'python' ? 'python' : 'gemini';

  res.json({
    geminiModels: GEMINI_MODELS,
    claudeModels: CLAUDE_MODELS,
    defaults: {
      engine: defaultEngine,
      geminiModel: DEFAULT_GEMINI_MODEL,
      claudeModel: DEFAULT_CLAUDE_MODEL,
    },
    status: {
      geminiConfigured: geminiKeys.length > 0,
      geminiKeyCount: geminiKeys.length,
      claudeConfigured: claudeKeys.length > 0,
      claudeKeyCount: claudeKeys.length,
      pythonAvailable,
    },
  });
});

app.get('/api/check-key', async (req, res) => {
  try {
    const geminiKeys = getGeminiKeys(getHeaderString(req, 'x-gemini-api-key'));
    const claudeKeys = getAnthropicKeys(getHeaderString(req, 'x-anthropic-api-key'));
    const pythonAvailable = await checkPythonAvailable();

    const hasGeminiKey = geminiKeys.length > 0;
    const hasClaudeKey = claudeKeys.length > 0;
    const hasKey = hasGeminiKey || hasClaudeKey;

    res.json({
      hasKey,
      hasGeminiKey,
      hasClaudeKey,
      pythonAvailable,
      activeGeminiModel: DEFAULT_GEMINI_MODEL,
      activeClaudeModel: DEFAULT_CLAUDE_MODEL,
      message: hasKey
        ? `Aktif sağlayıcılar: ${[hasGeminiKey ? 'Gemini 4' : null, hasClaudeKey ? 'Claude 5' : null].filter(Boolean).join(' + ')}`
        : 'Bulut AI API anahtarı bulunamadı. Python ML motoru aktif veya Ayarlar bölümünden anahtar girebilirsiniz.',
    });
  } catch (err: any) {
    res.status(500).json({ hasKey: false, hasGeminiKey: false, hasClaudeKey: false, message: err.message });
  }
});

// ============================================================
// Dual-AI Model Comparison Arena
// ============================================================

app.post('/api/compare-models', async (req, res) => {
  const {
    dataContext,
    allData,
    filename,
    focusArea,
    leftEngine = 'gemini',
    leftModel,
    rightEngine = 'claude',
    rightModel,
  } = req.body;

  if (!dataContext && (!Array.isArray(allData) || allData.length === 0)) {
    return res.status(400).json({ error: 'Karşılaştırma için veri bağlamı veya veri satırları gereklidir.' });
  }

  const geminiApiKey = getHeaderString(req, 'x-gemini-api-key');
  const anthropicApiKey = getHeaderString(req, 'x-anthropic-api-key');

  const systemInstruction = `
Sen kıdemli bir Baş Veri Bilimcisi ve Kurumsal Stratejistsin.
Verilen veri seti için kısa, yoğun, yüksek sinyalli bir Türkçe Yönetici Analizi üret.
Yanıtını Markdown formatında şu 3 başlık altında sun (toplam 220-320 kelime):
1. **Temel Bulgular & Kalite** (somut rakamlar ve dağılım gözlemleri)
2. **Kritik Risk / Anomali** (en dikkat çekici sapma veya eksiklik)
3. **Öncelikli 3 Aksiyon** (ölçülebilir iş önerileri)
`.trim();

  const prompt = `Veri Seti: ${filename || 'Veri Seti'}
${focusArea ? `Odak Alanı: ${focusArea}\n` : ''}
${dataContext || ''}

Lütfen yukarıdaki verilere göre karşılaştırmalı yönetici özetini üret.`;

  const runSide = async (engine: EngineMode, model?: string) => {
    const startedAt = Date.now();
    if (engine === 'python') {
      try {
        const pyRes = await runPythonOfflineAnalysis(
          buildPythonPayload({ dataContext, allData, filename, focusArea }, 'analyze')
        );
        return {
          engine: 'python' as EngineMode,
          model: 'Python Data Science ML',
          report: pyRes.report || 'Rapor üretilemedi.',
          latencyMs: Date.now() - startedAt,
          isOffline: true,
        };
      } catch (err: any) {
        return {
          engine: 'python' as EngineMode,
          model: 'Python Data Science ML',
          report: '',
          latencyMs: Date.now() - startedAt,
          error: err.message,
        };
      }
    }

    try {
      const result = await generateTextWithAI({
        engineMode: engine,
        model,
        prompt,
        systemInstruction,
        maxTokens: 2048,
        geminiApiKey,
        anthropicApiKey,
        allowCrossProviderFallback: false,
      });
      return {
        engine: result.usedEngine,
        model: result.usedModel,
        report: result.text,
        latencyMs: result.latencyMs,
      };
    } catch (err: any) {
      return {
        engine,
        model: model || (engine === 'claude' ? DEFAULT_CLAUDE_MODEL : DEFAULT_GEMINI_MODEL),
        report: '',
        latencyMs: Date.now() - startedAt,
        error: err?.message || 'Model yanıt vermedi.',
      };
    }
  };

  const [left, right] = await Promise.all([
    runSide(leftEngine as EngineMode, leftModel),
    runSide(rightEngine as EngineMode, rightModel),
  ]);

  let consensusSummary = '';
  if (!left.error && !right.error) {
    const faster = left.latencyMs <= right.latencyMs ? left.model : right.model;
    consensusSummary = `Her iki motor (${left.model} ve ${right.model}) analizi tamamladı. En hızlı yanıt: ${faster} (${Math.min(left.latencyMs, right.latencyMs)} ms).`;
  } else if (!left.error || !right.error) {
    const okSide = !left.error ? left : right;
    const errSide = left.error ? left : right;
    consensusSummary = `${okSide.model} analizi başarıyla tamamladı. ${errSide.model} yanıt veremedi (API anahtarınızı kontrol edebilirsiniz).`;
  } else {
    consensusSummary = 'Her iki bulut model de yanıt veremedi. API anahtarlarınızı Ayarlar bölümünden yapılandırın veya bir tarafı Python ML seçin.';
  }

  res.json({ left, right, consensusSummary });
});

// ============================================================
// Core AI & Python Analysis Endpoints (15 Modules)
// ============================================================

// 1. Executive Summary Report & 45-Sec Podcast Audio Script
app.post('/api/analyze', async (req, res) => {
  const { dataContext, focusArea } = req.body;
  if (!dataContext && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri bağlamı (dataContext) gereklidir.' });
  }

  return runWithFallback(req, res, 'analyze', async (ctx) => {
    const systemInstruction = `
Sen kıdemli bir Veri Bilimci, İş Analisti ve Medya Sunucususun.
Sana verilen veri seti özet bilgilerini inceleyerek hem detaylı bir teknik analiz raporu hem de yönetici için radyo/podcast tarzında akıcı, dinlenebilir 45 saniyelik bir Türkçe sesli özet metni hazırlamalısın.

Yalnızca SADECE geçerli bir JSON objesi döndür. Ekstra açıklama metni veya markdown kod bloğu EKLEME.

JSON Formatı:
{
  "report": "... (Detaylı Markdown formatında rapor metni) ...",
  "audioScript": "Merhaba! Veri setinizden elde ettiğimiz en kritik yönetici özetini sunuyorum..."
}

ÖNEMLİ KURALLAR:
1. 'report' alanına 4 ana başlık içeren (1. Genel Veri Özeti, 2. Kritik Bulgular ve Eğilimler, 3. Stratejik İş Önerileri, 4. Önerilen ML Modelleri) kapsamlı Türkçe Markdown metnini koy.
2. 'audioScript' alanına 45 saniyelik (yaklaşık 100-140 kelime) doğrudan sesli okunabilecek, akıcı ve doğal Türkçe konuşma metnini yaz.
`.trim();

    const prompt = `Aşağıda analizi yapılacak veri setinin teknik özeti yer almaktadır:

${dataContext}
${focusArea ? `\nLütfen analizinde özellikle **${focusArea}** konusuna öncelik ver ve derinleştir.` : ''}

Yukarıdaki verilere göre hem raporu hem de 45 saniyelik podcast sesli özet metnini içeren JSON objesini üret:`;

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt,
      systemInstruction,
      maxTokens: 6144,
    });

    try {
      const data = extractJsonFromText<{ report?: string; audioScript?: string }>(aiRes.text);
      return {
        report: data.report || aiRes.text,
        audioScript: data.audioScript || 'Veri setiniz analiz edildi. Detaylı bulgular raporda yer almaktadır.',
        usedEngine: aiRes.usedEngine,
        usedModel: aiRes.usedModel,
        latencyMs: aiRes.latencyMs,
        isOffline: false,
      };
    } catch {
      return {
        report: aiRes.text || 'Analiz raporu oluşturulamadı.',
        audioScript: null,
        usedEngine: aiRes.usedEngine,
        usedModel: aiRes.usedModel,
        latencyMs: aiRes.latencyMs,
        isOffline: false,
      };
    }
  });
});

// Direct Offline Python Analysis
app.post('/api/offline-analyze', async (req, res) => {
  try {
    const result = await runPythonOfflineAnalysis(buildPythonPayload(req.body, 'analyze'));
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: `Python çevrimdışı analiz hatası: ${err.message}` });
  }
});

// 2. AI Chart Recommendation Assistant
app.post('/api/recommend-charts', async (req, res) => {
  const { dataContext } = req.body;
  if (!dataContext && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri bağlamı (dataContext) gereklidir.' });
  }

  return runWithFallback(req, res, 'recommend_charts', async (ctx) => {
    const systemInstruction = `
Sen Recharts kütüphanesiyle çalışan uzman bir Veri Görselleştirme Asistanısın.
Verilen veri seti bağlamını inceleyerek en açıklayıcı 4 grafik önerisini JSON dizisi (JSON Array) olarak döndür.
Grafik türleri kesinlikle şunlardan biri olmalıdır: 'bar', 'line', 'pie', 'area'.
Yalnızca geçerli JSON dizisi döndür:
[
  {
    "id": "chart_1",
    "type": "bar",
    "title": "Grafik Başlığı (Türkçe)",
    "description": "Kısa açıklama",
    "reasoning": "Neden bu grafik seçildi?",
    "xAxisKey": "name",
    "yAxisKey": "value",
    "color": "#0ea5e9",
    "data": [{ "name": "Kategori 1", "value": 1500 }]
  }
]
KURALLAR:
1. "data" dizisinde 4 ila 8 veri noktası olsun.
2. Her veri noktasında "name" (string) ve "value" (number) bulunsun.
3. En az 1 bar, 1 line/area, 1 pie öner. Renkler modern olsun (#0ea5e9, #10b981, #f59e0b, #38bdf8, #f43f5e).
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Aşağıdaki veri seti bağlamına göre Recharts ile çizilecek 4 grafik önerisi üret:\n\n${dataContext}`,
      systemInstruction,
      maxTokens: 4096,
    });

    const recommendations = extractJsonFromText<any[]>(aiRes.text);
    return {
      recommendations: Array.isArray(recommendations) ? recommendations : [],
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 3. Python Code Generator
app.post('/api/generate-python', async (req, res) => {
  const { dataContext, taskDescription } = req.body;
  if (!dataContext && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri bağlamı (dataContext) gereklidir.' });
  }

  return runWithFallback(req, res, 'generate_python', async (ctx) => {
    const systemInstruction = `
Sen kıdemli bir Python Data Scientist ve ML Mühendisisin.
Verilen veri seti şemasına uygun, Pandas/Seaborn/Scikit-Learn kullanan çalıştırılabilir Python kodu üret.
Kodları mutlaka \`\`\`python ... \`\`\` bloğu içinde ver ve öncesinde/sonrasında kısa Türkçe açıklama ve kurulum adımı ekle.
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Veri Seti Bağlamı:\n${dataContext}\n${taskDescription ? `Özel Görev: ${taskDescription}` : ''}`,
      systemInstruction,
      maxTokens: 4096,
    });

    return {
      code: aiRes.text,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 4. Natural Language SQL Generator
app.post('/api/generate-sql', async (req, res) => {
  const { dataContext, query } = req.body;
  if (!dataContext && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri bağlamı (dataContext) gereklidir.' });
  }
  if (!query) {
    return res.status(400).json({ error: 'Doğal dil sorgusu (query) gereklidir.' });
  }

  return runWithFallback(req, res, 'generate_sql', async (ctx) => {
    const systemInstruction = `
Sen kıdemli bir Veritabanı Mimarı ve SQL Uzmanısın.
Kullanıcının Türkçe isteğini sütun isimlerine tam sadık kalarak PostgreSQL/MySQL uyumlu ANSI SQL sorgusuna dönüştür.
SQL sorgusunu mutlaka \`\`\`sql ... \`\`\` bloğunda ver ve altında kısa Türkçe açıklama yaz.
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Veri Seti Bağlamı:\n${dataContext}\n\nİstek: "${query}"`,
      systemInstruction,
      maxTokens: 2048,
    });

    return {
      sql: aiRes.text,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 5. What-If Scenario Simulator
app.post('/api/simulate', async (req, res) => {
  const { dataContext, numericStats } = req.body;
  if (!dataContext && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri bağlamı (dataContext) gereklidir.' });
  }

  return runWithFallback(req, res, 'simulate', async (ctx) => {
    const systemInstruction = `
Sen Ekonometri ve What-If Senaryo Simülasyonu uzmanısın.
Verilen sayısal sütunlar arasındaki duyarlılık / esneklik katsayılarını çıkar.
Yalnızca geçerli JSON döndür:
{
  "baselineStats": { "Sütun1": 100 },
  "coefficients": [
    { "driver": "Sütun1", "target": "Sütun2", "elasticity": -0.8, "description": "Türkçe açıklama" }
  ],
  "insightSummary": "2-3 cümlelik Türkçe özet."
}
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `${dataContext}\n${numericStats ? `\nSayısal İstatistikler:\n${JSON.stringify(numericStats)}` : ''}`,
      systemInstruction,
      maxTokens: 3072,
    });

    const simulationData = extractJsonFromText(aiRes.text);
    return {
      ...simulationData,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 6. Natural Language Data Transformer
app.post('/api/transform-data', async (req, res) => {
  const { command, dataContext, sampleRows, columns } = req.body;
  if (!command) {
    return res.status(400).json({ error: 'Komut metni (command) gereklidir.' });
  }

  return runWithFallback(req, res, 'transform_data', async (ctx) => {
    const systemInstruction = `
Sen JavaScript veri dönüştürme uzmanısın.
Kullanıcının Türkçe komutunu 'rows' (Record<string, any>[]) üzerinde çalışan güvenli ve saf bir JavaScript fonksiyon gövdesine dönüştür.
Yalnızca geçerli JSON döndür:
{
  "jsFunctionCode": "return rows.filter(r => Number(r['Fiyat']) >= 500);",
  "explanation": "Türkçe kısa açıklama"
}
KURALLAR:
1. 'window', 'document', 'fetch', 'eval', 'Function', 'localStorage', 'process' KULLANMA.
2. Orijinal nesneleri mutate etme; map içinde { ...r } kullan.
3. Sütun isimlerine büyük/küçük harf ve Türkçe karakter olarak tam sadık kal.
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Sütunlar:\n${dataContext || JSON.stringify(columns)}\nÖrnek Satırlar:\n${JSON.stringify(
        (sampleRows || []).slice(0, 3)
      )}\nKomut: "${command}"`,
      systemInstruction,
      maxTokens: 1536,
    });

    const result = extractJsonFromText(aiRes.text);
    return {
      ...result,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 7. Multi-Agent AI Council (Supports Cross-Provider Gemini 4 + Claude 5 Council!)
app.post('/api/multi-agent-analysis', async (req, res) => {
  const { dataContext, crossProvider = true } = req.body;
  if (!dataContext && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri bağlamı (dataContext) gereklidir.' });
  }

  return runWithFallback(req, res, 'council', async (ctx) => {
    const geminiKeys = getGeminiKeys(ctx.geminiApiKey);
    const claudeKeys = getAnthropicKeys(ctx.anthropicApiKey);
    const bothAvailable = crossProvider && geminiKeys.length > 0 && claudeKeys.length > 0;

    const dsConfig = bothAvailable
      ? { ...ctx, engineMode: 'gemini' as EngineMode, model: DEFAULT_GEMINI_MODEL }
      : ctx;
    const bsConfig = bothAvailable
      ? { ...ctx, engineMode: 'claude' as EngineMode, model: DEFAULT_CLAUDE_MODEL }
      : ctx;
    const daConfig = ctx;

    const dsInstruction = `Sen "Dr. Arda Yılmaz" adında kıdemli bir Veri Bilimci ve ML Mimarısın. İstatistiksel dağılımlar, korelasyonlar, önerilen ML algoritmaları ve feature engineering perspektifinden net Türkçe Markdown değerlendirme yaz.`;
    const bsInstruction = `Sen "Selin Kaya" adında kıdemli bir İş Stratejisti ve C-Level Yönetim Danışmanısın. Ticari potansiyel, kârlılık, 3 somut aksiyon kararı ve KPI hedefleri odağında net Türkçe Markdown değerlendirme yaz.`;
    const daInstruction = `Sen "Mert Demir" adında Veri Yönetişimi ve Kalite Denetçisisin. Eksik/bozuk değer riskleri, KVKK/GDPR uyumu ve 100 üzerinden **Veri Kalite Skoru (XX/100)** içeren net Türkçe Markdown değerlendirme yaz.`;

    const prompt = `Aşağıdaki veri setini kendi uzmanlık rolün açısından analiz et:\n\n${dataContext}`;

    // Run in parallel when cross-provider (different rate-limit pools), else sequentially
    let dsRes, bsRes, daRes;
    if (bothAvailable) {
      [dsRes, bsRes, daRes] = await Promise.all([
        generateTextWithAI({ ...dsConfig, prompt, systemInstruction: dsInstruction, maxTokens: 2048 }),
        generateTextWithAI({ ...bsConfig, prompt, systemInstruction: bsInstruction, maxTokens: 2048 }),
        generateTextWithAI({ ...daConfig, prompt, systemInstruction: daInstruction, maxTokens: 2048 }),
      ]);
    } else {
      dsRes = await generateTextWithAI({ ...dsConfig, prompt, systemInstruction: dsInstruction, maxTokens: 2048 });
      bsRes = await generateTextWithAI({ ...bsConfig, prompt, systemInstruction: bsInstruction, maxTokens: 2048 });
      daRes = await generateTextWithAI({ ...daConfig, prompt, systemInstruction: daInstruction, maxTokens: 2048 });
    }

    const scoreMatch = daRes.text.match(/(\d{2,3})\s*\/\s*100/) || daRes.text.match(/Skor[^\d]*(\d{2,3})/i);
    let qualityScore = scoreMatch?.[1] ? parseInt(scoreMatch[1], 10) : 88;
    qualityScore = Math.max(0, Math.min(100, qualityScore));

    return {
      agents: [
        {
          id: 'data_scientist',
          name: 'Dr. Arda Yılmaz',
          role: 'Kıdemli Veri Bilimci & ML Mimarı',
          avatar: '🧪',
          color: '#0ea5e9',
          analysis: dsRes.text,
          keyFocus: 'İstatistik, Korelasyon & ML Modelleme',
          modelUsed: dsRes.usedModel,
        },
        {
          id: 'business_strategist',
          name: 'Selin Kaya',
          role: 'İş Stratejisti & C-Level Danışman',
          avatar: '📈',
          color: '#10b981',
          analysis: bsRes.text,
          keyFocus: 'Ticari Büyüme, ROI & Stratejik Aksiyonlar',
          modelUsed: bsRes.usedModel,
        },
        {
          id: 'data_auditor',
          name: 'Mert Demir',
          role: 'Veri Yönetişimi & Güvenlik Denetçisi',
          avatar: '🛡️',
          color: '#f59e0b',
          analysis: daRes.text,
          qualityScore,
          keyFocus: 'Veri Kalitesi, Risk & KVKK Denetimi',
          modelUsed: daRes.usedModel,
        },
      ],
      councilSummary: bothAvailable
        ? `Çapraz Sağlayıcı Konsey (${dsRes.usedModel} + ${bsRes.usedModel}) tamamlandı. Veri Kalite Skoru: %${qualityScore}.`
        : `Veri Konseyi (${dsRes.usedModel}) 3 uzman perspektiften tamamlandı. Veri Kalite Skoru: %${qualityScore}.`,
      crossProviderActive: bothAvailable,
      usedEngine: dsRes.usedEngine,
      usedModel: dsRes.usedModel,
      isOffline: false,
    };
  });
});

// 8. Root Cause & Anomaly Attribution
app.post('/api/root-cause', async (req, res) => {
  const { dataContext, numericStats } = req.body;
  if (!dataContext && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri bağlamı (dataContext) gereklidir.' });
  }

  return runWithFallback(req, res, 'root_cause', async (ctx) => {
    const systemInstruction = `
Sen kıdemli bir Anomali ve Kök Neden (Root Cause) Analistisin.
Verilen istatistiklere göre 2 ila 4 belirgin anomali/sapma tespit et ve her biri için toplamı 100 olan % etki faktörleri çıkar.
Yalnızca geçerli JSON döndür:
{
  "anomalies": [
    {
      "id": "anom_1",
      "title": "Türkçe Başlık",
      "severity": "high",
      "description": "Teknik açıklama",
      "causes": [
        { "factor": "Faktör 1", "impactPercentage": 60, "description": "Gerekçe" },
        { "factor": "Faktör 2", "impactPercentage": 40, "description": "Gerekçe" }
      ]
    }
  ],
  "overallRootCauseSummary": "2-3 cümlelik Türkçe özet."
}
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `${dataContext}\n${numericStats ? `\nSayısal İstatistikler:\n${JSON.stringify(numericStats)}` : ''}`,
      systemInstruction,
      maxTokens: 3072,
    });

    const result = extractJsonFromText(aiRes.text);
    return {
      ...result,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 9. Synthetic Data Generator
app.post('/api/generate-synthetic-data', async (req, res) => {
  const { dataContext, count = 100, sampleRows } = req.body;
  if (!dataContext && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri bağlamı (dataContext) gereklidir.' });
  }

  return runWithFallback(req, res, 'generate_synthetic_data', async (ctx) => {
    const targetCount = Math.max(10, Math.min(5000, Number(count) || 100));
    const systemInstruction = `
Sen kıdemli bir Sentetik Veri Mühendisisin.
Orijinal sütun isimlerini, aralıkları ve kategorik dağılımı birebir koruyan 15 ila 20 prototip sentetik satırı SADECE geçerli JSON dizisi (JSON Array) olarak döndür.
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Bağlam:\n${dataContext}\nÖrnekler:\n${JSON.stringify((sampleRows || []).slice(0, 3))}\nHedef Satır: ${targetCount}`,
      systemInstruction,
      maxTokens: 4096,
    });

    const prototypes = extractJsonFromText<Record<string, any>[]>(aiRes.text);
    if (!Array.isArray(prototypes) || prototypes.length === 0) {
      throw new Error('Geçerli sentetik satır dizisi alınamadı.');
    }

    const syntheticRows: Record<string, any>[] = [];
    for (let i = 0; i < targetCount; i++) {
      const baseRow = prototypes[i % prototypes.length];
      const newRow: Record<string, any> = {};
      Object.keys(baseRow).forEach((key) => {
        const val = baseRow[key];
        if (typeof val === 'number') {
          const noise = 1 + (Math.random() * 0.08 - 0.04);
          newRow[key] = Number((val * noise).toFixed(Number.isInteger(val) ? 0 : 2));
        } else {
          newRow[key] = val;
        }
      });
      syntheticRows.push(newRow);
    }

    return {
      syntheticRows,
      count: syntheticRows.length,
      samplePrototypesCount: prototypes.length,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 10. Autonomous Data Doctor
app.post('/api/data-doctor', async (req, res) => {
  const { dataContext, sampleRows } = req.body;
  if (!sampleRows && !req.body?.allData) {
    return res.status(400).json({ error: 'Veri satırları gereklidir.' });
  }

  return runWithFallback(req, res, 'data_doctor', async (ctx) => {
    const systemInstruction = `
Sen Otonom Veri Doktoru ve Veri Kalitesi Uzmanısın.
Verilen satırlardaki imla hatalarını, harf/format düzensizliklerini ve eksik değerleri düzelt.
Yalnızca geçerli JSON döndür:
{
  "healthScore": 85,
  "summary": "Türkçe teşhis özeti",
  "auditLogs": [
    {
      "id": 1,
      "type": "spelling_fix",
      "column": "Şehir",
      "originalValue": "İstnbul",
      "correctedValue": "İstanbul",
      "reason": "Yazım hatası düzeltildi."
    }
  ],
  "cleanedRows": []
}
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Bağlam:\n${dataContext || ''}\nDüzeltilecek Satırlar:\n${JSON.stringify((sampleRows || []).slice(0, 20))}`,
      systemInstruction,
      maxTokens: 4096,
    });

    const result = extractJsonFromText(aiRes.text);
    return {
      ...result,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 11. Live ML Model & REST API Deployer
app.post('/api/deploy-model', async (req, res) => {
  const { dataContext, targetVariable, sampleRows } = req.body;
  if (!targetVariable) {
    return res.status(400).json({ error: 'Hedef değişken (targetVariable) gereklidir.' });
  }

  return runWithFallback(req, res, 'deploy_model', async (ctx) => {
    const systemInstruction = `
Sen kıdemli bir MLOps Mühendisisin.
Verilen hedef değişken için uygun ML modeli mimarisi, tahmini metrikler, toplamı 100'e yakın öznitelik önemlilikleri ve http://localhost:3000/api/predict-model REST API kod örneklerini SADECE geçerli JSON olarak döndür:
{
  "modelName": "RandomForest / XGBoost",
  "targetVariable": "${targetVariable}",
  "modelMetrics": { "accuracy": "91.2%", "f1Score": "0.89", "rocAuc": "0.94" },
  "featureImportances": [{ "feature": "Öznitelik1", "importance": 45 }],
  "curlCode": "curl -X POST http://localhost:3000/api/predict-model -H 'Content-Type: application/json' -d '{...}'",
  "pythonCode": "import requests\\n...",
  "jsCode": "fetch('http://localhost:3000/api/predict-model', ...)..."
}
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Hedef Değişken: ${targetVariable}\nBağlam:\n${dataContext || ''}\nÖrnek Satırlar:\n${JSON.stringify(
        (sampleRows || []).slice(0, 3)
      )}`,
      systemInstruction,
      maxTokens: 3072,
    });

    const result = extractJsonFromText(aiRes.text);
    return {
      ...result,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 12. Live Inference Prediction API
app.post('/api/predict-model', async (req, res) => {
  const { targetVariable, inputData, dataContext } = req.body;
  if (!inputData) {
    return res.status(400).json({ error: 'Tahmin yapılacak girdi verisi (inputData) gereklidir.' });
  }

  return runWithFallback(req, res, 'predict_model', async (ctx) => {
    const systemInstruction = `
Sen canlı bir Makine Öğrenmesi Tahmin Motorusun.
Girdi değerlerine ve veri bağlamına göre anlık tahmin üret ve SADECE geçerli JSON döndür:
{
  "prediction": "Tahmin Sonucu",
  "confidenceScore": 86,
  "explanation": "Kısa teknik gerekçe",
  "recommendedAction": "Önerilen aksiyon"
}
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Hedef Değişken: ${targetVariable || 'Hedef'}\nBağlam: ${dataContext || ''}\nGirdiler: ${JSON.stringify(
        inputData
      )}`,
      systemInstruction,
      maxTokens: 1536,
    });

    const result = extractJsonFromText(aiRes.text);
    return {
      ...result,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 13. Action & Report Dispatcher (Slack Webhook & Email Template)
app.post('/api/dispatch-report', async (req, res) => {
  const { targetType = 'slack', targetUrl, reportText, filename } = req.body;
  if (!reportText) {
    return res.status(400).json({ error: 'Dağıtılacak rapor metni (reportText) gereklidir.' });
  }

  const sendWebhookIfLive = async (dispatchPayload: any) => {
    let webhookStatus = 'simulated';
    if (targetUrl && String(targetUrl).startsWith('http')) {
      try {
        const webhookRes = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: dispatchPayload.formattedMessage || reportText,
            blocks: [
              {
                type: 'section',
                text: {
                  type: 'mrkdwn',
                  text: `*${dispatchPayload.headline || 'Yönetici Raporu Özeti'}*\n\n${
                    dispatchPayload.formattedMessage || reportText
                  }`,
                },
              },
            ],
          }),
        });
        if (webhookRes.ok) webhookStatus = 'dispatched_live';
      } catch (webhookErr) {
        console.warn('Webhook send skipped:', webhookErr);
      }
    }
    return webhookStatus;
  };

  const ctx = getRequestAiContext(req);
  if (ctx.engineMode === 'python') {
    const pyPayload = await runPythonOfflineAnalysis(buildPythonPayload(req.body, 'dispatch_report'));
    const webhookStatus = await sendWebhookIfLive(pyPayload);
    return res.json({
      success: true,
      message:
        webhookStatus === 'dispatched_live'
          ? 'Rapor canlı webhook adresine başarıyla iletildi!'
          : 'Rapor dağıtım formatı Python motoruyla oluşturuldu (simülasyon).',
      webhookStatus,
      dispatchPayload: pyPayload,
      isOffline: true,
    });
  }

  try {
    const systemInstruction = `
Sen kurumsal iletişim ve rapor dağıtım uzmanısın.
TargetType '${targetType}' için şık bir ${
      targetType === 'slack' ? 'Slack Markdown' : 'E-posta özet'
    } mesajı hazırla. SADECE geçerli JSON döndür:
{
  "headline": "Yönetici Veri Raporu Özeti",
  "formattedMessage": "Biçimlendirilmiş mesaj",
  "criticalFindings": ["Bulgu 1", "Bulgu 2"],
  "strategicActions": ["Aksiyon 1", "Aksiyon 2"]
}
`.trim();

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Hedef: ${targetType}\nDosya: ${filename || 'Veri Seti'}\nRapor:\n${reportText}`,
      systemInstruction,
      maxTokens: 2048,
    });

    let dispatchPayload: any;
    try {
      dispatchPayload = extractJsonFromText(aiRes.text);
    } catch {
      dispatchPayload = { headline: 'Yönetici Veri Raporu', formattedMessage: aiRes.text };
    }

    const webhookStatus = await sendWebhookIfLive(dispatchPayload);
    return res.json({
      success: true,
      message:
        webhookStatus === 'dispatched_live'
          ? 'Rapor canlı Slack/Webhook adresine başarıyla iletildi!'
          : `Rapor dağıtım mesajı ${aiRes.usedModel} ile oluşturuldu (simülasyon).`,
      webhookStatus,
      dispatchPayload,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
    });
  } catch (err: any) {
    if (ctx.allowFallback) {
      const pyPayload = await runPythonOfflineAnalysis(buildPythonPayload(req.body, 'dispatch_report'));
      const webhookStatus = await sendWebhookIfLive(pyPayload);
      return res.json({
        success: true,
        message: 'Rapor dağıtım mesajı Python fallback motoruyla oluşturuldu (simülasyon).',
        webhookStatus,
        dispatchPayload: pyPayload,
        isOffline: true,
      });
    }
    return handleApiError(err, res);
  }
});

// 14. Interactive Data Q&A
app.post('/api/ask', async (req, res) => {
  const { dataContext, question, chatHistory } = req.body;
  if (!question) {
    return res.status(400).json({ error: 'Kullanıcı sorusu (question) gereklidir.' });
  }

  return runWithFallback(req, res, 'ask', async (ctx) => {
    const systemInstruction = `
Sen kullanıcıların verileriyle ilgili sorduğu soruları yanıtlayan yardımcı bir Veri Danışmanısın.
Sadece sağlanan veri seti bağlamına dayanarak doğru, net ve rakamsal Türkçe yanıtlar ver. Markdown kullan.
`.trim();

    let historyText = '';
    if (Array.isArray(chatHistory) && chatHistory.length > 0) {
      historyText =
        '\nÖnceki Konuşma Geçmişi:\n' +
        chatHistory
          .slice(-8)
          .map((m: any) => `${m.role === 'user' ? 'Kullanıcı' : 'Danışman'}: ${m.content}`)
          .join('\n') +
        '\n';
    }

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Veri Bağlamı:\n${dataContext || ''}\n${historyText}\nSoru: ${question}`,
      systemInstruction,
      maxTokens: 2048,
    });

    return {
      answer: aiRes.text || 'Sorunuza yanıt alınamadı.',
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// 15. Multi-Dataset Semantic Knowledge Graph Linker
app.post('/api/link-datasets', async (req, res) => {
  const { datasets } = req.body;
  if (!Array.isArray(datasets) || datasets.length === 0) {
    return res.status(400).json({ error: 'Yüklü veri seti bulunamadı.' });
  }

  return runWithFallback(req, res, 'link_datasets', async (ctx) => {
    const summary = datasets
      .map(
        (d: any, idx: number) =>
          `Tablo ${idx + 1} (${d.filename}): Sütunlar [${(d.columns || []).join(', ')}]. Örnek: ${JSON.stringify(
            (d.sampleRows || []).slice(0, 2)
          )}`
      )
      .join('\n\n');

    const aiRes = await generateTextWithAI({
      ...ctx,
      prompt: `Tablolar arasındaki Primary/Foreign Key ve semantik bağlantıları SADECE JSON olarak çıkar:\n\n${summary}\n\nFormat:\n{"nodes":[{"id":"t1","label":"dosya.csv","type":"dataset","columns":["col1"]}],"edges":[{"source":"t1","target":"t2","relation":"id","description":"Açıklama"}],"summary":"Özet"}`,
      systemInstruction: 'Sen Kıdemli Veri Mimarı ve Knowledge Graph uzmanısın. Sadece geçerli JSON döndür.',
      maxTokens: 2048,
    });

    const graphData = extractJsonFromText(aiRes.text);
    return {
      ...graphData,
      usedEngine: aiRes.usedEngine,
      usedModel: aiRes.usedModel,
      latencyMs: aiRes.latencyMs,
      isOffline: false,
    };
  });
});

// ============================================================
// Authentication & History Endpoints (Single JSON Store)
// ============================================================

function authenticateToken(req: any, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Oturum açılması gerekiyor.' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Geçersiz veya süresi dolmuş token.' });
    req.user = user;
    next();
  });
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ success: false, error: 'Lütfen tüm alanları doldurun.' });
    }

    const db = readDb();
    const normEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normEmail)) {
      return res.status(400).json({ success: false, error: 'Bu e-posta adresi zaten kayıtlı.' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const newUser: DbUser = {
      id: `usr_${Date.now()}`,
      name: String(name).trim(),
      email: normEmail,
      password: hashedPassword,
      plan: 'free',
    };

    db.users.push(newUser);
    writeDb(db);

    const token = jwt.sign({ userId: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({
      success: true,
      token,
      user: { id: newUser.id, name: newUser.name, email: newUser.email, plan: newUser.plan },
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Sunucu hatası oluştu.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'E-posta ve şifre gereklidir.' });
    }

    const db = readDb();
    const normEmail = String(email).trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normEmail);
    if (!user) {
      return res.status(400).json({ success: false, error: 'E-posta veya şifre hatalı.' });
    }

    const valid = await bcrypt.compare(String(password), user.password).catch(() => user.password === password);
    if (!valid) {
      return res.status(400).json({ success: false, error: 'E-posta veya şifre hatalı.' });
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, email: user.email, plan: user.plan || 'free' },
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Sunucu hatası oluştu.' });
  }
});

app.get('/api/auth/me', authenticateToken, (req: any, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.userId);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  res.json({ user: { id: user.id, name: user.name, email: user.email, plan: user.plan || 'free' } });
});

app.post('/api/auth/upgrade-pro', authenticateToken, (req: any, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.userId);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  user.plan = 'pro';
  writeDb(db);
  res.json({ user: { id: user.id, name: user.name, email: user.email, plan: 'pro' } });
});

app.get('/api/history', authenticateToken, (req: any, res) => {
  const db = readDb();
  res.json({ history: db.history.filter((h: any) => h.userId === req.user.userId) });
});

app.post('/api/history', authenticateToken, (req: any, res) => {
  const { filename, rowCount, columnCount, report, usedModel } = req.body;
  const db = readDb();
  const newItem = {
    id: `hist_${Date.now()}`,
    userId: req.user.userId,
    filename,
    rowCount,
    columnCount,
    report,
    usedModel: usedModel || 'AI Engine',
    createdAt: new Date().toISOString(),
  };
  db.history.unshift(newItem);
  writeDb(db);
  res.json({ historyItem: newItem });
});

// ============================================================
// Vite Dev Middleware vs Static Production Build
// ============================================================

async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`DataGravity AI v3.0 server running on http://localhost:${PORT}`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      const altPort = PORT + 1;
      console.log(`Port ${PORT} meşgul, alternatif port ${altPort} kullanılıyor...`);
      app.listen(altPort, '0.0.0.0', () => {
        console.log(`DataGravity AI v3.0 server running on http://localhost:${altPort}`);
      });
    } else {
      console.error('Server error:', err);
    }
  });
}

setupServer().catch((err) => {
  console.error('Failed to start server:', err);
});
