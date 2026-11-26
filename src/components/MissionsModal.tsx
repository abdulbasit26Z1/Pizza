import React from 'react';
import { Mission } from '../types';
import { TactileButton } from './TactileButton';
import { X, Award, CheckCircle2, CircleDollarSign, CalendarCheck2, Sparkles } from 'lucide-react';

interface MissionsModalProps {
  missions: Mission[];
  cash: number;
  hasUnclaimedDailyCheckIn: boolean;
  onClaimReward: (missionId: string) => void;
  onClaimAllRewards: () => void;
  onOpenDailyCheckIn: () => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  missions,
  cash,
  hasUnclaimedDailyCheckIn,
  onClaimReward,
  onClaimAllRewards,
  onOpenDailyCheckIn,
  onClose
}) => {
  const readyMissions = missions.filter((m) => !m.completed && m.currentCount >= m.targetCount);
  const totalReadyCash = readyMissions.reduce((sum, m) => sum + m.reward, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/75 overflow-hidden select-none">
      <div className="relative w-full max-w-xl bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-2xl flex flex-col gap-2.5 text-slate-800 overflow-hidden max-h-[94dvh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 rounded-xl border-t border-amber-200/80 shadow-[0_2px_0_#92400e] shrink-0">
              <Award className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight truncate">
                Missions &amp; Daily Rewards
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-500 truncate">
                {readyMissions.length > 0
                  ? `${readyMissions.length} mission reward ready (+$${totalReadyCash})`
                  : 'Deliveries, street coins, radar & fleet goals'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200 tabular-nums">
              <CircleDollarSign className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-display text-xs sm:text-sm font-bold text-emerald-700">${cash}</span>
            </div>

            <TactileButton
              variant="porcelain"
              size="icon"
              onClick={onClose}
              className="!min-h-[38px] !min-w-[38px]"
              aria-label="Close"
            >
              <X className="w-4 h-4 text-slate-700" />
            </TactileButton>
          </div>
        </div>

        {/* Action Strip: Daily Check-In + Claim All Ready Missions */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <TactileButton
            variant={hasUnclaimedDailyCheckIn ? 'emerald' : 'porcelain'}
            size="sm"
            onClick={onOpenDailyCheckIn}
            className="!min-h-[38px]"
          >
            <CalendarCheck2 className="w-4 h-4 shrink-0" />
            <span>{hasUnclaimedDailyCheckIn ? 'Daily Check-In Ready!' : 'Daily Check-In'}</span>
          </TactileButton>

          {readyMissions.length > 0 && (
            <TactileButton
              variant="amber"
              size="sm"
              onClick={onClaimAllRewards}
              className="!min-h-[38px] tabular-nums"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Claim All (+${totalReadyCash})</span>
            </TactileButton>
          )}
        </div>

        {/* 6 Missions Compact Grid: Zero UI Scroll */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 overflow-hidden">
          {missions.map((m) => {
            const isReady = m.currentCount >= m.targetCount && !m.completed;
            const pct = Math.min(100, (m.currentCount / m.targetCount) * 100);

            return (
              <div
                key={m.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 shadow-sm ${
                  isReady
                    ? 'bg-amber-50/70 border-amber-300'
                    : m.completed
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <h3 className="text-xs font-extrabold text-slate-900 leading-tight truncate">
                      {m.title}
                    </h3>
                    <span className="font-display text-[11px] font-bold text-emerald-700 shrink-0 tabular-nums">
                      +${m.reward}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate">{m.description}</p>

                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          m.completed ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-display text-[10px] font-bold text-slate-600 shrink-0 tabular-nums">
                      {Math.min(m.currentCount, m.targetCount)}/{m.targetCount}
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  {m.completed ? (
                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2 py-1.5 rounded-lg border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Claimed</span>
                    </span>
                  ) : isReady ? (
                    <TactileButton
                      variant="amber"
                      size="sm"
                      onClick={() => onClaimReward(m.id)}
                      className="!min-h-[38px] !px-2.5 !text-xs"
                    >
                      Claim
                    </TactileButton>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-500 px-2 py-1">
                      In Progress
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
