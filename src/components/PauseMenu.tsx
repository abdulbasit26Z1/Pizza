import React from 'react';
import { TactileButton } from './TactileButton';
import { Play, RotateCcw, Home, Volume2, VolumeX, Store, Car } from 'lucide-react';

interface PauseMenuProps {
  onResume: () => void;
  onRestartMission: () => void;
  onOpenShop: () => void;
  onOpenGarage: () => void;
  onReturnToMenu: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  onResume,
  onRestartMission,
  onOpenShop,
  onOpenGarage,
  onReturnToMenu,
  isMuted,
  onToggleMute
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 overflow-hidden select-none">
      <div className="relative w-full max-w-xs bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col gap-2 text-center text-slate-900 overflow-hidden">
        <div className="mb-1">
          <h2 className="text-lg font-extrabold text-slate-900">Game Paused</h2>
          <p className="text-xs text-slate-500">Resume delivery or visit the shop</p>
        </div>

        <TactileButton
          variant="sky"
          size="md"
          fullWidth
          onClick={onResume}
        >
          <Play className="w-4 h-4 fill-white shrink-0" />
          <span>Resume Driving</span>
        </TactileButton>

        <TactileButton
          variant="crimson"
          size="md"
          fullWidth
          onClick={onOpenShop}
        >
          <Store className="w-4 h-4 shrink-0" />
          <span>Pizza Express Shop</span>
        </TactileButton>

        <TactileButton
          variant="emerald"
          size="md"
          fullWidth
          onClick={onOpenGarage}
        >
          <Car className="w-4 h-4 shrink-0" />
          <span>Garage & Dealership</span>
        </TactileButton>

        <TactileButton
          variant="amber"
          size="md"
          fullWidth
          onClick={onRestartMission}
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>Restart Order</span>
        </TactileButton>

        <TactileButton
          variant={isMuted ? 'rose' : 'porcelain'}
          size="md"
          fullWidth
          onClick={onToggleMute}
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 shrink-0" />
          ) : (
            <Volume2 className="w-4 h-4 text-sky-600 shrink-0" />
          )}
          <span>{isMuted ? 'Unmute Sound' : 'Mute Sound'}</span>
        </TactileButton>

        <TactileButton
          variant="graphite"
          size="md"
          fullWidth
          onClick={onReturnToMenu}
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Main Menu</span>
        </TactileButton>
      </div>
    </div>
  );
};
