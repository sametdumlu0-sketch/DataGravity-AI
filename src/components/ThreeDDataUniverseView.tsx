import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Globe, RotateCcw, AlertTriangle, Box, Move } from 'lucide-react';
import { DatasetAnalysisContext } from '../types/data';

interface ThreeDDataUniverseViewProps {
  context: DatasetAnalysisContext;
}

interface HoveredPointInfo {
  index: number;
  xVal: number;
  yVal: number;
  zVal: number;
  isOutlier: boolean;
  screenX: number;
  screenY: number;
}

export const ThreeDDataUniverseView: React.FC<ThreeDDataUniverseViewProps> = ({ context }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const numericCols = useMemo(
    () => context.numericStats.map((s) => s.columnName),
    [context.numericStats]
  );

  const [xCol, setXCol] = useState('');
  const [yCol, setYCol] = useState('');
  const [zCol, setZCol] = useState('');
  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredPoint, setHoveredPoint] = useState<HoveredPointInfo | null>(null);

  useEffect(() => {
    if (numericCols.length >= 3) {
      setXCol(numericCols[0]);
      setYCol(numericCols[1]);
      setZCol(numericCols[2]);
    } else if (numericCols.length === 2) {
      setXCol(numericCols[0]);
      setYCol(numericCols[1]);
      setZCol(numericCols[0]);
    } else if (numericCols.length === 1) {
      setXCol(numericCols[0]);
      setYCol(numericCols[0]);
      setZCol(numericCols[0]);
    }
  }, [numericCols]);

  // Update autoRotate without tearing down WebGL scene
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Cap points at 500 for smooth WebGL performance
  const sampledRows = useMemo(() => {
    const rows = context.allData;
    if (rows.length <= 500) return rows;
    const step = Math.ceil(rows.length / 500);
    return rows.filter((_, i) => i % step === 0).slice(0, 500);
  }, [context.allData]);

  const stats = useMemo(() => {
    if (!xCol || !yCol || !zCol) return null;
    const calcCol = (colName: string) => {
      const vals = sampledRows
        .map((r) => Number(String(r[colName] ?? '').replace(',', '.')))
        .filter((v) => !isNaN(v));
      if (vals.length === 0) return { min: 0, max: 1, mean: 0, std: 1 };
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
      return { min, max, mean, std: Math.sqrt(variance) || 1 };
    };
    return { x: calcCol(xCol), y: calcCol(yCol), z: calcCol(zCol) };
  }, [sampledRows, xCol, yCol, zCol]);

  const outlierCount = useMemo(() => {
    if (!stats) return 0;
    return sampledRows.filter((r) => {
      const vx = Number(String(r[xCol] ?? '').replace(',', '.'));
      const vy = Number(String(r[yCol] ?? '').replace(',', '.'));
      const vz = Number(String(r[zCol] ?? '').replace(',', '.'));
      return (
        Math.abs(vx - stats.x.mean) > 2 * stats.x.std ||
        Math.abs(vy - stats.y.mean) > 2 * stats.y.std ||
        Math.abs(vz - stats.z.mean) > 2 * stats.z.std
      );
    }).length;
  }, [sampledRows, stats, xCol, yCol, zCol]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !stats || !xCol || !yCol || !zCol) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090B10');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(28, 22, 36);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.9;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const ptLight = new THREE.PointLight(0x0ea5e9, 2, 120);
    ptLight.position.set(20, 22, 18);
    scene.add(ptLight);

    const gridHelper = new THREE.GridHelper(36, 18, 0x0ea5e9, 0x1e293b);
    gridHelper.position.y = -10;
    scene.add(gridHelper);

    const boxGeo = new THREE.BoxGeometry(20, 20, 20);
    const boxMat = new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.45 });
    scene.add(new THREE.LineSegments(new THREE.WireframeGeometry(boxGeo), boxMat));

    const nodesGroup = new THREE.Group();
    const raycastMeshes: THREE.Mesh[] = [];
    const norm = (val: number, s: { min: number; max: number }) =>
      s.max === s.min ? 0 : ((val - s.min) / (s.max - s.min)) * 20 - 10;

    const normalGeo = new THREE.SphereGeometry(0.28, 12, 12);
    const outlierGeo = new THREE.SphereGeometry(0.45, 14, 14);
    const normalMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.7,
    });
    const outlierMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0x9f1239,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.6,
    });

    sampledRows.forEach((row, idx) => {
      const vx = Number(String(row[xCol] ?? '').replace(',', '.')) || 0;
      const vy = Number(String(row[yCol] ?? '').replace(',', '.')) || 0;
      const vz = Number(String(row[zCol] ?? '').replace(',', '.')) || 0;

      const isOutlier =
        Math.abs(vx - stats.x.mean) > 2 * stats.x.std ||
        Math.abs(vy - stats.y.mean) > 2 * stats.y.std ||
        Math.abs(vz - stats.z.mean) > 2 * stats.z.std;

      const mesh = new THREE.Mesh(isOutlier ? outlierGeo : normalGeo, isOutlier ? outlierMat : normalMat);
      mesh.position.set(norm(vx, stats.x), norm(vy, stats.y), norm(vz, stats.z));
      mesh.userData = { index: idx, vx, vy, vz, isOutlier };
      nodesGroup.add(mesh);
      raycastMeshes.push(mesh);
    });
    scene.add(nodesGroup);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const onMove = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(raycastMeshes);
      if (hits.length > 0) {
        const d = hits[0].object.userData;
        setHoveredPoint({
          index: d.index,
          xVal: d.vx,
          yVal: d.vy,
          zVal: d.vz,
          isOutlier: d.isOutlier,
          screenX: event.clientX - rect.left,
          screenY: event.clientY - rect.top,
        });
      } else {
        setHoveredPoint(null);
      }
    };
    renderer.domElement.addEventListener('mousemove', onMove);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(frameId);
      controls.dispose();
      controlsRef.current = null;
      normalGeo.dispose();
      outlierGeo.dispose();
      normalMat.dispose();
      outlierMat.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampledRows, stats, xCol, yCol, zCol]);

  if (numericCols.length === 0) {
    return (
      <div className="surface-card rounded-2xl p-6 text-center text-xs text-slate-400">
        3D Veri Evreni için en az 1 sayısal sütun gereklidir.
      </div>
    );
  }

  return (
    <div className="surface-card rounded-2xl p-6 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">3D Veri Evreni (WebGL)</h3>
            <p className="text-xs text-slate-400">
              {context.allData.length > 500
                ? 'Performans için örneklenmiş 500 nokta gösteriliyor. '
                : ''}
              Aykırı gözlemler (2σ dışı) kırmızı kürelerle vurgulanır.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/12 border border-rose-500/25 text-rose-300 text-xs font-mono font-semibold tabular-nums">
            <AlertTriangle className="w-3.5 h-3.5" /> {outlierCount} aykırı
          </span>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              autoRotate
                ? 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                : 'bg-[#0B0E15] border-white/[0.08] text-slate-400'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{autoRotate ? 'Dönüş Açık' : 'Dönüş Kapalı'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#0B0E15] p-3 rounded-xl border border-white/[0.07]">
        {[
          ['X Ekseni', xCol, setXCol, 'text-sky-400'],
          ['Y Ekseni', yCol, setYCol, 'text-emerald-400'],
          ['Z Ekseni', zCol, setZCol, 'text-amber-400'],
        ].map(([label, val, setter, color]) => (
          <div key={label as string}>
            <label className={`text-[10px] font-mono uppercase font-bold mb-1 flex items-center gap-1 ${color as string}`}>
              <Box className="w-3 h-3" /> {label as string}
            </label>
            <select
              value={val as string}
              onChange={(e) => (setter as (v: string) => void)(e.target.value)}
              className="w-full bg-[#11151E] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
            >
              {numericCols.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div className="relative w-full h-[420px] bg-[#090B10] rounded-xl border border-white/[0.08] overflow-hidden">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        <div className="absolute top-3 left-3 pointer-events-none bg-[#11151E]/90 border border-white/[0.08] px-2.5 py-1 rounded-lg text-[10px] text-slate-400 flex items-center gap-1.5">
          <Move className="w-3 h-3 text-sky-400" />
          <span>Sol Tık: Döndür · Sağ Tık: Kaydır · Scroll: Yakınlaş</span>
        </div>

        {hoveredPoint && (
          <div
            className="absolute z-20 pointer-events-none p-3 rounded-xl bg-[#11151E]/95 border border-white/15 shadow-xl text-[11px] font-mono w-56 space-y-1.5"
            style={{
              left: Math.min(hoveredPoint.screenX + 14, (mountRef.current?.clientWidth || 700) - 235),
              top: Math.min(hoveredPoint.screenY + 14, (mountRef.current?.clientHeight || 420) - 130),
            }}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-1">
              <span className="font-bold text-white">Kayıt #{hoveredPoint.index + 1}</span>
              <span className={hoveredPoint.isOutlier ? 'text-rose-400' : 'text-sky-400'}>
                {hoveredPoint.isOutlier ? 'Aykırı' : 'Normal'}
              </span>
            </div>
            <div className="flex justify-between text-sky-300"><span>X:</span><span>{hoveredPoint.xVal}</span></div>
            <div className="flex justify-between text-emerald-300"><span>Y:</span><span>{hoveredPoint.yVal}</span></div>
            <div className="flex justify-between text-amber-300"><span>Z:</span><span>{hoveredPoint.zVal}</span></div>
          </div>
        )}
      </div>
    </div>
  );
};
