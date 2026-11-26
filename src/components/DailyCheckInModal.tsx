import React from 'react';
import { DAILY_CHECKIN_REWARDS, getLocalDateKey } from '../lib/storage';
import { PlayerStats } from '../types';
import { TactileButton } from './TactileButton';
import { X, CalendarCheck2, CheckCircle2, CircleDollarSign, Sparkles } from 'lucide-react';

interface DailyCheckInModalProps {
  playerStats: PlayerStats;
  onClaimDaily: () => void;
  onClose: () => void;
}

export const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({
  playerStats,
  onClaimDaily,
  onClose
}) => {
  const todayKey = getLocalDateKey();
  const alreadyClaimedToday = playerStats.lastDailyCheckInDate === todayKey;
  const activeDayIndex = alreadyClaimedToday
    ? Math.max(0, ((playerStats.dailyCheckInStreak - 1) % 7 + 7) % 7)
    : playerStats.dailyCheckInStreak % 7;

  const todayReward = DAILY_CHECKIN_REWARDS[activeDayIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/75 overflow-hidden select-none">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-2xl flex flex-col gap-3 text-slate-800 overflow-hidden max-h-[94dvh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 bg-gradient-to-b from-emerald-500 to-emerald-700 text-white rounded-xl border-t border-emerald-300/70 shadow-[0_2px_0_#065f46] shrink-0">
              <CalendarCheck2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight truncate">
                Daily Courier Check-In
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-500 truncate tabular-nums">
                Current Streak: {playerStats.dailyCheckInStreak} Day
                {playerStats.dailyCheckInStreak === 1 ? '' : 's'} · Total Claims:{' '}
                {playerStats.totalCheckIns}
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
              className="!min-h-[38px] !min-w-[38px]"
              aria-label="Close Daily Check-In"
            >
              <X className="w-4 h-4 text-slate-700" />
            </TactileButton>
          </div>
        </div>

        {/* 7-Day Escalating Reward Track */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 overflow-hidden">
          {DAILY_CHECKIN_REWARDS.map((item, idx) => {
            const isPastClaimed = alreadyClaimedToday
              ? idx <= activeDayIndex
              : idx < activeDayIndex;
            const isTodayClaimable = !alreadyClaimedToday && idx === activeDayIndex;
            const isDay7 = idx === 6;

            return (
              <div
                key={item.day}
                className={`${isDay7 ? 'col-span-2 sm:col-span-2' : ''} p-2.5 rounded-2xl border flex flex-col justify-between gap-1.5 transition-all ${
                  isTodayClaimable
                    ? 'bg-gradient-to-b from-amber-50 to-amber-100 border-amber-400 shadow-sm ring-2 ring-amber-400/50'
                    : isPastClaimed
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[11px] font-extrabold ${
                      isTodayClaimable
                        ? 'text-amber-800'
                        : isPastClaimed
                        ? 'text-emerald-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {item.label}
                  </span>
                  {isPastClaimed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : isTodayClaimable ? (
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  ) : null}
                </div>

                <div className="font-display text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                  +${item.cash}
                </div>

                <div className="text-[10px] font-semibold text-slate-500 truncate">
                  {isPastClaimed ? 'Claimed' : isTodayClaimable ? 'Ready Today!' : item.bonusNote}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Claim Action */}
        <div className="pt-1 shrink-0">
          {!alreadyClaimedToday ? (
            <TactileButton
              variant="emerald"
              size="lg"
              fullWidth
              onClick={onClaimDaily}
              className="!min-h-[46px]"
            >
              <CalendarCheck2 className="w-5 h-5 shrink-0" />
              <span>Claim {todayReward.label} Bonus (+${todayReward.cash})</span>
            </TactileButton>
          ) : (
            <div className="w-full min-h-[44px] py-2 bg-emerald-50 text-emerald-800 font-extrabold rounded-xl border border-emerald-200 flex items-center justify-center gap-2 text-xs sm:text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Today&apos;s Check-In Claimed · Come back tomorrow!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
