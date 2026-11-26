import React from 'react';
import { PlayerStats, Vehicle } from '../types';
import { TactileButton } from './TactileButton';
import { X, Fuel, Disc, CircleDollarSign, CheckCircle } from 'lucide-react';

interface GasStationModalProps {
  playerStats: PlayerStats;
  selectedVehicle: Vehicle;
  currentFuel: number;
  tireCondition: number;
  onRefuel: () => void;
  onRepairTires: () => void;
  onClose: () => void;
}

export const GasStationModal: React.FC<GasStationModalProps> = ({
  playerStats,
  selectedVehicle,
  currentFuel,
  tireCondition,
  onRefuel,
  onRepairTires,
  onClose
}) => {
  const refuelCost = Math.round((selectedVehicle.fuelCapacity - currentFuel) * 0.8);
  const repairCost = Math.round((100 - tireCondition) * 0.6);

  const isFuelFull = currentFuel >= selectedVehicle.fuelCapacity;
  const isTireFull = tireCondition >= 100;
  const fuelPct = Math.max(0, Math.min(100, (currentFuel / selectedVehicle.fuelCapacity) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/75 overflow-hidden select-none">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-2xl flex flex-col gap-3 text-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 bg-gradient-to-b from-emerald-500 to-emerald-700 text-white rounded-xl border-t border-emerald-300/60 shadow-[0_2px_0_#065f46] shrink-0">
              <Fuel className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight truncate">
                Pitstop & Service Bay
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-500 truncate">
                Refuel tank & replace worn tires
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200 tabular-nums">
              <CircleDollarSign className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-display text-xs sm:text-sm font-bold text-emerald-700">
                ${playerStats.cash}
              </span>
            </div>

            <TactileButton
              variant="porcelain"
              size="icon"
              onClick={onClose}
              className="!min-h-[40px] !min-w-[40px]"
              aria-label="Close"
            >
              <X className="w-4 h-4 text-slate-700" />
            </TactileButton>
          </div>
        </div>

        {/* Service Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          {/* Fuel Service Card */}
          <div className="p-3 bg-amber-50/50 rounded-2xl border border-amber-200 flex flex-col justify-between gap-2.5 shadow-sm">
            <div className="flex items-center justify-between tabular-nums">
              <div className="flex items-center gap-1.5">
                <div className="p-1.5 bg-amber-100 text-amber-700 rounded-lg">
                  <Fuel className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-tight">
                  Gas Tank
                </h3>
              </div>
              <span className="font-display text-xs sm:text-sm font-bold text-amber-700">
                {fuelPct.toFixed(0)}%
              </span>
            </div>

            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all"
                style={{ width: `${fuelPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-slate-600">Refuel Cost</span>
              <span className="font-display font-bold text-emerald-700">${refuelCost}</span>
            </div>

            {isFuelFull ? (
              <div className="w-full min-h-[42px] rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5">
                <CheckCircle className="w-4 h-4" />
                <span>Tank Full</span>
              </div>
            ) : (
              <TactileButton
                variant={playerStats.cash >= refuelCost ? 'amber' : 'porcelain'}
                size="sm"
                fullWidth
                disabled={playerStats.cash < refuelCost}
                onClick={onRefuel}
                className="!min-h-[42px] tabular-nums"
              >
                <Fuel className="w-3.5 h-3.5 shrink-0" />
                <span>Fill Tank · ${refuelCost}</span>
              </TactileButton>
            )}
          </div>

          {/* Tire Service Card */}
          <div className="p-3 bg-sky-50/50 rounded-2xl border border-sky-200 flex flex-col justify-between gap-2.5 shadow-sm">
            <div className="flex items-center justify-between tabular-nums">
              <div className="flex items-center gap-1.5">
                <div className="p-1.5 bg-sky-100 text-sky-700 rounded-lg">
                  <Disc className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-tight">
                  Tire Health
                </h3>
              </div>
              <span className="font-display text-xs sm:text-sm font-bold text-sky-700">
                {tireCondition}%
              </span>
            </div>

            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all"
                style={{ width: `${tireCondition}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-slate-600">Service Cost</span>
              <span className="font-display font-bold text-emerald-700">${repairCost}</span>
            </div>

            {isTireFull ? (
              <div className="w-full min-h-[42px] rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5">
                <CheckCircle className="w-4 h-4" />
                <span>Fresh Tires</span>
              </div>
            ) : (
              <TactileButton
                variant={playerStats.cash >= repairCost ? 'sky' : 'porcelain'}
                size="sm"
                fullWidth
                disabled={playerStats.cash < repairCost}
                onClick={onRepairTires}
                className="!min-h-[42px] tabular-nums"
              >
                <Disc className="w-3.5 h-3.5 shrink-0" />
                <span>Service Tires · ${repairCost}</span>
              </TactileButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
