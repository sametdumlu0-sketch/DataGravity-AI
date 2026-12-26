# DataGravity AI v3.0 — Enterprise Üç Motorlu Veri Analizi Platformu

<p align="center">
  <img src="https://img.shields.io/badge/Gemini%204-Carbon%20%7C%20Neon%20%7C%20Helium-0EA5E9?style=for-the-badge&logo=google&logoColor=white" alt="Gemini 4" />
  <img src="https://img.shields.io/badge/Claude%205-Fable%205.2%20%7C%20Opus%205.6-F59E0B?style=for-the-badge&logo=anthropic&logoColor=white" alt="Claude 5" />
  <img src="https://img.shields.io/badge/Python%20ML-Scikit--Learn%20%7C%20Pandas-10B981?style=for-the-badge&logo=python&logoColor=white" alt="Python ML" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/TailwindCSS-4.x-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
</p>

**DataGravity AI**, kurumsal düzeyde **üç motorlu (Tri-Engine)** mimariye sahip yapay zeka destekli bir veri analizi ve MLOps platformudur. CSV, Excel (çok sayfalı) veya JSON dosyalarınızı yükleyin; **Google Gemini 4 Carbon**, **Anthropic Claude 5 (Fable 5.2 / Opus 5.6)** veya kotasız **lokal Python (Pandas, SciPy, Scikit-Learn)** motoruyla anında yönetici raporları, korelasyon ısı haritaları, kök neden analizleri, çoklu ajan konseyi ve canlı ML tahmin modelleri üretin.

---

## Üç Motorlu Mimari (Tri-Engine Architecture)

```text
                      ┌───────────────────────────────────────┐
                      │   Veri Seti (CSV / Excel / JSON)      │
                      └──────────────────┬────────────────────┘
                                         │
          ┌──────────────────────────────┼──────────────────────────────┐
          ▼                              ▼                              ▼
   Google Gemini 4               Anthropic Claude 5              Python ML Motoru
 (gemini-4-carbon /             (claude-fable-5-2 /            (Pandas / SciPy /
  neon / helium)                 opus-5-6 / sonnet-5-6)         Scikit-Learn Lokal)
┌──────────────────────┐      ┌────────────────────────┐      ┌──────────────────────┐
│ • 1M bağlam penceresi│      │ • Adaptif düşünme      │      │ • Sıfır API kotası   │
│ • Derin muhakeme     │      │ • 1M bağlam penceresi  │      │ • IsolationForest    │
│ • Çoklu key rotation │      │ • Yüksek doğruluklu    │      │ • RandomForest ML    │
│ • Otomatik fallback  │      │   strateji ve raporlama│      │ • K-Means & OLS      │
└──────────────────────┘      └────────────────────────┘      └──────────────────────┘
```

Bulut sağlayıcılar arasında **otomatik yedekleme (cross-provider fallback)** ve kota aşımında anında **Python ML motoruna geçiş** desteklenir. Ayrıca tarayıcı içinden **API & Model Ayarları** penceresiyle kendi anahtarınızı (BYOK) güvenle tanımlayabilirsiniz.

---

## Modüller ve Özellikler

| # | Modül | Sekme | Destek |
|---|---|---|---|
| 1 | **Yönetici Raporu & 45s Podcast** | Yönetici Raporu | Gemini 4 · Claude 5 · Python ML |
| 2 | **Model Karşılaştırma Arenası** (yan yana gecikme & çıktı) | Yönetici Raporu | Gemini 4 vs Claude 5 vs Python ML |
| 3 | **Multi-Agent Veri Konseyi** (çapraz sağlayıcı destekli 3 uzman) | Yönetici Raporu | Gemini 4 + Claude 5 · Python ML |
| 4 | **Etkileşimli Veri Danışmanı (Chat)** | Veri Danışmanı | Gemini 4 · Claude 5 · Python ML |
| 5 | **AI Grafik Önerileri (Recharts)** | Görsel Keşif | Gemini 4 · Claude 5 · Python ML |
| 6 | **Korelasyon Matrisi Isı Haritası (Pearson)** | Görsel Keşif | İstemci tarafı anlık hesaplama |
| 7 | **3D Veri Evreni (Three.js WebGL)** | Görsel Keşif | İstemci tarafı WebGL |
| 8 | **Çoklu Veri Seti Bilgi Ağı (Knowledge Graph + SVG)** | Görsel Keşif | Gemini 4 · Claude 5 · Python ML |
| 9 | **What-If Senaryo Simülatörü (esneklik katsayıları)** | Simülasyon & Kök Neden | Gemini 4 · Claude 5 · Python ML |
| 10 | **Kök Neden & Anomali Analisti (etki ağacı)** | Simülasyon & Kök Neden | Gemini 4 · Claude 5 · Python ML |
| 11 | **Otonom Veri Doktoru (denetim kayıtlı temizlik)** | Veri Stüdyosu | Gemini 4 · Claude 5 · Python ML |
| 12 | **Doğal Dille Tablo Dönüştürücü & CSV/JSON Dışa Aktarım** | Veri Stüdyosu | Gemini 4 · Claude 5 · Python ML |
| 13 | **Sentetik Veri Çoğaltıcı (10–5000 satır)** | Veri Stüdyosu | Gemini 4 · Claude 5 · Python ML |
| 14 | **Python/SQL Üretici & Gerçek RandomForest ML Deployer** | Kod & ML MLOps | Gemini 4 · Claude 5 · Python ML |

### Ek Araçlar
- **API & Model Ayarları (BYOK):** Anahtarlar tarayıcı `localStorage` alanında tutulur, sunucu diskine kaydedilmez ve yalnızca istek başlığıyla (`x-gemini-api-key`, `x-anthropic-api-key`) iletilir.
- **Ctrl+K Komut Paleti:** Sekme geçişi, motor değişimi ve dışa aktarma kısayolları.
- **Dışa Aktarım:** PowerPoint (`.pptx`), Markdown (`.md`), HTML paneli (`.html`), PDF/Yazdır, tablo CSV/JSON, Slack/E-posta Dispatcher ve 9:16 Data Reel PNG çıktısı.
- **Jarvis Sesli Asistan:** Web Speech API ile Türkçe sesli komut ve sesli yanıt.

---

## Teknoloji Yığını

- **Frontend:** React 19, TypeScript 5.8, Tailwind CSS 4, Framer Motion, Recharts, Three.js, Lucide Icons, React Markdown
- **Backend:** Express.js 4, TypeScript (`tsx` / `esbuild`), `@google/genai` `^3.12.0`, `@anthropic-ai/sdk` `^1.25.0`, `jsonwebtoken`, `bcryptjs`
- **Python Motoru:** Python 3.10+, `pandas`, `numpy`, `scikit-learn`, `scipy`
- **Desteklenen Güncel Modeller (Aralık 2026):**
  - **Google Gemini:** `gemini-4-carbon` (varsayılan), `gemini-4-neon`, `gemini-helium`
  - **Anthropic Claude:** `claude-fable-5-2` (varsayılan), `claude-opus-5-6`, `claude-sonnet-5-6`, `claude-haiku-5-5`

---

## Hızlı Başlangıç

### 1. Depoyu Klonlayın
```bash
git clone https://github.com/sametdumlu0-sketch/DataGravity-AI.git
cd DataGravity-AI
```

### 2. Node.js Bağımlılıklarını Yükleyin
```bash
npm install
```

### 3. Python Sanal Ortamını Hazırlayın
```bash
# macOS / Linux
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# Windows
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
```

### 4. Ortam Değişkenlerini Yapılandırın (Opsiyonel)
API anahtarlarını ister `.env` dosyasına, isterseniz doğrudan arayüzdeki **Ayarlar** penceresine girebilirsiniz:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY=your_gemini_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key

GEMINI_MODEL=gemini-4-carbon
CLAUDE_MODEL=claude-fable-5-2
DEFAULT_ENGINE=gemini

JWT_SECRET=change_me_to_a_strong_secret_key
PORT=3000
```

> Hiçbir bulut API anahtarı olmadan da **Python ML** motoruyla tüm modüller kotasız ve yerel olarak çalışır.

### 5. Uygulamayı Başlatın
```bash
npm run dev
```

Tarayıcınızda `http://localhost:3000` adresini açın.

### Production Build
```bash
npm run lint     # TypeScript tip kontrolü
npm run build    # dist/ (frontend + dist/server.cjs)
npm start        # Production sunucu
```

---

## Proje Yapısı

```text
DataGravity-AI/
├── server.ts                         # Express backend & tüm REST API endpointleri
├── server/
│   ├── aiEngine.ts                   # Gemini 4 + Claude 5 birleşik AI istemcisi & key rotation
│   └── pythonRunner.ts               # Python .venv tespiti ve güvenli çalıştırıcı
├── python_engine/
│   └── analyzer.py                   # Pandas / SciPy / Scikit-Learn analiz ve ML motoru
├── src/
│   ├── App.tsx                       # Ana uygulama & 6 sekmeli çalışma alanı
│   ├── index.css                     # Obsidian tasarım sistemi & tipografi
│   ├── components/
│   │   ├── Navbar.tsx                # Üç motorlu üst çubuk & 6 sekmeli workspace bar
│   │   ├── FileUploadSection.tsx     # Tri-Engine seçim kartları & çoklu dosya yükleme
│   │   ├── ApiSettingsModal.tsx      # BYOK API anahtarı & model yapılandırma modalı
│   │   ├── ExecutiveReportView.tsx   # Yönetici raporu, podcast & konsey entegrasyonu
│   │   ├── ModelCompareView.tsx      # Dual-AI Model Karşılaştırma Arenası
│   │   ├── MultiAgentCouncilView.tsx # 3 uzman ajan (çapraz sağlayıcı destekli)
│   │   ├── CorrelationHeatmap.tsx    # İnteraktif Pearson korelasyon ısı haritası
│   │   ├── DataVisualizerView.tsx    # AI grafikleri, manuel keşif, 3D & Knowledge Graph
│   │   ├── KnowledgeGraphView.tsx    # SVG bağlantılı çoklu veri seti ilişki ağı
│   │   ├── ThreeDDataUniverseView.tsx# Three.js WebGL 3B aykırı değer görünümü
│   │   ├── WhatIfSimulator.tsx       # Esneklik bazlı senaryo simülatörü
│   │   ├── RootCauseAnalystView.tsx  # Kök neden & etki ağacı analizi
│   │   ├── DataTableStatsView.tsx    # Veri doktoru, tablo, describe & sentetik veri
│   │   ├── MlOpsStudioView.tsx       # Python/SQL kod üretici & MLOps çalışma alanı
│   │   └── MlModelApiDeployer.tsx    # Canlı RandomForest eğitici & tahmin istemcisi
│   ├── utils/
│   │   ├── apiClient.ts              # Merkezi AI config deposu & aiFetch
│   │   ├── dataAnalyzer.ts           # CSV/Excel/JSON ayrıştırma & Türkçe encoding
│   │   ├── errorMapper.ts            # Gemini/Claude/Python hata dönüştürücü
│   │   ├── exportUtils.ts            # MD, HTML, CSV, JSON dışa aktarım
│   │   └── pptxExport.ts             # 4 slaytlık PowerPoint (.pptx) üretici
│   ├── data/sampleDatasets.ts        # 4 hazır örnek iş veri seti
│   └── types/data.ts                 # TypeScript tip tanımları
├── requirements.txt                  # Python ML bağımlılıkları (UTF-8)
├── .env.example                      # Örnek ortam değişkenleri
└── package.json
```

---

## Temel API Endpointleri

| Method | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/api/health` | Sunucu ve Python ML durumu |
| `GET` | `/api/models` | Güncel Gemini 4 & Claude 5 model listesi ve anahtar durumları |
| `GET` | `/api/check-key` | Aktif bulut sağlayıcı ve Python durumu |
| `POST` | `/api/analyze` | Yönetici raporu + 45s podcast özeti |
| `POST` | `/api/compare-models` | İki modeli yan yana karşılaştırmalı çalıştır |
| `POST` | `/api/multi-agent-analysis` | 3 uzman ajanlı konsey (çapraz sağlayıcı destekli) |
| `POST` | `/api/ask` | Etkileşimli veri sorusu |
| `POST` | `/api/recommend-charts` | AI grafik önerileri |
| `POST` | `/api/simulate` | What-If esneklik matrisi |
| `POST` | `/api/root-cause` | Kök neden ve anomali ağacı |
| `POST` | `/api/data-doctor` | Otonom veri teşhisi ve temizliği |
| `POST` | `/api/transform-data` | Doğal dil veri dönüştürme |
| `POST` | `/api/generate-synthetic-data` | Sentetik satır üretimi |
| `POST` | `/api/generate-python` | Python/Scikit-Learn betiği üretimi |
| `POST` | `/api/generate-sql` | ANSI SQL sorgusu üretimi |
| `POST` | `/api/deploy-model` | Gerçek Scikit-Learn model eğitimi & API kodu |
| `POST` | `/api/predict-model` | Canlı ML tahmini |
| `POST` | `/api/dispatch-report` | Slack / E-posta özet dağıtımı |
| `POST` | `/api/link-datasets` | Çoklu veri seti Knowledge Graph analizi |

---

## Lisans

MIT License © 2026 DataGravity Team.
