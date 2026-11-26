import React, { useState } from 'react';
import { PizzaOrder, PlayerStats, ShopUpgrades } from '../types';
import { SAMPLE_ORDERS, PIZZA_SHOP_BRANCHES } from '../lib/storage';
import { TactileButton } from './TactileButton';
import {
  ArrowLeft,
  Store,
  Clock,
  MapPin,
  Navigation,
  Flame,
  Wrench,
  Volume2,
  VolumeX,
  Check,
  Car
} from 'lucide-react';

interface PizzaShopScreenProps {
  playerStats: PlayerStats;
  activeOrder: PizzaOrder | null;
  hasActiveSession: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onAcceptOrder: (order: PizzaOrder) => void;
  onUpgradeShop: (key: keyof ShopUpgrades, cost: number) => void;
  onBack: () => void;
}

export const PizzaShopScreen: React.FC<PizzaShopScreenProps> = ({
  playerStats,
  activeOrder,
  hasActiveSession,
  isMuted,
  onToggleMute,
  onAcceptOrder,
  onUpgradeShop,
  onBack
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'upgrades'>('orders');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    activeOrder?.id || SAMPLE_ORDERS[0].id
  );

  const selectedOrder =
    SAMPLE_ORDERS.find((o) => o.id === selectedOrderId) || SAMPLE_ORDERS[0];

  const selectedBranch =
    PIZZA_SHOP_BRANCHES.find((b) => b.id === selectedOrder.shopId) || PIZZA_SHOP_BRANCHES[0];

  const { thermalBagLevel, ovenLevel, suspensionLevel, nitroLevel } = playerStats.shopUpgrades;
  const bonusSeconds = (thermalBagLevel - 1) * 15;
  const bonusPayout = (ovenLevel - 1) * 15;

  const adjustedTime = selectedOrder.timeLimitSec + bonusSeconds;
  const adjustedPayout = selectedOrder.payout + bonusPayout;
  const isCurrentActive = activeOrder?.id === selectedOrder.id;

  const upgradeItems: {
    key: keyof ShopUpgrades;
    title: string;
    effect: string;
    level: number;
    maxLevel: number;
    cost: number;
  }[] = [
    {
      key: 'thermalBagLevel',
      title: 'Thermal Hot-Bag',
      effect: '+15s delivery timer per level',
      level: thermalBagLevel,
      maxLevel: 4,
      cost: thermalBagLevel * 120
    },
    {
      key: 'ovenLevel',
      title: 'Wood-Fired Oven',
      effect: '+$15 order payout per level',
      level: ovenLevel,
      maxLevel: 4,
      cost: ovenLevel * 160
    },
    {
      key: 'suspensionLevel',
      title: 'Cart Tire & Rack',
      effect: '20% less tire wear per level',
      level: suspensionLevel,
      maxLevel: 4,
      cost: suspensionLevel * 140
    },
    {
      key: 'nitroLevel',
      title: 'Nitro Boost System',
      effect: '+25% boost tank duration per level',
      level: nitroLevel,
      maxLevel: 4,
      cost: nitroLevel * 150
    }
  ];

  return (
    <div className="fixed inset-0 z-40 w-full h-[100dvh] bg-slate-100 text-slate-900 flex flex-col overflow-hidden select-none">
      {/* Top Shop Bar */}
      <header className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between gap-2 border-b border-slate-200 bg-white shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <TactileButton
            variant="porcelain"
            size="sm"
            onClick={onBack}
            className="!min-h-[40px] !px-3"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{hasActiveSession ? 'Road' : 'Menu'}</span>
          </TactileButton>

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-red-500 to-red-700 border-t border-red-300/60 shadow-[0_2px_0_#991b1b] text-white flex items-center justify-center shrink-0">
              <Store className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="leading-tight min-w-0">
              <h1 className="text-sm sm:text-lg font-extrabold text-slate-900 truncate">
                Pizza Express Network
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate hidden sm:block">
                4 City Branches · Kitchen & Cart Upgrades
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="font-display px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs sm:text-sm font-bold text-emerald-700 tabular-nums whitespace-nowrap">
            ${playerStats.cash}
          </div>
          <TactileButton
            variant={isMuted ? 'rose' : 'sky'}
            size="icon"
            onClick={onToggleMute}
            className="!min-h-[40px] !min-w-[40px]"
            aria-label={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </TactileButton>
        </div>
      </header>

      {/* Main Shop Content Body: Zero UI Scroll */}
      <main className="w-full max-w-6xl mx-auto flex-1 min-h-0 p-2 sm:p-5 flex flex-col gap-2 sm:gap-3 overflow-hidden">
        {/* Segmented Control Tabs + Quick Shop Stats */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 p-1 bg-slate-200 rounded-2xl border border-slate-300 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex-1 sm:flex-initial min-h-[40px] px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'orders'
                  ? 'bg-gradient-to-b from-red-500 to-red-700 text-white border-t border-red-300/60 shadow-[0_3px_0_#991b1b]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span>Pickup Orders (8)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('upgrades')}
              className={`flex-1 sm:flex-initial min-h-[40px] px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'upgrades'
                  ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 border-t border-amber-200/80 shadow-[0_3px_0_#92400e]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wrench className="w-4 h-4 shrink-0" />
              <span>Shop Upgrades (4)</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-600 tabular-nums">
            <span>Completed: {playerStats.deliveriesCompleted}</span>
            <span aria-hidden="true">·</span>
            <span>Oven Bonus: +${bonusPayout}</span>
            <span aria-hidden="true">·</span>
            <span>Timer Bonus: +{bonusSeconds}s</span>
          </div>
        </div>

        {/* TAB 1: ORDER PICKUP COUNTER (4 Branches, 8 Orders) */}
        {activeTab === 'orders' && (
          <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 gap-2 sm:gap-3 overflow-hidden pb-0.5">
            {/* 8-Order Selector Grid: 2x4 compact tactile buttons */}
            <div className="md:col-span-7 grid grid-cols-2 gap-1.5 sm:gap-2 min-h-0 overflow-hidden content-start">
              {SAMPLE_ORDERS.map((order) => {
                const isSelected = order.id === selectedOrder.id;
                const isLoaded = activeOrder?.id === order.id;
                const branch =
                  PIZZA_SHOP_BRANCHES.find((b) => b.id === order.shopId) || PIZZA_SHOP_BRANCHES[0];

                return (
                  <button
                    type="button"
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className={`w-full text-left px-2 py-1.5 sm:px-3.5 sm:py-2.5 rounded-xl flex items-center justify-between gap-1.5 min-h-[46px] transition-[transform,box-shadow] duration-100 touch-manipulation ${
                      isSelected
                        ? 'bg-gradient-to-b from-red-50 to-white border-2 border-red-600 shadow-[0_3px_0_#dc2626] active:translate-y-[2px]'
                        : 'bg-gradient-to-b from-white to-slate-50 border border-slate-300 border-t-white shadow-[0_3px_0_#cbd5e1] active:translate-y-[2px]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: branch.accentColor }}
                        />
                        <span className="text-[11px] sm:text-xs font-extrabold text-slate-900 truncate">
                          {order.pizzaType}
                        </span>
                        {isLoaded && (
                          <span className="text-[9px] font-bold text-amber-700 shrink-0">
                            · Active
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                        {branch.name}
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-display text-xs sm:text-sm font-bold text-emerald-700">
                        ${order.payout + bonusPayout}
                      </div>
                      <div className="text-[9px] sm:text-[10px] text-slate-500">
                        {order.timeLimitSec + bonusSeconds}s
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Ticket & Pick Up Action Panel */}
            <div className="md:col-span-5 bg-white border border-slate-200 rounded-2xl p-3 sm:p-5 flex flex-col justify-between gap-2 shrink-0 md:shrink shadow-sm">
              <div className="space-y-1.5 sm:space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className="text-[11px] font-bold flex items-center gap-1"
                      style={{ color: selectedBranch.accentColor }}
                    >
                      <Store className="w-3 h-3 shrink-0" />
                      <span className="truncate">{selectedBranch.name}</span>
                    </div>
                    <h2 className="text-sm sm:text-xl font-extrabold text-slate-900 leading-snug truncate">
                      {selectedOrder.pizzaType}
                    </h2>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="font-display text-lg sm:text-2xl font-bold text-emerald-700">
                      ${adjustedPayout}
                    </div>
                    <div className="text-[10px] text-slate-500">+ Speed Tip</div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-1.5 sm:pt-2 space-y-1 sm:space-y-1.5 text-xs sm:text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Customer</span>
                    <span className="font-bold text-slate-900 truncate">
                      {selectedOrder.customerName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-sky-600" />
                      <span>Drop-off</span>
                    </span>
                    <span className="font-bold text-slate-900 truncate">
                      {selectedOrder.address}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 tabular-nums">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Time Limit</span>
                    </span>
                    <span className="font-bold text-amber-700">
                      {adjustedTime} seconds
                    </span>
                  </div>
                </div>
              </div>

              <TactileButton
                variant="crimson"
                size="lg"
                fullWidth
                onClick={() => onAcceptOrder(selectedOrder)}
                className="!min-h-[46px] !py-2 !text-xs sm:!text-sm"
              >
                {isCurrentActive ? (
                  <>
                    <Car className="w-4 h-4 shrink-0" />
                    <span>Resume Active Delivery</span>
                  </>
                ) : (
                  <>
                    <Navigation className="w-4 h-4 shrink-0" />
                    <span>Pick Up at {selectedBranch.name.split(' ')[0]} & Drive</span>
                  </>
                )}
              </TactileButton>
            </div>
          </div>
        )}

        {/* TAB 2: SHOP & CART UPGRADES (4 Cards Fit Without Scroll) */}
        {activeTab === 'upgrades' && (
          <div className="flex-1 min-h-0 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 content-start overflow-hidden pb-1">
            {upgradeItems.map((item) => {
              const isMax = item.level >= item.maxLevel;
              const canAfford = playerStats.cash >= item.cost;

              return (
                <div
                  key={item.key}
                  className="bg-white border border-slate-200 rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between gap-2 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-tight truncate">
                        {item.title}
                      </h3>
                      <span className="font-display text-[11px] font-bold text-slate-500 tabular-nums shrink-0">
                        Lv {item.level}/{item.maxLevel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{item.effect}</p>

                    <div className="w-full h-1.5 sm:h-2 bg-slate-100 rounded-full overflow-hidden mt-2">
                      <div
                        className="h-full bg-red-600 rounded-full transition-all"
                        style={{ width: `${(item.level / item.maxLevel) * 100}%` }}
                      />
                    </div>
                  </div>

                  {isMax ? (
                    <div className="w-full min-h-[42px] py-2 px-3 bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Max Level</span>
                    </div>
                  ) : (
                    <TactileButton
                      variant={canAfford ? 'crimson' : 'porcelain'}
                      size="sm"
                      fullWidth
                      disabled={!canAfford}
                      onClick={() => onUpgradeShop(item.key, item.cost)}
                      className="tabular-nums !min-h-[42px]"
                    >
                      Upgrade · ${item.cost}
                    </TactileButton>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
