import React from 'react';
import { PizzaOrder } from '../types';
import { TactileButton } from './TactileButton';
import { Award, Clock, Flame, Home, Store, CircleDollarSign, AlertTriangle, Zap } from 'lucide-react';

interface GameOverModalProps {
  isSuccess: boolean;
  activeOrder: PizzaOrder | null;
  timeTakenSec: number;
  earnedCash: number;
  tipBonus: number;
  deliveryStreak: number;
  onPickNextOrder: () => void;
  onReturnMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isSuccess,
  activeOrder,
  timeTakenSec,
  earnedCash,
  tipBonus,
  deliveryStreak,
  onPickNextOrder,
  onReturnMenu
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 overflow-hidden select-none">
      <div className="relative w-full max-w-sm bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col items-center text-center text-slate-900 overflow-hidden">
        {isSuccess ? (
          <>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-700 text-white border-t border-emerald-300/70 shadow-[0_3px_0_#065f46] flex items-center justify-center mb-2.5 shrink-0">
              <Award className="w-6 h-6" />
            </div>

            <h2 className="text-lg font-extrabold text-slate-900 leading-tight">Pizza Delivered</h2>
            <p className="text-xs text-slate-500 mb-3">
              Handed hot to {activeOrder?.customerName || 'customer'}
            </p>

            <div className="w-full bg-slate-50 p-3 rounded-2xl border border-slate-200 flex flex-col gap-1.5 mb-3 text-xs tabular-nums">
              <div className="flex justify-between items-center text-slate-600">
                <span className="flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-red-600" />
                  <span>Order Payout</span>
                </span>
                <span className="font-bold text-slate-900">${earnedCash}</span>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="flex items-center gap-1.5">
                  <CircleDollarSign className="w-3.5 h-3.5 text-amber-600" />
                  <span>Speed & Streak Tip</span>
                </span>
                <span className="font-bold text-amber-700">+${tipBonus}</span>
              </div>

              {deliveryStreak > 1 && (
                <div className="flex justify-between items-center text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-sky-600" />
                    <span>Hot Streak</span>
                  </span>
                  <span className="font-bold text-sky-700">{deliveryStreak}x Combo</span>
                </div>
              )}

              <div className="flex justify-between items-center text-slate-600">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sky-600" />
                  <span>Delivery Time</span>
                </span>
                <span className="font-bold text-sky-700">{timeTakenSec}s</span>
              </div>

              <div className="h-px bg-slate-200 my-1" />

              <div className="flex justify-between items-center font-extrabold text-sm">
                <span className="text-slate-900">Total Earned</span>
                <span className="font-display text-emerald-700">${earnedCash + tipBonus}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              <TactileButton variant="crimson" size="md" fullWidth onClick={onPickNextOrder}>
                <Store className="w-4 h-4 shrink-0" />
                <span>Pick Next Order at Shop</span>
              </TactileButton>

              <TactileButton variant="porcelain" size="md" fullWidth onClick={onReturnMenu}>
                <Home className="w-4 h-4 shrink-0" />
                <span>Main Menu</span>
              </TactileButton>
            </div>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-rose-500 to-rose-700 text-white border-t border-rose-300/70 shadow-[0_3px_0_#881337] flex items-center justify-center mb-2.5 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h2 className="text-lg font-extrabold text-slate-900 leading-tight">Delivery Expired</h2>
            <p className="text-xs text-slate-500 mb-4">
              The pizza cooled down before reaching the customer
            </p>

            <div className="flex flex-col gap-2 w-full">
              <TactileButton variant="crimson" size="md" fullWidth onClick={onPickNextOrder}>
                <Store className="w-4 h-4 shrink-0" />
                <span>Pick New Order at Shop</span>
              </TactileButton>

              <TactileButton variant="porcelain" size="md" fullWidth onClick={onReturnMenu}>
                <Home className="w-4 h-4 shrink-0" />
                <span>Main Menu</span>
              </TactileButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
