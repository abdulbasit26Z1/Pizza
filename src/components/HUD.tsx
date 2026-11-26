import React, { useEffect, useRef, useState } from 'react';
import { GameEngineState } from '../game/threeEngine';
import { PizzaOrder, PlayerStats, SteeringMode } from '../types';
import {
  Pause,
  MapPin,
  Clock,
  Fuel,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Gauge,
  Disc,
  Flame,
  Store,
  Compass,
  Volume2,
  VolumeX,
  Camera,
  Octagon,
  Zap,
  Lightbulb,
  Megaphone,
  DoorOpen,
  Car,
  SlidersHorizontal,
  RotateCcw
} from 'lucide-react';

export type DriveControlKey =
  | 'accelerate'
  | 'brake'
  | 'steerLeft'
  | 'steerRight'
  | 'handbrake'
  | 'boost';

interface HUDProps {
  engineState: GameEngineState | null;
  activeOrder: PizzaOrder | null;
  deliveryTimeRemaining: number;
  playerStats: PlayerStats;
  isMuted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenPizzaShop: () => void;
  onOpenGasStation: () => void;
  onOpenCityMap: () => void;
  onToggleExitCar: () => void;
  onPickupOrDropBox: () => void;
  onCycleCamera: () => void;
  onHonkHorn: () => void;
  onToggleLights: () => void;
  onChangeSteeringMode: (mode: SteeringMode) => void;
  onSecretUnlockCheats: () => void;
  onControlChange: (control: DriveControlKey, active: boolean) => void;
  onAnalogSteer: (steer: number) => void;
}

interface ControlPadButtonProps {
  controlKey: DriveControlKey;
  onControlChange: (control: DriveControlKey, active: boolean) => void;
  idleClassName: string;
  activeClassName: string;
  sizeClassName: string;
  ariaLabel: string;
  children: React.ReactNode;
}

const ControlPadButton: React.FC<ControlPadButtonProps> = ({
  controlKey,
  onControlChange,
  idleClassName,
  activeClassName,
  sizeClassName,
  ariaLabel,
  children
}) => {
  const [pressed, setPressed] = useState(false);
  const activePointerIdRef = useRef<number | null>(null);
  const onControlChangeRef = useRef(onControlChange);
  onControlChangeRef.current = onControlChange;

  const releasePointer = (pointerId?: number) => {
    if (activePointerIdRef.current === null) return;
    if (pointerId !== undefined && activePointerIdRef.current !== pointerId) {
      return;
    }
    activePointerIdRef.current = null;
    setPressed(false);
    onControlChangeRef.current(controlKey, false);
  };

  useEffect(() => {
    return () => {
      onControlChangeRef.current(controlKey, false);
    };
  }, [controlKey]);

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={(e) => {
        e.preventDefault();
        activePointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if pointer capture unsupported
        }
        setPressed(true);
        onControlChangeRef.current(controlKey, true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        releasePointer(e.pointerId);
      }}
      onPointerCancel={(e) => releasePointer(e.pointerId)}
      onLostPointerCapture={(e) => releasePointer(e.pointerId)}
      onContextMenu={(e) => e.preventDefault()}
      className={`${sizeClassName} ${
        pressed ? activeClassName : idleClassName
      } relative flex flex-col items-center justify-center touch-none select-none shrink-0 transition-[transform,box-shadow,filter] duration-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
    >
      <span className="pointer-events-none flex flex-col items-center justify-center leading-none">
        {children}
      </span>
    </button>
  );
};

const ROAD_COORDS = [-252, -168, -84, 0, 84, 168, 252];
const PARK_COORDS = [
  { x: 42, z: -42 },
  { x: -126, z: 126 },
  { x: 126, z: -126 },
  { x: 42, z: 126 }
];

export const HUD: React.FC<HUDProps> = ({
  engineState,
  activeOrder,
  deliveryTimeRemaining,
  playerStats,
  isMuted,
  onToggleMute,
  onPause,
  onOpenPizzaShop,
  onOpenGasStation,
  onOpenCityMap,
  onToggleExitCar,
  onPickupOrDropBox,
  onCycleCamera,
  onHonkHorn,
  onToggleLights,
  onSecretUnlockCheats,
  onControlChange,
  onAnalogSteer
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cashTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  const [wheelSteer, setWheelSteer] = useState(0);
  const [sliderSteer, setSliderSteer] = useState(0);
  const [joyVec, setJoyVec] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [gyroSteerDeg, setGyroSteerDeg] = useState(0);

  const wheelDragRef = useRef<{ active: boolean; startX: number }>({ active: false, startX: 0 });
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const sliderDragRef = useRef(false);
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const joyDragRef = useRef(false);
  const gyroZeroRef = useRef<number | null>(null);
  const onAnalogSteerRef = useRef(onAnalogSteer);
  onAnalogSteerRef.current = onAnalogSteer;
  const onControlChangeRef = useRef(onControlChange);
  onControlChangeRef.current = onControlChange;

  const steeringMode = playerStats.steeringMode || 'buttons';

  useEffect(() => {
    setWheelSteer(0);
    setSliderSteer(0);
    setJoyVec({ x: 0, y: 0 });
    onAnalogSteerRef.current(0);
    return () => {
      onAnalogSteerRef.current(0);
    };
  }, [steeringMode]);

  useEffect(() => {
    if (steeringMode !== 'gyro') return;
    gyroZeroRef.current = null;

    const onOri = (e: DeviceOrientationEvent) => {
      const isLandscape = window.innerWidth > window.innerHeight;
      const rawTilt = isLandscape ? e.beta ?? 0 : e.gamma ?? 0;
      if (gyroZeroRef.current === null) {
        gyroZeroRef.current = rawTilt;
      }
      const delta = rawTilt - gyroZeroRef.current;
      const clamped = Math.max(-32, Math.min(32, delta));
      setGyroSteerDeg(Math.round(clamped));
      if (Math.abs(clamped) < 2.5) {
        onAnalogSteerRef.current(0);
      } else {
        onAnalogSteerRef.current(Math.max(-1, Math.min(1, -clamped / 26)));
      }
    };

    window.addEventListener('deviceorientation', onOri);
    return () => {
      window.removeEventListener('deviceorientation', onOri);
      onAnalogSteerRef.current(0);
    };
  }, [steeringMode]);

  useEffect(() => {
    if (!canvasRef.current || !engineState) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const w = canvasRef.current.width;
    const h = canvasRef.current.height;
    const cx = w / 2;
    const cy = h / 2;
    const zoomPref = playerStats.settings?.minimapZoom || 'medium';
    const scale = zoomPref === 'close' ? 0.34 : zoomPref === 'far' ? 0.17 : 0.25;
    const pX = engineState.playerPosition.x;
    const pZ = engineState.playerPosition.z;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    for (let bx = -294; bx <= 294; bx += 84) {
      for (let bz = -294; bz <= 294; bz += 84) {
        const sx = cx + (bx - 33 - pX) * scale;
        const sz = cy + (bz - 33 - pZ) * scale;
        const bw = 66 * scale;
        if (sx + bw < 0 || sx > w || sz + bw < 0 || sz > h) continue;
        const isPark = PARK_COORDS.some((p) => Math.abs(p.x - bx) < 4 && Math.abs(p.z - bz) < 4);
        ctx.fillStyle = isPark ? '#1e293b' : '#090d16';
        ctx.fillRect(sx, sz, bw, bw);
      }
    }

    ctx.fillStyle = '#334155';
    const rw = 17 * scale;
    ROAD_COORDS.forEach((rc) => {
      const rx = cx + (rc - pX) * scale;
      const rz = cy + (rc - pZ) * scale;
      if (rz >= -10 && rz <= h + 10) ctx.fillRect(0, rz - rw / 2, w, rw);
      if (rx >= -10 && rx <= w + 10) ctx.fillRect(rx - rw / 2, 0, rw, h);
    });

    const routeTarget =
      engineState.customWaypoint ||
      (engineState.orderCarryStage === 'at_shop' && engineState.pickupCounterPosition
        ? engineState.pickupCounterPosition
        : engineState.destinationPosition);
    if (routeTarget) {
      const destRx = Math.max(4, Math.min(w - 4, cx + (routeTarget.x - pX) * scale));
      const destRy = Math.max(4, Math.min(h - 4, cy + (routeTarget.z - pZ) * scale));
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(destRx, destRy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(destRx, destRy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((-engineState.compassAngle + 180) * Math.PI) / 180);
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5);
    ctx.lineTo(-4.8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [engineState, playerStats.settings?.minimapZoom]);

  const rawSpeedKmh = engineState?.speedKmh || 0;
  const speedUnit = playerStats.settings?.speedUnit || 'kmh';
  const displaySpeed =
    speedUnit === 'mph' ? Math.round(rawSpeedKmh * 0.621371) : rawSpeedKmh;
  const speedLabel = speedUnit === 'mph' ? 'mph' : 'km/h';
  const showFps = playerStats.settings?.showFps ?? false;
  const gear = engineState?.currentGear || 'N';
  const fuel = engineState?.fuel ?? 60;
  const maxFuel = engineState?.maxFuel || 60;
  const tireHealth = engineState?.tireHealth ?? 100;
  const nitroPercent = engineState?.nitroPercent ?? 100;
  const fuelPercent = Math.max(0, Math.min(100, (fuel / maxFuel) * 100));
  const bearingDeg = engineState?.targetRelativeBearingDeg ?? 0;
  const nearestShopName = engineState?.nearestShopName || 'Pizza Express';
  const isOnFoot = engineState?.isOnFoot ?? false;
  const orderCarryStage = engineState?.orderCarryStage ?? 'none';

  const handleCashTap = () => {
    const now = Date.now();
    if (now - cashTapRef.current.lastAt > 1500) {
      cashTapRef.current.count = 1;
    } else {
      cashTapRef.current.count += 1;
    }
    cashTapRef.current.lastAt = now;
    if (cashTapRef.current.count >= 5) {
      cashTapRef.current.count = 0;
      onSecretUnlockCheats();
    }
  };

  const updateSliderFromClientX = (clientX: number) => {
    if (!sliderTrackRef.current) return;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const norm = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const clamped = Math.max(-1, Math.min(1, norm));
    setSliderSteer(clamped);
    onAnalogSteer(-clamped);
  };

  const updateJoyFromClient = (clientX: number, clientY: number) => {
    if (!joyBaseRef.current) return;
    const rect = joyBaseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(24, rect.width * 0.36);
    let dx = (clientX - cx) / maxR;
    let dy = (clientY - cy) / maxR;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }
    setJoyVec({ x: dx, y: dy });
    onAnalogSteer(-dx);
    onControlChangeRef.current('accelerate', dy < -0.28);
    onControlChangeRef.current('brake', dy > 0.32);
  };

  const renderLeftSteeringControl = () => {
    if (steeringMode === 'wheel') {
      const wheelDeg = -wheelSteer * 130;
      return (
        <div
          onPointerDown={(e) => {
            e.preventDefault();
            wheelDragRef.current = { active: true, startX: e.clientX };
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
          }}
          onPointerMove={(e) => {
            if (!wheelDragRef.current.active) return;
            const dx = e.clientX - wheelDragRef.current.startX;
            const norm = Math.max(-1, Math.min(1, -dx / 68));
            setWheelSteer(norm);
            onAnalogSteer(norm);
          }}
          onPointerUp={() => {
            wheelDragRef.current.active = false;
            setWheelSteer(0);
            onAnalogSteer(0);
          }}
          onPointerCancel={() => {
            wheelDragRef.current.active = false;
            setWheelSteer(0);
            onAnalogSteer(0);
          }}
          className="w-[104px] h-[104px] rounded-full bg-black/50 backdrop-blur-md border-4 border-white/40 shadow-2xl flex items-center justify-center touch-none cursor-grab active:cursor-grabbing relative"
          style={{ transform: `rotate(${wheelDeg}deg)` }}
          aria-label="Steering Wheel Control"
        >
          <div className="w-full h-2 bg-white/50 rounded-full" />
        </div>
      );
    }

    if (steeringMode === 'slider') {
      const thumbPct = 50 + sliderSteer * 40;
      return (
        <div
          ref={sliderTrackRef}
          onPointerDown={(e) => {
            e.preventDefault();
            sliderDragRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            updateSliderFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!sliderDragRef.current) return;
            updateSliderFromClientX(e.clientX);
          }}
          onPointerUp={() => {
            sliderDragRef.current = false;
            setSliderSteer(0);
            onAnalogSteer(0);
          }}
          onPointerCancel={() => {
            sliderDragRef.current = false;
            setSliderSteer(0);
            onAnalogSteer(0);
          }}
          className="relative w-[148px] h-[50px] rounded-2xl bg-black/50 backdrop-blur-md border border-white/30 shadow-xl flex items-center px-3 touch-none cursor-ew-resize"
          aria-label="Steering Slider Track"
        >
          <div className="w-full h-1.5 bg-white/40 rounded-full relative" />
          <div
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-9 rounded-xl bg-sky-500 shadow-md flex items-center justify-center text-white pointer-events-none border border-white/50"
            style={{ left: `${thumbPct}%` }}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </div>
        </div>
      );
    }

    if (steeringMode === 'joystick') {
      return (
        <div
          ref={joyBaseRef}
          onPointerDown={(e) => {
            e.preventDefault();
            joyDragRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            updateJoyFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!joyDragRef.current) return;
            updateJoyFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            joyDragRef.current = false;
            setJoyVec({ x: 0, y: 0 });
            onAnalogSteer(0);
            onControlChangeRef.current('accelerate', false);
            onControlChangeRef.current('brake', false);
          }}
          onPointerCancel={() => {
            joyDragRef.current = false;
            setJoyVec({ x: 0, y: 0 });
            onAnalogSteer(0);
            onControlChangeRef.current('accelerate', false);
            onControlChangeRef.current('brake', false);
          }}
          className="relative w-[104px] h-[104px] rounded-full bg-black/50 backdrop-blur-md border-2 border-white/40 shadow-xl flex items-center justify-center touch-none cursor-move"
          aria-label="Analog Joystick"
        >
          <div
            className="absolute w-10 h-10 rounded-full bg-sky-500 shadow-md pointer-events-none border border-white/50"
            style={{
              transform: `translate(${joyVec.x * 28}px, ${joyVec.y * 28}px)`
            }}
          />
        </div>
      );
    }

    if (steeringMode === 'gyro') {
      return (
        <div className="flex flex-col gap-1 bg-black/60 backdrop-blur-md p-2 rounded-2xl border border-white/30 shadow-xl text-white">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
            <span className="text-sky-400">Gyro {gyroSteerDeg}°</span>
            <button
              type="button"
              onClick={() => {
                gyroZeroRef.current = null;
                setGyroSteerDeg(0);
                onAnalogSteer(0);
              }}
              className="px-1.5 py-0.5 rounded bg-white/20 text-[9px] flex items-center gap-0.5"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Zero
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <ControlPadButton
              controlKey="steerLeft"
              onControlChange={onControlChange}
              ariaLabel="Gyro Nudge Left"
              sizeClassName="w-[50px] h-[34px] rounded-xl"
              idleClassName="bg-black/50 text-white border border-white/30"
              activeClassName="bg-sky-600 text-white border border-sky-400"
            >
              <ArrowLeft className="w-4 h-4" />
            </ControlPadButton>
            <ControlPadButton
              controlKey="steerRight"
              onControlChange={onControlChange}
              ariaLabel="Gyro Nudge Right"
              sizeClassName="w-[50px] h-[34px] rounded-xl"
              idleClassName="bg-black/50 text-white border border-white/30"
              activeClassName="bg-sky-600 text-white border border-sky-400"
            >
              <ArrowRight className="w-4 h-4" />
            </ControlPadButton>
          </div>
        </div>
      );
    }

    // Default: Transparent tactile steering buttons
    return (
      <div className="flex items-end gap-1.5">
        <ControlPadButton
          controlKey="steerLeft"
          onControlChange={onControlChange}
          ariaLabel="Steer Left"
          sizeClassName="w-[52px] h-[52px] sm:w-[62px] sm:h-[62px] rounded-2xl"
          idleClassName="bg-black/40 hover:bg-black/60 backdrop-blur-md text-white border border-white/30 shadow-xl"
          activeClassName="bg-sky-600 text-white border border-sky-400 translate-y-[2px]"
        >
          <ArrowLeft className="w-6 h-6 sm:w-7 sm:h-7" />
        </ControlPadButton>

        <ControlPadButton
          controlKey="steerRight"
          onControlChange={onControlChange}
          ariaLabel="Steer Right"
          sizeClassName="w-[52px] h-[52px] sm:w-[62px] sm:h-[62px] rounded-2xl"
          idleClassName="bg-black/40 hover:bg-black/60 backdrop-blur-md text-white border border-white/30 shadow-xl"
          activeClassName="bg-sky-600 text-white border border-sky-400 translate-y-[2px]"
        >
          <ArrowRight className="w-6 h-6 sm:w-7 sm:h-7" />
        </ControlPadButton>
      </div>
    );
  };

  const renderGaugeCluster = () => (
    <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-2 bg-black/50 backdrop-blur-md text-white rounded-2xl border border-white/30 shadow-2xl tabular-nums">
      <div className="flex flex-col items-center">
        <div className="flex items-baseline gap-0.5">
          <span className="font-display text-xl sm:text-2xl font-black text-white leading-none">
            {displaySpeed}
          </span>
          <span className="text-[9px] font-bold text-sky-400">{speedLabel}</span>
        </div>
        <span className="font-display text-[9px] font-bold text-amber-400 mt-0.5">
          {isOnFoot ? gear : `Gear ${gear}`}
        </span>
      </div>

      <div className="h-8 w-px bg-white/20" />

      {/* Integrated Fuel, Tires & Nitro in Speedometer */}
      <div className="flex flex-col gap-1 text-[8px] sm:text-[9px] font-bold min-w-[72px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-amber-300 flex items-center gap-1"><Fuel className="w-2.5 h-2.5" />Fuel</span>
          <span>{fuelPercent.toFixed(0)}%</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sky-300 flex items-center gap-1"><Disc className="w-2.5 h-2.5" />Tires</span>
          <span>{tireHealth}%</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-cyan-300 flex items-center gap-1"><Zap className="w-2.5 h-2.5" />Nitro</span>
          <span>{nitroPercent}%</span>
        </div>
      </div>

      {activeOrder && (
        <>
          <div className="h-8 w-px bg-white/20" />
          <div className="flex flex-col items-center justify-center pl-1" title="Order Navigation Arrow">
            <div className="w-7 h-7 rounded-xl bg-sky-500/80 border border-white/40 flex items-center justify-center shadow">
              <ArrowUp
                className="w-4 h-4 text-white transition-transform duration-150"
                style={{ transform: `rotate(${bearingDeg}deg)` }}
              />
            </div>
            <span className="text-[8px] font-extrabold text-sky-300 mt-0.5 tabular-nums">
              {engineState?.distanceToDestination ?? 0}m
            </span>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 w-full h-[100dvh] pointer-events-none flex flex-col justify-between p-2 sm:p-3 z-10 text-slate-900 overflow-hidden select-none">
      {/* Top HUD Section: Icon-Only Transparent Buttons */}
      <div className="flex items-start justify-between w-full gap-2 shrink-0">
        {/* Top Left: Icon-Only Transparent Buttons (Shop, Camera, Sound, Pause, Cash) */}
        <div className="pointer-events-auto flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2 py-1.5 rounded-2xl border border-white/25 shadow-xl shrink-0">
          <button
            type="button"
            onClick={handleCashTap}
            className="flex flex-col leading-none px-1 text-left focus:outline-none"
          >
            <span className="text-[9px] font-bold text-emerald-400">Cash</span>
            <span className="font-display text-xs sm:text-sm font-extrabold text-white tabular-nums">
              ${playerStats.cash}
            </span>
          </button>

          <div className="h-6 w-px bg-white/25" />

          <button
            type="button"
            onClick={onOpenPizzaShop}
            title="Pizza Shop"
            className="w-9 h-9 bg-white/10 hover:bg-white/25 text-white rounded-xl flex items-center justify-center transition-all touch-manipulation shadow"
          >
            <Store className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onCycleCamera}
            title="Switch Camera View"
            className="w-9 h-9 bg-white/10 hover:bg-white/25 text-white rounded-xl flex items-center justify-center transition-all touch-manipulation shadow"
          >
            <Camera className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute' : 'Mute'}
            className="w-9 h-9 bg-white/10 hover:bg-white/25 text-white rounded-xl flex items-center justify-center transition-all touch-manipulation shadow"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            title="Pause Menu"
            className="w-9 h-9 bg-white/10 hover:bg-white/25 text-white rounded-xl flex items-center justify-center transition-all touch-manipulation shadow"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>

        {/* Top Right / Right Side: Speedometer Gauge Cluster + Mini-Map */}
        <div className="pointer-events-auto flex flex-col items-end gap-2 shrink-0">
          {renderGaugeCluster()}

          <button
            type="button"
            onClick={onOpenCityMap}
            aria-label="Open Full City GPS Map"
            title="Click to open Full City Map (M)"
            className="relative rounded-2xl overflow-hidden border-2 border-white/40 hover:border-sky-400 shadow-2xl bg-black/50 backdrop-blur-md transition-all cursor-pointer touch-manipulation"
          >
            <canvas
              ref={canvasRef}
              width={96}
              height={96}
              className="pointer-events-none w-[72px] h-[72px] sm:w-[88px] sm:h-[88px] block"
            />
            <div className="pointer-events-none absolute top-1 left-1 flex items-center gap-0.5 text-[8px] font-extrabold text-white bg-black/70 px-1.5 py-0.5 rounded-md shadow">
              <Compass className="w-2.5 h-2.5 text-sky-400" />
              <span>GPS</span>
            </div>
          </button>
        </div>
      </div>

      {/* Side-Docked Proximity Actions (Keeps Center 3D View Completely Clear) */}
      <div className="flex items-center justify-between w-full my-auto pointer-events-none gap-2">
        {/* Left Edge Dock */}
        <div className="flex flex-col items-start gap-1.5 max-w-[170px]">
          {!isOnFoot && orderCarryStage === 'at_shop' && (
            <button
              type="button"
              onClick={onToggleExitCar}
              className="pointer-events-auto min-h-[36px] px-3 bg-amber-500/90 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl border border-amber-300 shadow-lg flex items-center gap-1.5 text-[11px] touch-manipulation"
            >
              <DoorOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Exit &amp; Pick</span>
            </button>
          )}

          {isOnFoot && orderCarryStage === 'at_shop' && engineState?.isNearPickupCounter && (
            <button
              type="button"
              onClick={onPickupOrDropBox}
              className="pointer-events-auto min-h-[36px] px-3 bg-amber-500/90 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl border border-amber-300 shadow-lg flex items-center gap-1.5 text-[11px] touch-manipulation"
            >
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>Pick Pizza</span>
            </button>
          )}

          {!isOnFoot && orderCarryStage === 'in_car' && engineState?.isNearDestination && (
            <button
              type="button"
              onClick={onToggleExitCar}
              className="pointer-events-auto min-h-[36px] px-3 bg-sky-500/90 hover:bg-sky-500 text-white font-extrabold rounded-xl border border-sky-300 shadow-lg flex items-center gap-1.5 text-[11px] touch-manipulation"
            >
              <DoorOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Exit &amp; Drop</span>
            </button>
          )}

          {isOnFoot && orderCarryStage === 'in_hands' && engineState?.isNearCustomerDrop && (
            <button
              type="button"
              onClick={onPickupOrDropBox}
              className="pointer-events-auto min-h-[36px] px-3 bg-emerald-600/90 hover:bg-emerald-600 text-white font-extrabold rounded-xl border border-emerald-300 shadow-lg flex items-center gap-1.5 text-[11px] touch-manipulation"
            >
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>Drop Pizza</span>
            </button>
          )}

          {isOnFoot && engineState?.canEnterVehicle && (
            <button
              type="button"
              onClick={onToggleExitCar}
              className="pointer-events-auto min-h-[36px] px-3 bg-emerald-600/90 hover:bg-emerald-600 text-white font-extrabold rounded-xl border border-emerald-300 shadow-lg flex items-center gap-1.5 text-[11px] touch-manipulation"
            >
              <Car className="w-3.5 h-3.5 shrink-0" />
              <span>Enter Car</span>
            </button>
          )}
        </div>

        {/* Right Edge Dock */}
        <div className="flex flex-col items-end gap-1.5 max-w-[170px]">
          {engineState?.isNearPizzaShop && (
            <button
              type="button"
              onClick={onOpenPizzaShop}
              className="pointer-events-auto min-h-[36px] px-3 bg-red-600/90 hover:bg-red-600 text-white font-extrabold rounded-xl border border-red-300 shadow-lg flex items-center gap-1.5 text-[11px] touch-manipulation truncate"
            >
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{nearestShopName}</span>
            </button>
          )}

          {(engineState?.isNearGasStation || (!isOnFoot && fuel <= 0)) && (
            <button
              type="button"
              onClick={onOpenGasStation}
              className="pointer-events-auto min-h-[36px] px-3 bg-emerald-600/90 hover:bg-emerald-600 text-white font-extrabold rounded-xl border border-emerald-300 shadow-lg flex items-center gap-1.5 text-[11px] touch-manipulation"
            >
              <Fuel className="w-3.5 h-3.5 shrink-0" />
              <span>Gas &amp; Service</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Ergonomic Tactile Driving Controls */}
      <div className="flex flex-col gap-1.5 w-full pointer-events-none shrink-0 pb-0.5">
        <div className="flex items-end justify-between w-full pointer-events-none gap-2">
          {/* Left Thumb Zone: Steering Control */}
          <div className="pointer-events-auto flex items-end touch-none shrink-0">
            {renderLeftSteeringControl()}
          </div>

          {/* Right Thumb Zone: Nitro, Handbrake, Brake, Gas (Icon-Only transparent buttons) */}
          <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2.5 touch-none shrink-0">
            <ControlPadButton
              controlKey="boost"
              onControlChange={onControlChange}
              ariaLabel={isOnFoot ? 'Sprint' : 'Nitro Boost'}
              sizeClassName="w-[46px] h-[52px] sm:w-[56px] sm:h-[62px] rounded-2xl"
              idleClassName="bg-black/40 hover:bg-black/60 backdrop-blur-md text-cyan-300 border border-white/30 shadow-xl"
              activeClassName="bg-cyan-500 text-white border border-cyan-300 translate-y-[2px]"
            >
              <Zap className="w-5 h-5 fill-cyan-300" />
            </ControlPadButton>

            {!isOnFoot && (
              <ControlPadButton
                controlKey="handbrake"
                onControlChange={onControlChange}
                ariaLabel="Drift Handbrake"
                sizeClassName="w-[46px] h-[52px] sm:w-[56px] sm:h-[62px] rounded-2xl"
                idleClassName="bg-black/40 hover:bg-black/60 backdrop-blur-md text-amber-300 border border-white/30 shadow-xl"
                activeClassName="bg-amber-500 text-slate-950 border border-amber-300 translate-y-[2px]"
              >
                <Octagon className="w-5 h-5" />
              </ControlPadButton>
            )}

            <ControlPadButton
              controlKey="brake"
              onControlChange={onControlChange}
              ariaLabel={isOnFoot ? 'Walk Back' : 'Brake'}
              sizeClassName="w-[50px] h-[58px] sm:w-[62px] sm:h-[68px] rounded-2xl"
              idleClassName="bg-black/50 hover:bg-black/70 backdrop-blur-md text-rose-300 border border-white/30 shadow-2xl"
              activeClassName="bg-rose-600 text-white border border-rose-400 translate-y-[2px]"
            >
              <Gauge className="w-5 h-5 sm:w-6 sm:h-6" />
            </ControlPadButton>

            <ControlPadButton
              controlKey="accelerate"
              onControlChange={onControlChange}
              ariaLabel={isOnFoot ? 'Walk Forward' : 'Gas Pedal'}
              sizeClassName="w-[54px] h-[64px] sm:w-[68px] sm:h-[76px] rounded-2xl"
              idleClassName="bg-black/50 hover:bg-black/70 backdrop-blur-md text-emerald-300 border border-white/30 shadow-2xl"
              activeClassName="bg-emerald-600 text-white border border-emerald-400 translate-y-[2px]"
            >
              <ArrowUp className="w-6 h-6 sm:w-7 sm:h-7" />
            </ControlPadButton>
          </div>
        </div>
      </div>
    </div>
  );
};
