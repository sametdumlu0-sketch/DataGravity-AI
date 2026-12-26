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
    .replace(/^### (.*$)/gim, '<h3 style="color:#146C43; font-size: 1.1rem; margin-top: 1.5rem; margin-bottom: 0.5rem; font-weight:700;">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 style="color:#16171B; font-size: 1.35rem; margin-top: 1.75rem; margin-bottom: 0.75rem; font-weight:700; border-bottom: 1px solid #E6E2D8; padding-bottom: 0.45rem;">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 style="color:#16171B; font-size: 1.75rem; margin-top: 0; margin-bottom: 1rem; font-weight:700;">$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#16171B;">$1</strong>')
    .replace(/^\* (.*$)/gim, '<li style="margin-left: 1.25rem; margin-bottom: 0.25rem; color:#2C3038;">$1</li>')
    .replace(/^- (.*$)/gim, '<li style="margin-left: 1.25rem; margin-bottom: 0.25rem; color:#2C3038;">$1</li>')
    .replace(/`([^`]+)`/g, '<code style="background-color:#FAF6EA; border:1px solid #E6E2D8; color:#16171B; padding:2px 6px; border-radius:4px; font-family:monospace; font-size:0.9em;">$1</code>')
    .replace(/\n\n/g, '<br/><br/>');

  const fullHtml = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: 'IBM Plex Sans', system-ui, -apple-system, sans-serif;
      background-color: #FFF9EC;
      color: #16171B;
      margin: 0;
      padding: 40px 20px;
      line-height: 1.7;
    }
    .report-card {
      max-width: 900px;
      margin: 0 auto;
      background-color: #FFFFFF;
      border: 1px solid #E6E2D8;
      border-radius: 20px;
      padding: 44px;
    }
    .divider {
      height: 2px;
      background: linear-gradient(90deg, #FDC70C 0%, #F0651A 50%, #146C43 100%);
      margin: 20px 0 28px;
      border-radius: 999px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .title { font-size: 24px; font-weight: 700; color: #16171B; margin: 0; }
    .subtitle { font-size: 13px; color: #5F6570; margin: 4px 0 0 0; }
    .badge {
      background-color: #FDF3D2;
      color: #7D5E00;
      border: 1px solid #F3D878;
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
    }
    .content { font-size: 14px; color: #2C3038; }
    .footer {
      margin-top: 44px;
      padding-top: 18px;
      border-top: 1px solid #E6E2D8;
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #5F6570;
    }
    @media print {
      body { background-color: #FFFFFF; padding: 0; }
      .report-card { border: none; padding: 0; }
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
    <div class="divider"></div>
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
