import React, { useMemo, useState } from 'react';
import { Grid3X3, MessageSquare, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { DatasetAnalysisContext } from '../types/data';

interface CorrelationHeatmapProps {
  context: DatasetAnalysisContext;
  onAskAboutCorrelation?: (question: string) => void;
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 2) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return 0;
  return Math.max(-1, Math.min(1, num / denom));
}

function getCellStyle(r: number, isDiag: boolean): { backgroundColor: string; color: string } {
  if (isDiag) {
    return { backgroundColor: 'rgba(255,255,255,0.06)', color: '#94a3b8' };
  }
  const abs = Math.abs(r);
  if (r >= 0) {
    const alpha = Math.min(0.75, 0.08 + abs * 0.65);
    return {
      backgroundColor: `rgba(16, 185, 129, ${alpha.toFixed(2)})`,
      color: abs > 0.45 ? '#ecfdf5' : '#cbd5e1',
    };
  }
  const alpha = Math.min(0.75, 0.08 + abs * 0.65);
  return {
    backgroundColor: `rgba(244, 63, 94, ${alpha.toFixed(2)})`,
    color: abs > 0.45 ? '#fff1f2' : '#cbd5e1',
  };
}

function describeStrength(r: number): string {
  const abs = Math.abs(r);
  if (abs >= 0.8) return 'Çok Güçlü';
  if (abs >= 0.6) return 'Güçlü';
  if (abs >= 0.35) return 'Orta Düzey';
  if (abs >= 0.15) return 'Zayıf';
  return 'İhmal Edilebilir';
}

export const CorrelationHeatmap: React.FC<CorrelationHeatmapProps> = ({
  context,
  onAskAboutCorrelation,
}) => {
  const numericCols = useMemo(
    () => context.numericStats.map((s) => s.columnName).slice(0, 12),
    [context.numericStats]
  );

  const { matrix, topPairs } = useMemo(() => {
    const rows = context.allData;
    const mat: number[][] = [];
    const pairs: Array<{ a: string; b: string; r: number }> = [];

    for (let i = 0; i < numericCols.length; i++) {
      mat[i] = [];
      for (let j = 0; j < numericCols.length; j++) {
        if (i === j) {
          mat[i][j] = 1;
          continue;
        }
        const xs: number[] = [];
        const ys: number[] = [];
        for (let k = 0; k < rows.length; k++) {
          const vx = Number(String(rows[k][numericCols[i]] ?? '').replace(',', '.'));
          const vy = Number(String(rows[k][numericCols[j]] ?? '').replace(',', '.'));
          if (!isNaN(vx) && !isNaN(vy) && rows[k][numericCols[i]] !== '' && rows[k][numericCols[j]] !== '') {
            xs.push(vx);
            ys.push(vy);
          }
        }
        const r = xs.length >= 2 ? pearsonCorrelation(xs, ys) : 0;
        mat[i][j] = Number(r.toFixed(2));
        if (j > i) {
          pairs.push({ a: numericCols[i], b: numericCols[j], r: Number(r.toFixed(2)) });
        }
      }
    }

    pairs.sort((p1, p2) => Math.abs(p2.r) - Math.abs(p1.r));
    return { matrix: mat, topPairs: pairs.slice(0, 3) };
  }, [context.allData, numericCols]);

  const [selectedCell, setSelectedCell] = useState<{ i: number; j: number } | null>(null);

  if (numericCols.length < 2) {
    return null;
  }

  const activePair =
    selectedCell && selectedCell.i !== selectedCell.j
      ? {
          a: numericCols[selectedCell.i],
          b: numericCols[selectedCell.j],
          r: matrix[selectedCell.i][selectedCell.j],
        }
      : topPairs[0] || null;

  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400">
            <Grid3X3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Korelasyon Matrisi (Pearson)</h3>
            <p className="text-xs text-slate-400">
              İstemci tarafında anlık hesaplanır — hücreye tıklayarak detay inceleyin veya AI danışmana sorun.
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
          <span>-1.0</span>
          <div
            className="w-28 h-2.5 rounded-full border border-white/10"
            style={{
              background:
                'linear-gradient(90deg, rgba(244,63,94,0.8) 0%, rgba(17,21,30,1) 50%, rgba(16,185,129,0.8) 100%)',
            }}
          />
          <span>+1.0</span>
        </div>
      </div>

      {/* Top 3 Strongest Pairs */}
      {topPairs.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {topPairs.map((pair, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() =>
                setSelectedCell({
                  i: numericCols.indexOf(pair.a),
                  j: numericCols.indexOf(pair.b),
                })
              }
              className="p-3 rounded-xl bg-[#0B0E15] border border-white/[0.07] hover:border-white/20 text-left transition flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-200 block truncate">
                  {pair.a} ↔ {pair.b}
                </span>
                <span className="text-[11px] text-slate-400">
                  {describeStrength(pair.r)} {pair.r >= 0 ? 'pozitif' : 'negatif'}
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-lg font-mono text-xs font-bold tabular-nums flex-shrink-0 ${
                  pair.r >= 0
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-rose-500/15 text-rose-300'
                }`}
              >
                {pair.r >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {pair.r > 0 ? `+${pair.r.toFixed(2)}` : pair.r.toFixed(2)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Heatmap Matrix */}
      <div className="overflow-x-auto pb-1">
        <table className="w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th className="w-32 text-left text-[10px] font-mono text-slate-500 pr-2">Değişken</th>
              {numericCols.map((col) => (
                <th
                  key={col}
                  className="text-[10px] font-mono font-medium text-slate-400 pb-1.5 px-1 max-w-[90px] truncate"
                  title={col}
                >
                  {col.length > 10 ? `${col.slice(0, 9)}…` : col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {numericCols.map((rowCol, i) => (
              <tr key={rowCol}>
                <td
                  className="text-[11px] font-mono font-semibold text-slate-300 pr-2 whitespace-nowrap max-w-[140px] truncate"
                  title={rowCol}
                >
                  {rowCol}
                </td>
                {numericCols.map((colCol, j) => {
                  const r = matrix[i][j];
                  const isDiag = i === j;
                  const isSelected = selectedCell?.i === i && selectedCell?.j === j;
                  const style = getCellStyle(r, isDiag);
                  return (
                    <td key={colCol} className="p-0">
                      <button
                        type="button"
                        onClick={() => setSelectedCell({ i, j })}
                        style={style}
                        title={`${rowCol} ↔ ${colCol}: r = ${r.toFixed(2)}`}
                        className={`w-full h-10 rounded-lg font-mono text-[11px] font-semibold tabular-nums transition ${
                          isSelected ? 'ring-2 ring-sky-400' : 'hover:ring-1 hover:ring-white/30'
                        }`}
                      >
                        {isDiag ? '1.00' : r.toFixed(2)}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Selected Cell Inspector */}
      {activePair && (
        <div className="p-4 rounded-xl bg-[#0B0E15] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-1">
            <div className="flex items-center gap-2 font-semibold text-slate-100">
              <span>
                {activePair.a} ↔ {activePair.b}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[11px] tabular-nums ${
                  activePair.r >= 0
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-rose-500/15 text-rose-300'
                }`}
              >
                r = {activePair.r.toFixed(2)}
              </span>
            </div>
            <p className="text-slate-400">
              {describeStrength(activePair.r)} {activePair.r >= 0 ? 'pozitif (aynı yönlü)' : 'negatif (ters yönlü)'} doğrusal ilişki tespit edildi.
            </p>
          </div>

          {onAskAboutCorrelation && (
            <button
              type="button"
              onClick={() =>
                onAskAboutCorrelation(
                  `${activePair.a} ile ${activePair.b} arasındaki ${activePair.r.toFixed(2)} korelasyonun iş açısından anlamı nedir ve bu ilişkiden nasıl faydalanabiliriz?`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 transition whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Danışmana Bu İlişkiyi Sor →</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
