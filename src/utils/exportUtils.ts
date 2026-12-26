/**
 * Client-side Report & Dataset Export Utilities
 */

export { downloadPPTXPresentation } from './pptxExport';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Download raw Markdown string as a .md file
 */
export function downloadMarkdownFile(content: string, filename = 'yonetici_raporu.md'): void {
  const safeFilename = filename.endsWith('.md') ? filename : `${filename}.md`;
  triggerDownload(new Blob([content], { type: 'text/markdown;charset=utf-8;' }), safeFilename);
}

/**
 * Download tabular rows as UTF-8 BOM CSV file (Excel Turkish friendly)
 */
export function downloadCSVFile(rows: Record<string, any>[], filename = 'veri_disa_aktarim.csv'): void {
  if (!rows || rows.length === 0) return;
  const cols = Object.keys(rows[0]);
  const lines = [cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')];
  rows.forEach((row) => {
    const vals = cols.map((col) => {
      const val = row[col] ?? '';
      return `"${String(val).replace(/"/g, '""')}"`;
    });
    lines.push(vals.join(','));
  });
  const safeFilename = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  triggerDownload(
    new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' }),
    safeFilename
  );
}

/**
 * Download tabular rows as formatted JSON file
 */
export function downloadJSONFile(rows: Record<string, any>[], filename = 'veri_disa_aktarim.json'): void {
  const safeFilename = filename.endsWith('.json') ? filename : `${filename}.json`;
  triggerDownload(
    new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json;charset=utf-8;' }),
    safeFilename
  );
}

/**
 * Convert Markdown report into a standalone, styled HTML document and download
 */
export function downloadHTMLFile(
  markdownText: string,
  filename = 'yonetici_raporu.html',
  title = 'DataGravity AI Yönetici Raporu',
  engineLabel = 'DataGravity AI v3.0 (Gemini 4 Carbon / Claude 5 / Python ML)'
): void {
  const bodyHtml = markdownText
    .replace(/^### (.*$)/gim, '<h3 style="color:#38bdf8; font-size: 1.15rem; margin-top: 1.5rem; margin-bottom: 0.5rem; font-weight:700;">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 style="color:#f8fafc; font-size: 1.4rem; margin-top: 1.75rem; margin-bottom: 0.75rem; font-weight:800; border-bottom: 1px solid #1e293b; padding-bottom: 0.5rem;">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 style="color:#ffffff; font-size: 1.75rem; margin-top: 0; margin-bottom: 1rem; font-weight:800;">$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#e2e8f0;">$1</strong>')
    .replace(/^\* (.*$)/gim, '<li style="margin-left: 1.25rem; margin-bottom: 0.25rem; color:#cbd5e1;">$1</li>')
    .replace(/^- (.*$)/gim, '<li style="margin-left: 1.25rem; margin-bottom: 0.25rem; color:#cbd5e1;">$1</li>')
    .replace(/`([^`]+)`/g, '<code style="background-color:#0f172a; color:#34d399; padding:2px 6px; border-radius:4px; font-family:monospace; font-size:0.9em;">$1</code>')
    .replace(/\n\n/g, '<br/><br/>');

  const fullHtml = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background-color: #090b10;
      color: #f1f5f9;
      margin: 0;
      padding: 40px 20px;
      line-height: 1.7;
    }
    .report-card {
      max-width: 900px;
      margin: 0 auto;
      background-color: #11151e;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 16px;
      padding: 40px;
    }
    .header {
      border-bottom: 2px solid #0ea5e9;
      padding-bottom: 20px;
      margin-bottom: 28px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .title { font-size: 22px; font-weight: 800; color: #f8fafc; margin: 0; }
    .subtitle { font-size: 13px; color: #94a3b8; margin: 4px 0 0 0; }
    .badge {
      background-color: rgba(14, 165, 233, 0.14);
      color: #38bdf8;
      border: 1px solid rgba(14, 165, 233, 0.3);
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
    }
    .content { font-size: 14px; color: #cbd5e1; }
    .footer {
      margin-top: 44px;
      padding-top: 18px;
      border-top: 1px solid rgba(255,255,255,0.08);
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #64748b;
    }
    @media print {
      body { background-color: #ffffff; color: #0f172a; padding: 0; }
      .report-card { border: none; background: none; padding: 0; }
      h1, h2, h3, strong { color: #0f172a !important; }
      .content { color: #1e293b; }
      .badge { display: none; }
    }
  </style>
</head>
<body>
  <div class="report-card">
    <div class="header">
      <div>
        <h1 class="title">${title}</h1>
        <p class="subtitle">${engineLabel}</p>
      </div>
      <span class="badge">DataGravity AI v3.0</span>
    </div>
    <div class="content">${bodyHtml}</div>
    <div class="footer">
      <span>Tarih: ${new Date().toLocaleDateString('tr-TR')}</span>
      <span>DataGravity AI — Enterprise Veri Analizi</span>
    </div>
  </div>
</body>
</html>`;

  const safeFilename = filename.endsWith('.html') ? filename : `${filename}.html`;
  triggerDownload(new Blob([fullHtml], { type: 'text/html;charset=utf-8;' }), safeFilename);
}

export function triggerPrintOrPDF(): void {
  window.print();
}
