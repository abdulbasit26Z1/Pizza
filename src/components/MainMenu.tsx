import React from 'react';
import { PlayerStats, Vehicle } from '../types';
import { VehiclePreview3D } from './VehiclePreview3D';
import { TactileButton } from './TactileButton';
import {
  Play,
  Store,
  Fuel,
  Award,
  Settings,
  Volume2,
  VolumeX,
  CalendarCheck2,
  Car
} from 'lucide-react';

interface MainMenuProps {
  playerStats: PlayerStats;
  selectedVehicle: Vehicle;
  hasUnclaimedDailyCheckIn: boolean;
  readyMissionCount: number;
  onStartDrive: () => void;
  onOpenGarage: () => void;
  onOpenPizzaShop: () => void;
  onOpenGasStation: () => void;
  onOpenMissions: () => void;
  onOpenDailyCheckIn: () => void;
  onOpenSettings: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleGameMode: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  playerStats,
  selectedVehicle,
  hasUnclaimedDailyCheckIn,
  readyMissionCount,
  onStartDrive,
  onOpenGarage,
  onOpenPizzaShop,
  onOpenGasStation,
  onOpenMissions,
  onOpenDailyCheckIn,
  onOpenSettings,
  isMuted,
  onToggleMute,
  onToggleGameMode
}) => {
  const activeCustomization = playerStats.vehicleCustomizations?.[selectedVehicle.id];

  return (
    <div className="fixed inset-0 w-full h-[100dvh] flex flex-col justify-between p-4 sm:p-6 bg-slate-900 text-slate-100 overflow-hidden select-none">
      {/* Background 3D Car Model */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-90">
        <VehiclePreview3D
          vehicle={selectedVehicle}
          customization={activeCustomization}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          interactive
        />
      </div>

      <div className="absolute inset-0 z-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40 pointer-events-none" />

      {/* Top Header: Game Name Top-Left, Money Top-Right */}
      <header className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between shrink-0 gap-2 pointer-events-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-b from-red-500 to-red-700 border-t border-red-300/60 shadow-[0_3px_0_#991b1b] flex items-center justify-center font-display font-bold text-white text-lg">
            P
          </div>
          <h1 className="text-white font-display font-black text-lg sm:text-2xl tracking-wider drop-shadow-md">
            Pizza Express 3D
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGarage}
            className="px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white font-display font-black text-xs sm:text-sm rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95 touch-manipulation flex items-center gap-1.5"
            title="Open Garage & Customization"
          >
            <Car className="w-4 h-4" />
            <span>Garage</span>
          </button>

          <button
            type="button"
            onClick={onToggleGameMode}
            className={`px-3 py-2 font-display font-black text-xs sm:text-sm rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95 touch-manipulation flex items-center gap-1.5 ${
              playerStats.gameMode === 'free'
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
            title="Toggle Free Mode vs Ranked Mode"
          >
            <span>{playerStats.gameMode === 'free' ? 'Free Mode' : 'Ranked Mode'}</span>
          </button>

          <div className="font-display px-4 py-2 bg-emerald-600/90 backdrop-blur-md rounded-2xl border border-emerald-400/50 text-white text-sm sm:text-base font-extrabold shadow-lg tabular-nums">
            ${playerStats.cash}
          </div>
        </div>
      </header>

      {/* Main Center Area: Right Column Transparent Icon-Only Buttons */}
      <main className="relative z-10 w-full max-w-6xl mx-auto flex-1 min-h-0 my-2 flex items-center justify-between gap-4 overflow-hidden pointer-events-none">
        <div className="flex-1 h-full min-h-[260px]" />

        {/* Right Side Column: Transparent Icon-Only Buttons */}
        <div className="flex flex-col gap-3 shrink-0 pointer-events-auto">
          <button
            type="button"
            onClick={onOpenPizzaShop}
            title="Pizza Shop"
            className="w-12 h-12 sm:w-14 sm:h-14 bg-black/40 hover:bg-black/60 backdrop-blur-md text-red-400 rounded-2xl border border-white/30 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 touch-manipulation"
          >
            <Store className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onOpenGasStation}
            title="Gas & Service"
            className="w-12 h-12 sm:w-14 sm:h-14 bg-black/40 hover:bg-black/60 backdrop-blur-md text-emerald-400 rounded-2xl border border-white/30 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 touch-manipulation"
          >
            <Fuel className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onOpenMissions}
            title="Missions"
            className="relative w-12 h-12 sm:w-14 sm:h-14 bg-black/40 hover:bg-black/60 backdrop-blur-md text-amber-400 rounded-2xl border border-white/30 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 touch-manipulation"
          >
            {(readyMissionCount > 0 || hasUnclaimedDailyCheckIn) && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-extrabold flex items-center justify-center shadow-sm">
                {readyMissionCount + (hasUnclaimedDailyCheckIn ? 1 : 0)}
              </span>
            )}
            <Award className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="w-12 h-12 sm:w-14 sm:h-14 bg-black/40 hover:bg-black/60 backdrop-blur-md text-slate-200 rounded-2xl border border-white/30 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 touch-manipulation"
          >
            <Settings className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            title="Garage & Customization"
            className="w-12 h-12 sm:w-14 sm:h-14 bg-black/40 hover:bg-black/60 backdrop-blur-md text-sky-400 rounded-2xl border border-white/30 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 touch-manipulation"
          >
            <Car className="w-6 h-6" />
          </button>
        </div>
      </main>

      {/* Bottom Bar: Transparent Icon Buttons on Bottom Left, Start Button with 'Start' text on Bottom Right */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between shrink-0 pt-2 pointer-events-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenDailyCheckIn}
            title="Daily Check-In"
            className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl backdrop-blur-md border border-white/30 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 touch-manipulation ${
              hasUnclaimedDailyCheckIn
                ? 'bg-amber-500 text-slate-950'
                : 'bg-black/40 hover:bg-black/60 text-slate-200'
            }`}
          >
            <CalendarCheck2 className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            className="w-12 h-12 sm:w-14 sm:h-14 bg-black/40 hover:bg-black/60 backdrop-blur-md text-slate-200 rounded-2xl border border-white/30 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 touch-manipulation"
          >
            {isMuted ? <VolumeX className="w-6 h-6 text-rose-400" /> : <Volume2 className="w-6 h-6 text-sky-400" />}
          </button>
        </div>

        {/* Start Tactile Button with 'Start' text */}
        <TactileButton
          variant="crimson"
          size="lg"
          onClick={onStartDrive}
          className="!min-h-[52px] sm:!min-h-[60px] !px-6 sm:!px-10 !text-base sm:!text-xl shadow-2xl rounded-2xl !bg-red-600 hover:!bg-red-700 text-white"
        >
          <Play className="w-5 h-5 fill-white shrink-0" />
          <span>Start</span>
        </TactileButton>
      </footer>
    </div>
  );
};
