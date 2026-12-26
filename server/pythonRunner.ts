import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

let cachedPythonExe: string | null = null;
let cachedPythonAvailable: boolean | null = null;

function getCandidatePythonExecutables(): string[] {
  const candidates: string[] = [];
  const cwd = process.cwd();
  const venvUnix = path.join(cwd, '.venv', 'bin', 'python');
  const venvWin = path.join(cwd, '.venv', 'Scripts', 'python.exe');

  if (fs.existsSync(venvUnix)) candidates.push(venvUnix);
  if (fs.existsSync(venvWin)) candidates.push(venvWin);
  candidates.push('python3', 'python');
  return candidates;
}

function testExecutable(exe: string): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn(exe, ['-c', 'import pandas, numpy, sklearn, scipy']);
    const timer = setTimeout(() => {
      proc.kill();
      resolve(false);
    }, 6000);

    proc.on('error', () => {
      clearTimeout(timer);
      resolve(false);
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      resolve(code === 0);
    });
  });
}

export async function resolvePythonExecutable(): Promise<string> {
  if (cachedPythonExe) return cachedPythonExe;
  const candidates = getCandidatePythonExecutables();
  for (const exe of candidates) {
    if (await testExecutable(exe)) {
      cachedPythonExe = exe;
      cachedPythonAvailable = true;
      return exe;
    }
  }
  cachedPythonAvailable = false;
  return candidates[0] || 'python3';
}

export async function checkPythonAvailable(forceRefresh = false): Promise<boolean> {
  if (cachedPythonAvailable !== null && !forceRefresh) {
    return cachedPythonAvailable;
  }
  const exe = await resolvePythonExecutable();
  if (cachedPythonAvailable !== null) {
    return cachedPythonAvailable;
  }
  cachedPythonAvailable = await testExecutable(exe);
  return cachedPythonAvailable;
}

export async function runPythonOfflineAnalysis<T = any>(payload: any, timeoutMs = 30000): Promise<T> {
  const pythonExe = await resolvePythonExecutable();
  const scriptPath = path.join(process.cwd(), 'python_engine', 'analyzer.py');

  return new Promise<T>((resolve, reject) => {
    const startedAt = Date.now();
    const pyProcess = spawn(pythonExe, [scriptPath], {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    });

    let output = '';
    let errorOutput = '';
    let finished = false;

    const timer = setTimeout(() => {
      if (!finished) {
        finished = true;
        pyProcess.kill('SIGTERM');
        reject(new Error(`Python analiz motoru zaman aşımına uğradı (${timeoutMs / 1000}s).`));
      }
    }, timeoutMs);

    pyProcess.on('error', (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      reject(new Error(`Python çalıştırıcısı başlatılamadı (${pythonExe}): ${err.message}`));
    });

    pyProcess.stdout.on('data', (chunk) => {
      output += chunk.toString('utf8');
    });
    pyProcess.stderr.on('data', (chunk) => {
      errorOutput += chunk.toString('utf8');
    });

    pyProcess.on('close', (code) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);

      if (code !== 0 && !output.trim()) {
        return reject(
          new Error(`Python betiği hata ile kapandı (kod ${code}): ${errorOutput.trim().slice(0, 400)}`)
        );
      }
      try {
        const parsed = JSON.parse(output);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          parsed.usedEngine = parsed.usedEngine || 'python';
          parsed.usedModel = parsed.usedModel || 'Python Data Science ML';
          parsed.latencyMs = Date.now() - startedAt;
          parsed.isOffline = true;
        }
        resolve(parsed as T);
      } catch {
        reject(
          new Error(
            `Python JSON çıktısı ayrıştırılamadı: ${output.substring(0, 300)} | stderr: ${errorOutput.substring(0, 200)}`
          )
        );
      }
    });

    try {
      pyProcess.stdin.write(JSON.stringify(payload));
      pyProcess.stdin.end();
    } catch (writeErr: any) {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        reject(new Error(`Python stdin yazılamadı: ${writeErr.message}`));
      }
    }
  });
}
