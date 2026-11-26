import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { HUD, DriveControlKey } from './components/HUD';
import { MainMenu } from './components/MainMenu';
import { PizzaShopScreen } from './components/PizzaShopScreen';
import { GarageShopModal } from './components/GarageShopModal';
import { GasStationModal } from './components/GasStationModal';
import { MissionsModal } from './components/MissionsModal';
import { SettingsModal } from './components/SettingsModal';
import { PauseMenu } from './components/PauseMenu';
import { GameOverModal } from './components/GameOverModal';
import { CityMapModal } from './components/CityMapModal';
import { CheatCodeModal } from './components/CheatCodeModal';
import { DailyCheckInModal } from './components/DailyCheckInModal';

import { ThreeEngine, GameEngineState } from './game/threeEngine';
import {
  Vehicle,
  PizzaOrder,
  PlayerStats,
  GameStateMode,
  ShopUpgrades,
  SteeringMode,
  VehicleCustomization,
  GameSettings
} from './types';
import {
  INITIAL_VEHICLES,
  SAMPLE_ORDERS,
  DEFAULT_SHOP_UPGRADES,
  DEFAULT_GAME_SETTINGS,
  DAILY_CHECKIN_REWARDS,
  getLocalDateKey,
  getYesterdayDateKey,
  buildMissionsFromStats,
  loadPlayerStats,
  savePlayerStats
} from './lib/storage';
import { soundManager } from './lib/audio';

const KNOWN_CHEATS = ['PIZZACASH', 'ALLCARS', 'TURBONITRO', 'FREEPASS', 'ROCKETCAR', 'ALLMAX'];

export default function App() {
  const [mode, setMode] = useState<GameStateMode>('MENU');
  const [shopReturnMode, setShopReturnMode] = useState<'MENU' | 'DRIVING'>('MENU');
  const [playerStats, setPlayerStats] = useState<PlayerStats>(loadPlayerStats);
  const [activeOrder, setActiveOrder] = useState<PizzaOrder | null>(null);
  const [deliveryTimeRemaining, setDeliveryTimeRemaining] = useState<number>(0);
  const [earnedCash, setEarnedCash] = useState<number>(0);
  const [tipBonus, setTipBonus] = useState<number>(0);
  const [timeTakenSec, setTimeTakenSec] = useState<number>(0);
  const [roadToast, setRoadToast] = useState<string | null>(null);

  const [isMuted, setIsMuted] = useState<boolean>(soundManager.getMuted());
  const [rocketCheatActive, setRocketCheatActive] = useState<boolean>(false);

  // Modal open states
  const [isGarageOpen, setIsGarageOpen] = useState(false);
  const [isGasStationOpen, setIsGasStationOpen] = useState(false);
  const [isMissionsOpen, setIsMissionsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isCheatsOpen, setIsCheatsOpen] = useState(false);
  const [isDailyCheckInOpen, setIsDailyCheckInOpen] = useState(false);

  // Engine state from ThreeEngine
  const [engineState, setEngineState] = useState<GameEngineState | null>(null);
  const engineRef = useRef<ThreeEngine | null>(null);
  const timerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cheatKeyBufferRef = useRef<string>('');
  const rocketCheatRef = useRef<boolean>(false);
  rocketCheatRef.current = rocketCheatActive;

  const showToast = useCallback((msg: string) => {
    setRoadToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setRoadToast(null);
    }, 2400);
  }, []);

  const triggerHaptic = useCallback(
    (ms: number) => {
      if (playerStats.settings?.hapticsEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(ms);
        } catch {
          // ignore
        }
      }
    },
    [playerStats.settings?.hapticsEnabled]
  );

  // Save stats on change
  useEffect(() => {
    savePlayerStats(playerStats);
  }, [playerStats]);

  // Sync audio mixer volumes in real time
  useEffect(() => {
    const s = playerStats.settings || DEFAULT_GAME_SETTINGS;
    soundManager.setVolumes(s.masterVolume, s.sfxVolume, s.musicVolume, s.ambienceVolume);
  }, [
    playerStats.settings?.masterVolume,
    playerStats.settings?.sfxVolume,
    playerStats.settings?.musicVolume,
    playerStats.settings?.ambienceVolume
  ]);

  // Derived persistent missions & daily check-in status
  const missions = useMemo(() => buildMissionsFromStats(playerStats), [playerStats]);
  const readyMissionCount = useMemo(
    () => missions.filter((m) => !m.completed && m.currentCount >= m.targetCount).length,
    [missions]
  );
  const hasUnclaimedDailyCheckIn =
    playerStats.lastDailyCheckInDate !== getLocalDateKey();

  const selectedVehicle =
    INITIAL_VEHICLES.find((v) => v.id === playerStats.selectedVehicleId) || INITIAL_VEHICLES[0];

  const thermalBagBonusSec = (playerStats.shopUpgrades.thermalBagLevel - 1) * 15;
  const ovenBonusCash = (playerStats.shopUpgrades.ovenLevel - 1) * 15;
  const tireWearMultiplier = Math.max(
    0.3,
    1 - (playerStats.shopUpgrades.suspensionLevel - 1) * 0.2
  );
  const nitroCapacityMultiplier = 1 + (playerStats.shopUpgrades.nitroLevel - 1) * 0.25;

  const openShopFrom = useCallback((from: 'MENU' | 'DRIVING') => {
    soundManager.playDoorChime();
    engineRef.current?.resetInputs();
    setShopReturnMode(from);
    setMode('SHOP');
  }, []);

  const handleToggleGameMode = useCallback(() => {
    soundManager.playClick();
    setPlayerStats((prev) => {
      const nextMode = prev.gameMode === 'ranked' ? 'free' : 'ranked';
      if (nextMode === 'free') {
        showToast('Switched to Free Mode: Unlimited Money & All Vehicles Unlocked!');
        return {
          ...prev,
          gameMode: 'free',
          cash: 999999,
          unlockedVehicleIds: INITIAL_VEHICLES.map((v) => v.id)
        };
      } else {
        showToast('Switched to Ranked Mode: Career Progression Active');
        return {
          ...prev,
          gameMode: 'ranked'
        };
      }
    });
  }, [showToast]);

  const handleApplyCheatCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const code = rawCode.trim().toUpperCase();
      if (code === 'PIZZACASH') {
        soundManager.playUnlockVehicle();
        setPlayerStats((prev) => ({ ...prev, cash: prev.cash + 5000 }));
        showToast('+$5,000 Cash Granted!');
        return { ok: true, message: 'PIZZACASH active: +$5,000 added to wallet!' };
      }
      if (code === 'ALLCARS') {
        soundManager.playUnlockVehicle();
        setPlayerStats((prev) => ({
          ...prev,
          unlockedVehicleIds: INITIAL_VEHICLES.map((v) => v.id)
        }));
        showToast('All 22 Vehicles Unlocked!');
        return { ok: true, message: 'ALLCARS active: All 22 dealership vehicles unlocked!' };
      }
      if (code === 'TURBONITRO') {
        soundManager.playPowerupPickup();
        setPlayerStats((prev) => ({
          ...prev,
          vehicleFuel: selectedVehicle.fuelCapacity,
          tireConditionPercent: 100
        }));
        engineRef.current?.setFuelAndTires(selectedVehicle.fuelCapacity, 100);
        showToast('Fuel & Tires Restored to 100%!');
        return { ok: true, message: 'TURBONITRO active: Tank, tires & nitro refilled!' };
      }
      if (code === 'FREEPASS') {
        soundManager.playSuccess();
        setDeliveryTimeRemaining((prev) => (prev > 0 ? prev + 60 : 60));
        showToast('+60s Bonus Delivery Time!');
        return { ok: true, message: 'FREEPASS active: +60 seconds added to timer!' };
      }
      if (code === 'ROCKETCAR') {
        soundManager.playNitroBoost();
        const nextState = !rocketCheatRef.current;
        setRocketCheatActive(nextState);
        engineRef.current?.setSpeedCheatMultiplier(nextState ? 1.45 : 1.0);
        showToast(nextState ? 'Rocket Speed 1.45x Active!' : 'Normal Speed Restored');
        return {
          ok: true,
          message: nextState
            ? 'ROCKETCAR active: 1.45x top speed & acceleration!'
            : 'ROCKETCAR disabled: normal speed restored.'
        };
      }
      if (code === 'ALLMAX') {
        soundManager.playUnlockVehicle();
        setPlayerStats((prev) => ({
          ...prev,
          shopUpgrades: {
            thermalBagLevel: 4,
            ovenLevel: 4,
            suspensionLevel: 4,
            nitroLevel: 4
          }
        }));
        showToast('All Shop Upgrades Maxed!');
        return { ok: true, message: 'ALLMAX active: All 4 Pizza Express upgrades maxed!' };
      }
      soundManager.playFail();
      return { ok: false, message: `Unknown sequence "${code}".` };
    },
    [selectedVehicle.fuelCapacity, showToast]
  );

  // Global keyboard shortcuts ('E' Shop, 'M' Map, 'Escape' Back/Pause, + hidden Cheat typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingInField =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (!isTypingInField && /^[a-zA-Z]$/.test(e.key)) {
        const nextBuf = (cheatKeyBufferRef.current + e.key.toUpperCase()).slice(-24);
        cheatKeyBufferRef.current = nextBuf;
        const matched = KNOWN_CHEATS.find((c) => nextBuf.endsWith(c));
        if (matched) {
          cheatKeyBufferRef.current = '';
          handleApplyCheatCode(matched);
          return;
        }
      }

      if (isTypingInField) return;

      if ((e.key === 'e' || e.key === 'E') && mode === 'DRIVING' && engineState?.isNearPizzaShop) {
        openShopFrom('DRIVING');
      }
      if ((e.key === 'm' || e.key === 'M') && mode === 'DRIVING' && !isCheatsOpen) {
        soundManager.playClick();
        engineRef.current?.resetInputs();
        setIsMapOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        if (isCheatsOpen) {
          setIsCheatsOpen(false);
        } else if (isMapOpen) {
          setIsMapOpen(false);
        } else if (isDailyCheckInOpen) {
          setIsDailyCheckInOpen(false);
        } else if (isSettingsOpen) {
          setIsSettingsOpen(false);
        } else if (isGarageOpen) {
          setIsGarageOpen(false);
        } else if (isGasStationOpen) {
          setIsGasStationOpen(false);
        } else if (isMissionsOpen) {
          setIsMissionsOpen(false);
        } else if (mode === 'DRIVING') {
          setMode('PAUSED');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    mode,
    engineState?.isNearPizzaShop,
    isCheatsOpen,
    isMapOpen,
    isDailyCheckInOpen,
    isSettingsOpen,
    isGarageOpen,
    isGasStationOpen,
    isMissionsOpen,
    openShopFrom,
    handleApplyCheatCode
  ]);

  const handleDeliveryFailed = useCallback(() => {
    soundManager.playFail();
    setPlayerStats((prev) => ({
      ...prev,
      deliveriesFailed: prev.deliveriesFailed + 1,
      deliveryStreak: 0
    }));
    setMode('GAME_OVER');
  }, []);

  const isDrivingPaused =
    mode !== 'DRIVING' ||
    isGasStationOpen ||
    isGarageOpen ||
    isMissionsOpen ||
    isSettingsOpen ||
    isMapOpen ||
    isCheatsOpen ||
    isDailyCheckInOpen;

  // Delivery Timer Countdown while DRIVING and unpaused
  useEffect(() => {
    if (!isDrivingPaused && activeOrder && deliveryTimeRemaining > 0) {
      timerRef.current = window.setInterval(() => {
        setDeliveryTimeRemaining((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            handleDeliveryFailed();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isDrivingPaused, activeOrder, deliveryTimeRemaining, handleDeliveryFailed]);

  const handleStartDrive = () => {
    soundManager.playStartEngine();
    if (!activeOrder) {
      const firstOrder = SAMPLE_ORDERS[0];
      setActiveOrder(firstOrder);
      setDeliveryTimeRemaining(firstOrder.timeLimitSec + thermalBagBonusSec);
    }
    setMode('DRIVING');
  };

  const handleAcceptOrder = (order: PizzaOrder) => {
    soundManager.playOvenReady();
    const isNewOrder = activeOrder?.id !== order.id;
    setActiveOrder(order);
    if (isNewOrder || deliveryTimeRemaining <= 0) {
      setDeliveryTimeRemaining(order.timeLimitSec + thermalBagBonusSec);
      engineRef.current?.placeAtShopPickupBay(order.shopId);
    }
    setMode('DRIVING');
    showToast('Exit car at shop counter to pick up hot pizza boxes!');
  };

  const handleUpgradeShop = (key: keyof ShopUpgrades, cost: number) => {
    if (playerStats.cash >= cost && playerStats.shopUpgrades[key] < 4) {
      soundManager.playSuccess();
      setPlayerStats((prev) => ({
        ...prev,
        cash: prev.cash - cost,
        shopUpgrades: {
          ...prev.shopUpgrades,
          [key]: prev.shopUpgrades[key] + 1
        }
      }));
    }
  };

  const handleDeliverSuccess = () => {
    if (!activeOrder) return;
    soundManager.playSuccess();
    triggerHaptic(35);

    const maxTime = activeOrder.timeLimitSec + thermalBagBonusSec;
    const elapsed = Math.max(1, maxTime - deliveryTimeRemaining);
    const basePayout = activeOrder.payout + ovenBonusCash;
    const speedTip = Math.max(10, Math.round((deliveryTimeRemaining / maxTime) * 35));
    const streakBonus = playerStats.deliveryStreak * 8;
    const bonus = speedTip + streakBonus;
    const total = basePayout + bonus;

    setTimeTakenSec(elapsed);
    setEarnedCash(basePayout);
    setTipBonus(bonus);

    setPlayerStats((prev) => ({
      ...prev,
      cash: prev.cash + total,
      deliveriesCompleted: prev.deliveriesCompleted + 1,
      totalTipsEarned: prev.totalTipsEarned + bonus,
      deliveryStreak: prev.deliveryStreak + 1,
      vehicleFuel: engineState?.fuel ?? prev.vehicleFuel,
      tireConditionPercent: engineState?.tireHealth ?? prev.tireConditionPercent
    }));

    setMode('MISSION_COMPLETE');
  };

  const handleCollectItem = useCallback(
    (kind: 'coin' | 'nitro' | 'repair' | 'fuel', bonusCash: number) => {
      triggerHaptic(14);
      if (kind === 'coin') {
        showToast(`+$${bonusCash} Street Coin`);
        setPlayerStats((prev) => ({
          ...prev,
          cash: prev.cash + bonusCash,
          coinsCollected: prev.coinsCollected + 1
        }));
      } else if (kind === 'nitro') {
        showToast('+40% Nitro Tank');
      } else if (kind === 'repair') {
        showToast('+25% Tire Repair');
      } else if (kind === 'fuel') {
        showToast('+15L Fuel Can');
      }
    },
    [showToast, triggerHaptic]
  );

  const handleSpeedTrapHit = useCallback(
    (bonusCash: number) => {
      triggerHaptic(20);
      showToast(`+$${bonusCash} Speed Radar Bonus!`);
      setPlayerStats((prev) => ({
        ...prev,
        cash: prev.cash + bonusCash,
        speedTrapsHit: prev.speedTrapsHit + 1
      }));
    },
    [showToast, triggerHaptic]
  );

  const handleSelectVehicle = (vehicleId: string) => {
    soundManager.playClick();
    const targetVeh = INITIAL_VEHICLES.find((v) => v.id === vehicleId);
    setPlayerStats((prev) => ({
      ...prev,
      selectedVehicleId: vehicleId,
      vehicleFuel: targetVeh ? targetVeh.fuelCapacity : prev.vehicleFuel
    }));
  };

  const handleUnlockVehicle = (vehicle: Vehicle) => {
    if (playerStats.cash >= vehicle.price) {
      soundManager.playUnlockVehicle();
      triggerHaptic(30);
      setPlayerStats((prev) => ({
        ...prev,
        cash: prev.cash - vehicle.price,
        unlockedVehicleIds: prev.unlockedVehicleIds.includes(vehicle.id)
          ? prev.unlockedVehicleIds
          : [...prev.unlockedVehicleIds, vehicle.id],
        selectedVehicleId: vehicle.id,
        vehicleFuel: vehicle.fuelCapacity
      }));
    }
  };

  const handleUpdateCustomization = useCallback(
    (vehicleId: string, custom: VehicleCustomization) => {
      setPlayerStats((prev) => ({
        ...prev,
        vehicleCustomizations: {
          ...(prev.vehicleCustomizations || {}),
          [vehicleId]: custom
        }
      }));
    },
    []
  );

  const handleChangeSteeringMode = useCallback((nextMode: SteeringMode) => {
    setPlayerStats((prev) => ({
      ...prev,
      steeringMode: nextMode
    }));
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    setPlayerStats((prev) => ({
      ...prev,
      settings: {
        ...(prev.settings || DEFAULT_GAME_SETTINGS),
        ...partial
      }
    }));
  }, []);

  const handleToggleExitCar = () => {
    if (!engineRef.current) return;
    const res = engineRef.current.toggleExitEnterVehicle();
    triggerHaptic(16);
    if (res.tooFarMeters !== undefined) {
      showToast(`Car is ${res.tooFarMeters}m away — walk closer to enter!`);
    } else if (res.onFoot) {
      showToast('On Foot: Pick up or deliver pizza boxes!');
    } else {
      showToast('Inside Vehicle · Press F anytime to step out');
    }
  };

  const handlePickupOrDropBox = () => {
    if (!engineRef.current) return;
    const res = engineRef.current.pickupOrDropOrderBox();
    if (res.action === 'picked') {
      triggerHaptic(22);
      showToast('Picked up hot pizza boxes! Get back in car (F)');
    } else if (res.action === 'dropped') {
      triggerHaptic(30);
    }
  };

  const handleRefuel = () => {
    const currentFuel = engineState?.fuel ?? playerStats.vehicleFuel;
    const cost = Math.round((selectedVehicle.fuelCapacity - currentFuel) * 0.8);
    if (playerStats.cash >= cost) {
      soundManager.playRefuel();
      setPlayerStats((prev) => ({
        ...prev,
        cash: prev.cash - cost,
        vehicleFuel: selectedVehicle.fuelCapacity
      }));
      if (engineRef.current) {
        engineRef.current.setFuelAndTires(
          selectedVehicle.fuelCapacity,
          engineState?.tireHealth ?? playerStats.tireConditionPercent
        );
      }
    }
  };

  const handleRepairTires = () => {
    const currentTires = engineState?.tireHealth ?? playerStats.tireConditionPercent;
    const cost = Math.round((100 - currentTires) * 0.6);
    if (playerStats.cash >= cost) {
      soundManager.playRepair();
      setPlayerStats((prev) => ({
        ...prev,
        cash: prev.cash - cost,
        tireConditionPercent: 100
      }));
      if (engineRef.current) {
        engineRef.current.setFuelAndTires(
          engineState?.fuel ?? playerStats.vehicleFuel,
          100
        );
      }
    }
  };

  const handleClaimMissionReward = (missionId: string) => {
    const mission = missions.find((m) => m.id === missionId);
    if (mission && !mission.completed && mission.currentCount >= mission.targetCount) {
      soundManager.playSuccess();
      triggerHaptic(25);
      setPlayerStats((prev) => ({
        ...prev,
        cash: prev.cash + mission.reward,
        claimedMissionIds: prev.claimedMissionIds.includes(missionId)
          ? prev.claimedMissionIds
          : [...prev.claimedMissionIds, missionId]
      }));
      showToast(`Claimed Mission: +$${mission.reward}`);
    }
  };

  const handleClaimAllRewards = () => {
    const ready = missions.filter((m) => !m.completed && m.currentCount >= m.targetCount);
    if (ready.length === 0) return;
    soundManager.playUnlockVehicle();
    triggerHaptic(35);
    const totalCash = ready.reduce((sum, m) => sum + m.reward, 0);
    const ids = ready.map((m) => m.id);
    setPlayerStats((prev) => ({
      ...prev,
      cash: prev.cash + totalCash,
      claimedMissionIds: Array.from(new Set([...(prev.claimedMissionIds || []), ...ids]))
    }));
    showToast(`Claimed ${ready.length} Missions: +$${totalCash}`);
  };

  const handleClaimDailyCheckIn = () => {
    const todayKey = getLocalDateKey();
    if (playerStats.lastDailyCheckInDate === todayKey) return;
    const yesterdayKey = getYesterdayDateKey();
    const nextStreak =
      playerStats.lastDailyCheckInDate === yesterdayKey
        ? playerStats.dailyCheckInStreak + 1
        : 1;
    const rewardEntry = DAILY_CHECKIN_REWARDS[(nextStreak - 1) % DAILY_CHECKIN_REWARDS.length];
    soundManager.playUnlockVehicle();
    triggerHaptic(35);
    setPlayerStats((prev) => ({
      ...prev,
      cash: prev.cash + rewardEntry.cash,
      lastDailyCheckInDate: todayKey,
      dailyCheckInStreak: nextStreak,
      totalCheckIns: prev.totalCheckIns + 1
    }));
    showToast(`Daily Check-In Day ${rewardEntry.day}: +$${rewardEntry.cash}!`);
  };

  const handleControlChange = useCallback((control: DriveControlKey, active: boolean) => {
    if (engineRef.current) {
      engineRef.current.inputs[control] = active;
    }
  }, []);

  const handleAnalogSteer = useCallback((steer: number) => {
    if (engineRef.current) {
      engineRef.current.inputs.analogSteer = steer;
    }
  }, []);

  const handleCycleCamera = () => {
    engineRef.current?.cycleCameraMode();
  };

  const handleHonkHorn = () => {
    engineRef.current?.honkHorn();
  };

  const handleToggleLights = () => {
    engineRef.current?.toggleHeadlights();
  };

  const handleToggleMute = () => {
    const muted = soundManager.toggleMute();
    setIsMuted(muted);
  };

  const handleResetProgress = () => {
    const freshStats: PlayerStats = {
      cash: 250,
      deliveriesCompleted: 0,
      deliveriesFailed: 0,
      totalTipsEarned: 0,
      deliveryStreak: 0,
      coinsCollected: 0,
      speedTrapsHit: 0,
      selectedVehicleId: 'sedan_standard',
      unlockedVehicleIds: ['sedan_standard'],
      vehicleFuel: 60,
      tireConditionPercent: 100,
      unlockedRecipes: ['Pepperoni Feast Large'],
      shopUpgrades: { ...DEFAULT_SHOP_UPGRADES },
      steeringMode: 'buttons',
      lastDailyCheckInDate: null,
      dailyCheckInStreak: 0,
      totalCheckIns: 0,
      claimedMissionIds: [],
      vehicleCustomizations: {},
      settings: { ...DEFAULT_GAME_SETTINGS },
      gameMode: 'ranked'
    };
    setPlayerStats(freshStats);
    setRocketCheatActive(false);
    engineRef.current?.setSpeedCheatMultiplier(1.0);
    setActiveOrder(null);
    savePlayerStats(freshStats);
    setIsSettingsOpen(false);
  };

  const has3DWorldMounted =
    mode === 'DRIVING' ||
    mode === 'PAUSED' ||
    mode === 'GAME_OVER' ||
    mode === 'MISSION_COMPLETE' ||
    (mode === 'SHOP' && shopReturnMode === 'DRIVING');

  return (
    <div className="relative w-full h-[100dvh] fixed inset-0 overflow-hidden bg-slate-50 font-sans select-none text-slate-900">
      {/* 3D Game Canvas */}
      {has3DWorldMounted && (
        <GameCanvas
          activeVehicle={selectedVehicle}
          vehicleCustomization={playerStats.vehicleCustomizations?.[selectedVehicle.id]}
          settings={playerStats.settings || DEFAULT_GAME_SETTINGS}
          activeOrder={activeOrder}
          fuel={playerStats.vehicleFuel}
          tireCondition={playerStats.tireConditionPercent}
          tireWearMultiplier={tireWearMultiplier}
          nitroCapacityMultiplier={nitroCapacityMultiplier}
          isDrivingPaused={isDrivingPaused}
          onStateUpdate={setEngineState}
          onDeliverComplete={handleDeliverSuccess}
          onCollectItem={handleCollectItem}
          onSpeedTrapHit={handleSpeedTrapHit}
          engineRef={engineRef}
        />
      )}

      {/* Main Menu Screen */}
      {mode === 'MENU' && (
        <MainMenu
          playerStats={playerStats}
          selectedVehicle={selectedVehicle}
          hasUnclaimedDailyCheckIn={hasUnclaimedDailyCheckIn}
          readyMissionCount={readyMissionCount}
          onStartDrive={handleStartDrive}
          onOpenGarage={() => {
            soundManager.playClick();
            setIsGarageOpen(true);
          }}
          onOpenPizzaShop={() => openShopFrom('MENU')}
          onOpenGasStation={() => {
            soundManager.playClick();
            setIsGasStationOpen(true);
          }}
          onOpenMissions={() => {
            soundManager.playClick();
            setIsMissionsOpen(true);
          }}
          onOpenDailyCheckIn={() => {
            soundManager.playClick();
            setIsDailyCheckInOpen(true);
          }}
          onOpenSettings={() => {
            soundManager.playClick();
            setIsSettingsOpen(true);
          }}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onToggleGameMode={handleToggleGameMode}
        />
      )}

      {/* Dedicated Pizza Express Network UI */}
      {mode === 'SHOP' && (
        <PizzaShopScreen
          playerStats={playerStats}
          activeOrder={activeOrder}
          hasActiveSession={shopReturnMode === 'DRIVING'}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onAcceptOrder={handleAcceptOrder}
          onUpgradeShop={handleUpgradeShop}
          onBack={() => {
            soundManager.playClick();
            setMode(shopReturnMode);
          }}
        />
      )}

      {/* In-Game HUD Overlay */}
      {mode === 'DRIVING' && (
        <>
          <HUD
            engineState={engineState}
            activeOrder={activeOrder}
            deliveryTimeRemaining={deliveryTimeRemaining}
            playerStats={playerStats}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onPause={() => setMode('PAUSED')}
            onOpenPizzaShop={() => openShopFrom('DRIVING')}
            onOpenGasStation={() => {
              soundManager.playClick();
              setIsGasStationOpen(true);
            }}
            onOpenCityMap={() => {
              soundManager.playClick();
              engineRef.current?.resetInputs();
              setIsMapOpen(true);
            }}
            onToggleExitCar={handleToggleExitCar}
            onPickupOrDropBox={handlePickupOrDropBox}
            onCycleCamera={handleCycleCamera}
            onHonkHorn={handleHonkHorn}
            onToggleLights={handleToggleLights}
            onChangeSteeringMode={handleChangeSteeringMode}
            onSecretUnlockCheats={() => {
              soundManager.playUnlockVehicle();
              setIsCheatsOpen(true);
            }}
            onControlChange={handleControlChange}
            onAnalogSteer={handleAnalogSteer}
          />

          {roadToast && (
            <div className="pointer-events-none fixed top-24 sm:top-20 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 text-white text-xs sm:text-sm font-extrabold px-4 py-2 rounded-xl border border-slate-700 shadow-lg whitespace-nowrap">
              {roadToast}
            </div>
          )}
        </>
      )}

      {/* Pause Menu Overlay */}
      {mode === 'PAUSED' && (
        <PauseMenu
          onResume={() => setMode('DRIVING')}
          onOpenShop={() => openShopFrom('DRIVING')}
          onOpenGarage={() => {
            soundManager.playClick();
            setIsGarageOpen(true);
          }}
          onRestartMission={() => {
            if (activeOrder) {
              setDeliveryTimeRemaining(activeOrder.timeLimitSec + thermalBagBonusSec);
              engineRef.current?.placeAtShopPickupBay(activeOrder.shopId);
            }
            setMode('DRIVING');
          }}
          onReturnToMenu={() => setMode('MENU')}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Mission Complete / Failed Overlay */}
      {(mode === 'MISSION_COMPLETE' || mode === 'GAME_OVER') && (
        <GameOverModal
          isSuccess={mode === 'MISSION_COMPLETE'}
          activeOrder={activeOrder}
          timeTakenSec={timeTakenSec}
          earnedCash={earnedCash}
          tipBonus={tipBonus}
          deliveryStreak={playerStats.deliveryStreak}
          onPickNextOrder={() => {
            soundManager.playClick();
            setActiveOrder(null);
            setShopReturnMode('DRIVING');
            setMode('SHOP');
          }}
          onReturnMenu={() => {
            setActiveOrder(null);
            setMode('MENU');
          }}
        />
      )}

      {/* Fullscreen Interactive City GPS Map */}
      {isMapOpen && (
        <CityMapModal
          engineState={engineState}
          activeOrder={activeOrder}
          onSetWaypoint={(wp) => {
            soundManager.playClick();
            engineRef.current?.setCustomWaypoint(wp);
            if (wp) showToast(`GPS Pin Set: ${wp.label}`);
          }}
          onClose={() => setIsMapOpen(false)}
        />
      )}

      {/* Supporting Modals */}
      {isGarageOpen && (
        <GarageShopModal
          playerStats={playerStats}
          onSelectVehicle={handleSelectVehicle}
          onUnlockVehicle={handleUnlockVehicle}
          onUpdateCustomization={handleUpdateCustomization}
          onClose={() => setIsGarageOpen(false)}
        />
      )}

      {isGasStationOpen && (
        <GasStationModal
          playerStats={playerStats}
          selectedVehicle={selectedVehicle}
          currentFuel={engineState?.fuel ?? playerStats.vehicleFuel}
          tireCondition={engineState?.tireHealth ?? playerStats.tireConditionPercent}
          onRefuel={handleRefuel}
          onRepairTires={handleRepairTires}
          onClose={() => setIsGasStationOpen(false)}
        />
      )}

      {isMissionsOpen && (
        <MissionsModal
          missions={missions}
          cash={playerStats.cash}
          hasUnclaimedDailyCheckIn={hasUnclaimedDailyCheckIn}
          onClaimReward={handleClaimMissionReward}
          onClaimAllRewards={handleClaimAllRewards}
          onOpenDailyCheckIn={() => {
            soundManager.playClick();
            setIsMissionsOpen(false);
            setIsDailyCheckInOpen(true);
          }}
          onClose={() => setIsMissionsOpen(false)}
        />
      )}

      {isDailyCheckInOpen && (
        <DailyCheckInModal
          playerStats={playerStats}
          onClaimDaily={handleClaimDailyCheckIn}
          onClose={() => setIsDailyCheckInOpen(false)}
        />
      )}

      {isSettingsOpen && (
        <SettingsModal
          isMuted={isMuted}
          steeringMode={playerStats.steeringMode}
          settings={playerStats.settings || DEFAULT_GAME_SETTINGS}
          onChangeSteeringMode={handleChangeSteeringMode}
          onUpdateSettings={handleUpdateSettings}
          onToggleMute={handleToggleMute}
          onResetProgress={handleResetProgress}
          onSecretUnlockCheats={() => {
            soundManager.playUnlockVehicle();
            setIsCheatsOpen(true);
          }}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {isCheatsOpen && (
        <CheatCodeModal
          onApplyCode={handleApplyCheatCode}
          onClose={() => setIsCheatsOpen(false)}
        />
      )}
    </div>
  );
}
