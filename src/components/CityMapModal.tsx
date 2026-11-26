import React, { useEffect, useRef, useState } from 'react';
import { GameEngineState } from '../game/threeEngine';
import { PizzaOrder } from '../types';
import { TactileButton } from './TactileButton';
import {
  X,
  Compass,
  ZoomIn,
  ZoomOut,
  Crosshair,
  MapPin,
  Store,
  Fuel,
  Trash2
} from 'lucide-react';

interface CityMapModalProps {
  engineState: GameEngineState | null;
  activeOrder: PizzaOrder | null;
  onSetWaypoint: (wp: { x: number; z: number; label: string } | null) => void;
  onClose: () => void;
}

const ROAD_COORDS = [-252, -168, -84, 0, 84, 168, 252];
const PARK_BLOCKS = [
  { x: 42, z: -42, label: 'Central Park' },
  { x: -126, z: 126, label: 'Hospital Plaza' },
  { x: 126, z: -126, label: 'Metro Precinct' },
  { x: 42, z: 126, label: 'Market Bazaar' }
];

export const CityMapModal: React.FC<CityMapModalProps> = ({
  engineState,
  activeOrder,
  onSetWaypoint,
  onClose
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState<number>(1.05);
  const [pan, setPan] = useState<{ x: number; z: number }>({
    x: engineState?.playerPosition.x ?? 0,
    z: engineState?.playerPosition.z ?? 0
  });

  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sizeTick, setSizeTick] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSizeTick((t) => t + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.round(rect.width * dpr));
    const h = Math.max(240, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = w / 2;
    const cy = h / 2;
    const scale = (Math.min(w, h) / 680) * zoom * 1.15;

    const toScreenX = (wx: number) => cx + (wx - pan.x) * scale;
    const toScreenY = (wz: number) => cy + (wz - pan.z) * scale;

    // 1. Background Grass / City Ground
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, w, h);

    // City blocks & parks across -336..+336
    for (let bx = -294; bx <= 294; bx += 84) {
      for (let bz = -294; bz <= 294; bz += 84) {
        const sx = toScreenX(bx - 33);
        const sy = toScreenY(bz - 33);
        const bw = 66 * scale;
        const isPark = PARK_BLOCKS.some((p) => Math.abs(p.x - bx) < 4 && Math.abs(p.z - bz) < 4);
        ctx.fillStyle = isPark ? '#bbf7d0' : '#f8fafc';
        ctx.fillRect(sx, sy, bw, bw);
        ctx.strokeStyle = isPark ? '#4ade80' : '#cbd5e1';
        ctx.lineWidth = Math.max(1, scale * 1.1);
        ctx.strokeRect(sx, sy, bw, bw);
      }
    }

    // 2. Boulevard Road Grid + Dashed Centerlines
    const roadW = Math.max(4, 18 * scale);
    ctx.fillStyle = '#334155';
    ROAD_COORDS.forEach((rc) => {
      const rx = toScreenX(rc);
      const ry = toScreenY(rc);
      ctx.fillRect(toScreenX(-340), ry - roadW / 2, 680 * scale, roadW);
      ctx.fillRect(rx - roadW / 2, toScreenY(-340), roadW, 680 * scale);
    });

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.setLineDash([6 * scale, 6 * scale]);
    ROAD_COORDS.forEach((rc) => {
      ctx.beginPath();
      ctx.moveTo(toScreenX(-340), toScreenY(rc));
      ctx.lineTo(toScreenX(340), toScreenY(rc));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(toScreenX(rc), toScreenY(-340));
      ctx.lineTo(toScreenX(rc), toScreenY(340));
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // 3. District Landmarks Labels
    ctx.font = `700 ${Math.max(9, Math.round(10 * Math.min(1.5, zoom)))}px sans-serif`;
    ctx.textAlign = 'center';
    PARK_BLOCKS.forEach((p) => {
      ctx.fillStyle = '#15803d';
      ctx.fillText(p.label, toScreenX(p.x), toScreenY(p.z));
    });

    if (!engineState) return;

    // 4. Sidewalk Population Dots (72+ walkers)
    ctx.fillStyle = '#64748b';
    engineState.pedestrianPositions.forEach((pp) => {
      ctx.beginPath();
      ctx.arc(toScreenX(pp.x), toScreenY(pp.z), Math.max(1.5, 2.2 * zoom), 0, Math.PI * 2);
      ctx.fill();
    });

    // 5. Traffic Vehicles (20 color-coded vehicle types)
    engineState.trafficPositions.forEach((tp) => {
      const tx = toScreenX(tp.x);
      const ty = toScreenY(tp.z);
      const isEmergency = tp.kind === 4 || tp.kind === 5 || tp.kind === 6;
      const isBus = tp.kind === 3 || tp.kind === 10;
      ctx.fillStyle = isEmergency ? '#ef4444' : isBus ? '#0284c7' : tp.kind === 0 ? '#facc15' : '#475569';
      const sz = isBus ? Math.max(4, 4.5 * zoom) : Math.max(2.6, 3.2 * zoom);
      ctx.fillRect(tx - sz / 2, ty - sz / 2, sz, sz);
    });

    // 6. Pizza Express Branches (4 Red Pins)
    engineState.pizzaShopPositions.forEach((sp) => {
      const sx = toScreenX(sp.x);
      const sy = toScreenY(sp.z);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(5.5, 6.5 * Math.min(1.4, zoom)), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#991b1b';
      ctx.font = '800 10px sans-serif';
      ctx.fillText(sp.name.replace('Pizza Express ', ''), sx, sy - 10);
    });

    // 7. Gas & Service Stations (2 Emerald Pins)
    engineState.gasStationPositions.forEach((gp, idx) => {
      const gx = toScreenX(gp.x);
      const gy = toScreenY(gp.z);
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(5, 6 * Math.min(1.4, zoom)), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#065f46';
      ctx.font = '800 10px sans-serif';
      ctx.fillText(idx === 0 ? 'Gas & Service West' : 'Gas & Service East', gx, gy - 10);
    });

    // 8. Dashed GPS Route Line from Player to Active Destination or Waypoint
    const px = toScreenX(engineState.playerPosition.x);
    const py = toScreenY(engineState.playerPosition.z);
    const targetNav = engineState.customWaypoint || engineState.destinationPosition;
    if (targetNav) {
      ctx.strokeStyle = engineState.customWaypoint ? '#10b981' : '#0284c7';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(toScreenX(targetNav.x), toScreenY(targetNav.z));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 9. Delivery Destination Marker
    if (engineState.destinationPosition) {
      const dx = toScreenX(engineState.destinationPosition.x);
      const dy = toScreenY(engineState.destinationPosition.z);
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(dx, dy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dx, dy, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#075985';
      ctx.font = '800 11px sans-serif';
      ctx.fillText(activeOrder ? `Deliver: ${activeOrder.customerName}` : 'Customer', dx, dy - 15);
    }

    // 10. Custom Tap Waypoint Marker
    if (engineState.customWaypoint) {
      const wx = toScreenX(engineState.customWaypoint.x);
      const wy = toScreenY(engineState.customWaypoint.z);
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(wx, wy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#065f46';
      ctx.font = '800 11px sans-serif';
      ctx.fillText(engineState.customWaypoint.label, wx, wy - 12);
    }

    // 10b. Shop Pickup Counter marker when waiting to pick up pizza boxes
    if (engineState.orderCarryStage === 'at_shop' && engineState.pickupCounterPosition) {
      const pkx = toScreenX(engineState.pickupCounterPosition.x);
      const pky = toScreenY(engineState.pickupCounterPosition.z);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(pkx, pky, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.font = '800 11px sans-serif';
      ctx.fillText('Pick Up Pizza', pkx, pky - 11);
    }

    // 11. Parked Car Indicator when On Foot
    if (engineState.isOnFoot) {
      const cxCar = toScreenX(engineState.parkedCarPosition.x);
      const cyCar = toScreenY(engineState.parkedCarPosition.z);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cxCar - 5, cyCar - 5, 10, 10);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(cxCar - 5, cyCar - 5, 10, 10);
    }

    // 12. Player Heading Arrow
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(((-engineState.compassAngle + 180) * Math.PI) / 180);
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [engineState, zoom, pan, activeOrder, sizeTick]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    movedRef.current = false;
    lastPtRef.current = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current || !canvasRef.current) return;
    const dx = e.clientX - lastPtRef.current.x;
    const dy = e.clientY - lastPtRef.current.y;
    if (Math.hypot(dx, dy) > 4) movedRef.current = true;
    lastPtRef.current = { x: e.clientX, y: e.clientY };
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleCss = (Math.min(rect.width, rect.height) / 680) * zoom * 1.15;
    setPan((prev) => ({
      x: prev.x - dx / Math.max(0.2, scaleCss),
      z: prev.z - dy / Math.max(0.2, scaleCss)
    }));
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = false;
    if (movedRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleCss = (Math.min(rect.width, rect.height) / 680) * zoom * 1.15;
    const clickX = e.clientX - rect.left - rect.width / 2;
    const clickY = e.clientY - rect.top - rect.height / 2;
    const worldX = Math.round(pan.x + clickX / Math.max(0.2, scaleCss));
    const worldZ = Math.round(pan.z + clickY / Math.max(0.2, scaleCss));
    onSetWaypoint({ x: worldX, z: worldZ, label: `Pin (${worldX}, ${worldZ})` });
  };

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-slate-100 text-slate-900 flex flex-col overflow-hidden select-none">
      {/* Top Header */}
      <header className="flex items-center justify-between px-3 sm:px-6 py-2.5 bg-white border-b border-slate-200 shadow-sm shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="p-2 bg-gradient-to-b from-sky-500 to-sky-700 text-white rounded-xl border-t border-sky-300/60 shadow-[0_2px_0_#075985] shrink-0">
            <Compass className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-lg font-extrabold text-slate-900 leading-tight truncate">
              Metropolis GPS &amp; Live Traffic Map
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate tabular-nums">
              Tap anywhere to drop waypoint · Drag to pan · Sector ({engineState?.sectorX ?? 0},{' '}
              {engineState?.sectorZ ?? 0}) · {engineState?.odometerKm.toFixed(1) ?? '0.0'} km driven
            </p>
          </div>
        </div>

        <TactileButton
          variant="porcelain"
          size="icon"
          onClick={onClose}
          className="!min-h-[40px] !min-w-[40px]"
          aria-label="Close City Map"
        >
          <X className="w-4 h-4 text-slate-700" />
        </TactileButton>
      </header>

      {/* Main Full-Screen Interactive Map Canvas */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          className="w-full h-full block touch-none cursor-crosshair"
        />

        {/* Map Legend Pill */}
        <div className="pointer-events-none absolute top-3 left-3 bg-white/95 px-3 py-2 rounded-2xl border border-slate-300 shadow-md flex flex-wrap items-center gap-2.5 text-[10px] sm:text-xs font-bold text-slate-700 max-w-[80vw]">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-600" /> You
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> 4 Pizza Shops
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> 2 Gas Stations
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600" /> Delivery
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 bg-slate-600" /> 40 Cars (20 Types)
          </span>
        </div>

        {/* Right Zoom / Recenter Controls */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <TactileButton
            variant="porcelain"
            size="icon"
            onClick={() => setZoom((z) => Math.min(2.6, +(z + 0.3).toFixed(2)))}
            aria-label="Zoom In"
            className="!min-h-[40px] !min-w-[40px]"
          >
            <ZoomIn className="w-4 h-4 text-slate-800" />
          </TactileButton>
          <TactileButton
            variant="porcelain"
            size="icon"
            onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.3).toFixed(2)))}
            aria-label="Zoom Out"
            className="!min-h-[40px] !min-w-[40px]"
          >
            <ZoomOut className="w-4 h-4 text-slate-800" />
          </TactileButton>
          <TactileButton
            variant="sky"
            size="icon"
            onClick={() => {
              if (engineState) {
                setPan({ x: engineState.playerPosition.x, z: engineState.playerPosition.z });
              }
              setZoom(1.1);
            }}
            aria-label="Center on Player"
            className="!min-h-[40px] !min-w-[40px]"
          >
            <Crosshair className="w-4 h-4" />
          </TactileButton>
        </div>

        {/* Bottom Quick Waypoint Actions */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {engineState?.pizzaShopPositions[0] && (
              <TactileButton
                variant="crimson"
                size="sm"
                onClick={() => {
                  const s = engineState.pizzaShopPositions[0];
                  onSetWaypoint({ x: s.x, z: s.z, label: s.name });
                }}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Pin Nearest Shop</span>
              </TactileButton>
            )}
            {engineState?.gasStationPositions[0] && (
              <TactileButton
                variant="emerald"
                size="sm"
                onClick={() => {
                  const g = engineState.gasStationPositions[0];
                  onSetWaypoint({ x: g.x, z: g.z, label: 'Gas & Service' });
                }}
              >
                <Fuel className="w-3.5 h-3.5" />
                <span>Pin Gas Station</span>
              </TactileButton>
            )}
            {engineState?.customWaypoint && (
              <TactileButton
                variant="amber"
                size="sm"
                onClick={() => onSetWaypoint(null)}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Pin</span>
              </TactileButton>
            )}
          </div>

          <div className="pointer-events-auto bg-white/95 px-3 py-1.5 rounded-xl border border-slate-300 shadow-sm text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {engineState?.customWaypoint
                ? engineState.customWaypoint.label
                : 'Tap map to set GPS pin'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
