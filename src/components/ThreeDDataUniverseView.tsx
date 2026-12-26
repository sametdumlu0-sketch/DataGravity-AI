import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, AlertTriangle, Box, Move } from 'lucide-react';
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
    scene.background = new THREE.Color('#16171B');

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

    scene.add(new THREE.AmbientLight(0xfff9ec, 0.9));
    const ptLight = new THREE.PointLight(0xfdc70c, 1.8, 120);
    ptLight.position.set(20, 22, 18);
    scene.add(ptLight);

    const gridHelper = new THREE.GridHelper(36, 18, 0x34c38f, 0x2c2f38);
    gridHelper.position.y = -10;
    scene.add(gridHelper);

    const boxGeo = new THREE.BoxGeometry(20, 20, 20);
    const boxMat = new THREE.LineBasicMaterial({ color: 0x454954, transparent: true, opacity: 0.45 });
    scene.add(new THREE.LineSegments(new THREE.WireframeGeometry(boxGeo), boxMat));

    const nodesGroup = new THREE.Group();
    const raycastMeshes: THREE.Mesh[] = [];
    const norm = (val: number, s: { min: number; max: number }) =>
      s.max === s.min ? 0 : ((val - s.min) / (s.max - s.min)) * 20 - 10;

    const normalGeo = new THREE.SphereGeometry(0.28, 12, 12);
    const outlierGeo = new THREE.SphereGeometry(0.45, 14, 14);
    const normalMat = new THREE.MeshStandardMaterial({
      color: 0x34c38f,
      emissive: 0x146c43,
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.4,
    });
    const outlierMat = new THREE.MeshStandardMaterial({
      color: 0xf0651a,
      emissive: 0x9a3412,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.4,
    });

    sampledRows.forEach((row, idx) => {
      const vx = Number(String(row[xCol] ?? '').replace(',', '.')) || 0;
      const vy = Number(String(row[yCol] ?? '').replace(',', '.')) || 0;
      const vz = Number(String(row[zCol] ?? '').replace(',', '.')) || 0;

      const isOutlier =
        Math.abs(vx - stats.x.mean) > 2 * stats.x.std ||
        Math.abs(vy - stats.y.mean) > 2 * stats.y.std ||
        Math.abs(vz - stats.z.mean) > 2 * stats.z.std;

      const mesh = new THREE.Mesh(
        isOutlier ? outlierGeo : normalGeo,
        isOutlier ? outlierMat : normalMat
      );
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
      <div className="surface-card rounded-2xl p-6 text-center text-xs text-[#5F6570]">
        3D Veri Evreni için en az 1 sayısal sütun gereklidir.
      </div>
    );
  }

  return (
    <div className="surface-card rounded-2xl p-6 space-y-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D5E00] font-semibold block">
            3B UZAY · WEBGL
          </span>
          <h3 className="font-display text-xl font-bold text-[#16171B] mt-0.5">
            3D Veri Evreni
          </h3>
          <p className="text-xs text-[#5F6570]">
            {context.allData.length > 500
              ? 'Performans için örneklenmiş 500 nokta gösteriliyor. '
              : ''}
            Normal gözlemler yeşil, aykırı değerler (2σ dışı) turuncu kürelerle vurgulanır.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCE6D9] border border-[#F6C3A6] text-[#B84308] text-xs font-mono font-semibold tabular-nums">
            <AlertTriangle className="w-3.5 h-3.5" /> {outlierCount} aykırı
          </span>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold border transition ${
              autoRotate
                ? 'bg-[#16171B] border-[#16171B] text-[#FFF9EC]'
                : 'bg-[#FAF6EA] border-[#E6E2D8] text-[#5F6570]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{autoRotate ? 'Dönüş Açık' : 'Dönüş Kapalı'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FAF6EA] p-3.5 rounded-2xl border border-[#E6E2D8]">
        {[
          ['X Ekseni', xCol, setXCol, 'text-[#7D5E00]'],
          ['Y Ekseni', yCol, setYCol, 'text-[#146C43]'],
          ['Z Ekseni', zCol, setZCol, 'text-[#B84308]'],
        ].map(([label, val, setter, color]) => (
          <div key={label as string}>
            <label
              className={`text-[10px] font-mono uppercase font-semibold mb-1 flex items-center gap-1 ${color as string}`}
            >
              <Box className="w-3 h-3" /> {label as string}
            </label>
            <select
              value={val as string}
              onChange={(e) => (setter as (v: string) => void)(e.target.value)}
              className="w-full bg-white border border-[#E6E2D8] rounded-full px-3 py-1.5 text-xs text-[#16171B] focus:outline-none focus:border-[#146C43]"
            >
              {numericCols.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div className="relative w-full h-[420px] bg-[#16171B] rounded-2xl border border-[#262830] overflow-hidden">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        <div className="absolute top-3 left-3 pointer-events-none bg-[#202229]/90 border border-white/10 px-3 py-1 rounded-full text-[10px] font-mono text-[#D6D9E0] flex items-center gap-1.5">
          <Move className="w-3 h-3 text-[#FDC70C]" />
          <span>Sol Tık: Döndür · Sağ Tık: Kaydır · Scroll: Yakınlaş</span>
        </div>

        {hoveredPoint && (
          <div
            className="absolute z-20 pointer-events-none p-3 rounded-xl bg-[#202229]/95 border border-white/15 shadow-xl text-[11px] font-mono w-56 space-y-1.5"
            style={{
              left: Math.min(hoveredPoint.screenX + 14, (mountRef.current?.clientWidth || 700) - 235),
              top: Math.min(hoveredPoint.screenY + 14, (mountRef.current?.clientHeight || 420) - 130),
            }}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-1">
              <span className="font-bold text-[#FFF9EC]">Kayıt #{hoveredPoint.index + 1}</span>
              <span className={hoveredPoint.isOutlier ? 'text-[#F0651A]' : 'text-[#34C38F]'}>
                {hoveredPoint.isOutlier ? 'Aykırı' : 'Normal'}
              </span>
            </div>
            <div className="flex justify-between text-[#FDC70C]">
              <span>X:</span>
              <span>{hoveredPoint.xVal}</span>
            </div>
            <div className="flex justify-between text-[#34C38F]">
              <span>Y:</span>
              <span>{hoveredPoint.yVal}</span>
            </div>
            <div className="flex justify-between text-[#F79A63]">
              <span>Z:</span>
              <span>{hoveredPoint.zVal}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
