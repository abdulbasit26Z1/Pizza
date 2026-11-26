import React, { useState } from 'react';
import {
  Vehicle,
  PlayerStats,
  VehicleCustomization,
  BonnetStyle,
  TrunkStyle,
  BumperStyle,
  RoofStyle
} from '../types';
import {
  INITIAL_VEHICLES,
  DEFAULT_VEHICLE_CUSTOMIZATION,
  PAINT_SWATCHES,
  SEAT_SWATCHES
} from '../lib/storage';
import { VehiclePreview3D } from './VehiclePreview3D';
import { TactileButton } from './TactileButton';
import { soundManager } from '../lib/audio';
import {
  ArrowLeft,
  Check,
  CircleDollarSign,
  Zap,
  Gauge,
  Fuel,
  Compass,
  ChevronLeft,
  ChevronRight,
  Paintbrush,
  RotateCcw,
  Info
} from 'lucide-react';

interface GarageShopModalProps {
  playerStats: PlayerStats;
  onSelectVehicle: (vehicleId: string) => void;
  onUnlockVehicle: (vehicle: Vehicle) => void;
  onUpdateCustomization: (vehicleId: string, custom: VehicleCustomization) => void;
  onClose: () => void;
}

const VEHICLE_DETAILS: Record<string, { tagline: string; highlight: string }> = {
  sedan_standard: {
    tagline: 'Nimble Starter City Cruiser',
    highlight: 'Balanced city handling, compact turning circle, and roof pizza rack.'
  },
  pizza_scooter: {
    tagline: 'Agile 3-Wheel Express Trike',
    highlight: 'Fastest cornering turn rate (94%) to weave effortlessly through dense avenues.'
  },
  delivery_van: {
    tagline: 'Commercial Express Cargo Van',
    highlight: '90L long-range tank and full Pizza Express livery for marathon shifts.'
  },
  hatch_rally: {
    tagline: 'Turbocharged Street Rally Hatch',
    highlight: 'Quad rally fog lamps, roof wing, and snappy urban acceleration.'
  },
  sports_coupe: {
    tagline: 'Twin-Turbo Street Coupe',
    highlight: '158 km/h top speed, sharp cornering grip, and carbon GT wing.'
  },
  pickup_truck: {
    tagline: 'Heavy Utility Flatbed 4x4',
    highlight: '95L endurance tank with chrome rollbar cargo bed carrier.'
  },
  heavy_suv: {
    tagline: 'All-Terrain Heavy Utility SUV',
    highlight: 'Massive 105L fuel capacity, roof expedition rails, and high durability.'
  },
  muscle_v8: {
    tagline: 'Supercharged V8 Street Legend',
    highlight: 'Roaring low-end V8 blower exhaust and 172 km/h boulevard velocity.'
  },
  hyper_runner: {
    tagline: 'Flagship Hyper GT Courier',
    highlight: 'Blistering 192 km/h speed & 97% launch acceleration for maximum tips.'
  },
  volt_concept: {
    tagline: 'Apex Electric Aero Concept',
    highlight: '210 km/h top speed, 100% instant torque launch & 98% precision grip.'
  },
  cabrio_roadster: {
    tagline: 'Open-Top Spider Touring Roadster',
    highlight: 'Sleek curved body lines, open cockpit wind deflector & agile 91% grip.'
  },
  city_taxi_pro: {
    tagline: 'Metro Express Yellow Cab',
    highlight: '72L commercial tank and tight city-street turning maneuverability.'
  },
  police_interceptor: {
    tagline: 'High-Output Interceptor Unit',
    highlight: '168 km/h pursuit velocity with reinforced suspension & twin blower.'
  },
  street_limo: {
    tagline: 'Executive Stretch Limousine',
    highlight: '110L endurance fuel tank and unmistakable VIP presence on every avenue.'
  },
  turbo_drift_jdm: {
    tagline: 'Twin-Turbo Street Drift GT-R',
    highlight: '94% precision grip, carbon aero wing & 178 km/h boulevard speed.'
  },
  cyber_buggy: {
    tagline: 'Tubular Baja Courier 4x4',
    highlight: 'High-clearance curved roll cage built to hop curbs and shortcuts.'
  },
  fire_chief_rig: {
    tagline: 'Blaze Rescue Crew Utility',
    highlight: '100L heavy-duty fuel tank and rugged flatbed pizza rack.'
  },
  luxury_grand_tourer: {
    tagline: 'Aurelia Open Grand Tourer',
    highlight: '186 km/h effortless grand-touring speed with sculpted body curves.'
  },
  vintage_classic: {
    tagline: '1968 Milano Pizza Classic',
    highlight: 'Timeless curved retro fenders built for charming neighborhood deliveries.'
  },
  hyper_lmp: {
    tagline: 'Le Mans Aero Prototype',
    highlight: '218 km/h prototype top speed with 99% razor-sharp downforce cornering.'
  },
  monsoon_atv: {
    tagline: 'Turbo Street Hopper Quad',
    highlight: '96% ultra-nimble agility for tight alleys and crowded intersections.'
  },
  apex_formula: {
    tagline: 'Open-Wheel Carbon Street Racer',
    highlight: '230 km/h top speed, 100% acceleration & 100% GP handling.'
  }
};

export const GarageShopModal: React.FC<GarageShopModalProps> = ({
  playerStats,
  onSelectVehicle,
  onUnlockVehicle,
  onUpdateCustomization,
  onClose
}) => {
  const initialIndex = Math.max(
    0,
    INITIAL_VEHICLES.findIndex((v) => v.id === playerStats.selectedVehicleId)
  );
  const [currentIndex, setCurrentIndex] = useState<number>(initialIndex);
  const [viewMode, setViewMode] = useState<'showroom' | 'customize' | 'details'>('showroom');

  const vehicle = INITIAL_VEHICLES[currentIndex];
  const equippedVehicle =
    INITIAL_VEHICLES.find((v) => v.id === playerStats.selectedVehicleId) || INITIAL_VEHICLES[0];

  const isUnlocked = playerStats.unlockedVehicleIds.includes(vehicle.id);
  const isSelected = playerStats.selectedVehicleId === vehicle.id;
  const canAfford = playerStats.cash >= vehicle.price;
  const currentCustomization: VehicleCustomization = {
    ...DEFAULT_VEHICLE_CUSTOMIZATION,
    paintColor: vehicle.color,
    ...(playerStats.vehicleCustomizations?.[vehicle.id] || {})
  };
  const details = VEHICLE_DETAILS[vehicle.id] || {
    tagline: 'City Delivery Vehicle',
    highlight: 'Equipped with interior insulated Pizza Express carrier.'
  };

  const handlePrev = () => {
    soundManager.playClick();
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : INITIAL_VEHICLES.length - 1));
  };

  const handleNext = () => {
    soundManager.playClick();
    setCurrentIndex((prev) => (prev < INITIAL_VEHICLES.length - 1 ? prev + 1 : 0));
  };

  const renderDelta = (val: number, base: number, unit: string) => {
    if (isSelected) return null;
    const diff = val - base;
    if (diff === 0) return null;
    return (
      <span className={`text-[10px] font-bold ${diff > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
        ({diff > 0 ? `+${diff}` : diff}
        {unit})
      </span>
    );
  };

  // 1. Customize View Screen
  if (viewMode === 'customize') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-slate-100 text-slate-900 flex flex-col overflow-hidden select-none">
        <header className="flex items-center justify-between px-4 py-2 sm:py-3 bg-transparent shrink-0">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setViewMode('showroom');
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-sm flex items-center justify-center text-slate-800 transition-all touch-manipulation"
            aria-label="Back to Showroom"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <h1 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
            Customize {vehicle.name}
          </h1>

          <div className="font-display px-3 py-1.5 bg-emerald-600 rounded-xl text-white text-xs font-bold tabular-nums">
            ${playerStats.cash}
          </div>
        </header>

        <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto p-2 sm:p-4 flex flex-col md:flex-row gap-3 overflow-hidden">
          <section className="flex-1 min-w-0 min-h-[240px] md:min-h-0 h-full relative bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <VehiclePreview3D
              vehicle={vehicle}
              customization={currentCustomization}
              interactive
              className="w-full h-full min-h-[240px]"
            />
          </section>

          <section className="w-full md:w-[360px] shrink-0 h-full flex flex-col justify-between bg-white border border-slate-200 rounded-3xl p-3 sm:p-4 shadow-sm gap-3 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5">
              {/* Paint & Seat Swatches */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wide">
                      Body Paint
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onUpdateCustomization(vehicle.id, {
                          ...DEFAULT_VEHICLE_CUSTOMIZATION,
                          paintColor: vehicle.color
                        });
                      }}
                      className="text-[10px] font-bold text-sky-700 hover:underline flex items-center gap-0.5"
                    >
                      <RotateCcw className="w-2.5 h-2.5" /> Reset
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PAINT_SWATCHES.map((sw) => {
                      const active =
                        (currentCustomization.paintColor || vehicle.color).toLowerCase() ===
                        sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.name}
                          onClick={() => {
                            soundManager.playClick();
                            onUpdateCustomization(vehicle.id, {
                              ...currentCustomization,
                              paintColor: sw.hex
                            });
                          }}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            active
                              ? 'border-sky-600 scale-110 ring-2 ring-sky-300'
                              : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                          aria-label={`Paint ${sw.name}`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wide block mb-1">
                    Cabin Seats
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SEAT_SWATCHES.map((sw) => {
                      const active =
                        currentCustomization.seatColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.name}
                          onClick={() => {
                            soundManager.playClick();
                            onUpdateCustomization(vehicle.id, {
                              ...currentCustomization,
                              seatColor: sw.hex
                            });
                          }}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            active
                              ? 'border-amber-500 scale-110 ring-2 ring-amber-300'
                              : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                          aria-label={`Seat ${sw.name}`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bonnet, Trunk, Bumper & Roof Modular Kits */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold text-slate-700 block mb-1">Bonnet</span>
                  <div className="grid grid-cols-2 gap-1">
                    {(['stock', 'vented', 'blower', 'carbon'] as BonnetStyle[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          onUpdateCustomization(vehicle.id, {
                            ...currentCustomization,
                            bonnetStyle: st
                          });
                        }}
                        className={`py-1 px-1.5 rounded-lg text-[10px] font-bold capitalize border ${
                          currentCustomization.bonnetStyle === st
                            ? 'bg-sky-600 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-extrabold text-slate-700 block mb-1">Trunk</span>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['stock', 'Stock'],
                        ['ducktail', 'Ducktail'],
                        ['gt_wing', 'GT Wing'],
                        ['luggage', 'Touring']
                      ] as [TrunkStyle, string][]
                    ).map(([st, lbl]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          onUpdateCustomization(vehicle.id, {
                            ...currentCustomization,
                            trunkStyle: st
                          });
                        }}
                        className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border ${
                          currentCustomization.trunkStyle === st
                            ? 'bg-sky-600 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-extrabold text-slate-700 block mb-1">Bumper</span>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['stock', 'Stock'],
                        ['sport', 'Aero'],
                        ['offroad', 'Bullbar'],
                        ['chrome', 'Chrome']
                      ] as [BumperStyle, string][]
                    ).map(([st, lbl]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          onUpdateCustomization(vehicle.id, {
                            ...currentCustomization,
                            bumperStyle: st
                          });
                        }}
                        className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border ${
                          currentCustomization.bumperStyle === st
                            ? 'bg-sky-600 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-extrabold text-slate-700 block mb-1">Roof</span>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['stock', 'Stock'],
                        ['sunroof', 'Glass'],
                        ['scoop', 'Scoop'],
                        ['rack', 'Rack']
                      ] as [RoofStyle, string][]
                    ).map(([st, lbl]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          onUpdateCustomization(vehicle.id, {
                            ...currentCustomization,
                            roofStyle: st
                          });
                        }}
                        className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border ${
                          currentCustomization.roofStyle === st
                            ? 'bg-sky-600 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <TactileButton
              variant="sky"
              size="sm"
              fullWidth
              onClick={() => {
                soundManager.playClick();
                setViewMode('showroom');
              }}
              className="!min-h-[40px] shrink-0"
            >
              <span>Save &amp; Return</span>
            </TactileButton>
          </section>
        </main>
      </div>
    );
  }

  // 2. Details View Screen
  if (viewMode === 'details') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-slate-100 text-slate-900 flex flex-col overflow-hidden select-none">
        <header className="flex items-center justify-between px-4 py-2 sm:py-3 bg-transparent shrink-0">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setViewMode('showroom');
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-sm flex items-center justify-center text-slate-800 transition-all touch-manipulation"
            aria-label="Back to Garage"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <h1 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
            {vehicle.name} · Details &amp; Specs
          </h1>

          <div className="font-display px-3 py-1.5 bg-emerald-600 rounded-xl text-white text-xs font-bold tabular-nums">
            ${playerStats.cash}
          </div>
        </header>

        <main className="flex-1 min-h-0 w-full max-w-3xl mx-auto p-3 sm:p-5 flex flex-col justify-between bg-white border border-slate-200 rounded-3xl shadow-sm gap-3 m-auto overflow-hidden">
          <div className="flex flex-col gap-2 shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-xl font-extrabold text-slate-900 leading-tight">
                  {vehicle.name}
                </h2>
                <p className="text-xs font-semibold text-sky-700">{details.tagline}</p>
              </div>
              <span className="font-display text-base font-black text-emerald-700 tabular-nums">
                {isSelected ? 'Equipped' : isUnlocked ? 'Owned' : `$${vehicle.price}`}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-snug">
              {details.highlight}
            </p>
          </div>

          {/* 4-Stat Comparison Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200 tabular-nums shrink-0">
            <div className="flex flex-col bg-white p-2.5 rounded-xl border border-slate-200">
              <span className="text-[10px] sm:text-xs text-slate-500 flex items-center gap-1 font-semibold">
                <Gauge className="w-3.5 h-3.5 text-sky-600" /> Top Speed
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-display text-sm sm:text-lg font-bold text-slate-900">
                  {vehicle.topSpeed}
                </span>
                <span className="text-[10px] text-slate-500">km/h</span>
                {renderDelta(vehicle.topSpeed, equippedVehicle.topSpeed, '')}
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full"
                  style={{ width: `${Math.min(100, (vehicle.topSpeed / 230) * 100)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col bg-white p-2.5 rounded-xl border border-slate-200">
              <span className="text-[10px] sm:text-xs text-slate-500 flex items-center gap-1 font-semibold">
                <Zap className="w-3.5 h-3.5 text-emerald-600" /> Accel
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-display text-sm sm:text-lg font-bold text-slate-900">
                  {vehicle.acceleration}%
                </span>
                {renderDelta(vehicle.acceleration, equippedVehicle.acceleration, '%')}
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${vehicle.acceleration}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col bg-white p-2.5 rounded-xl border border-slate-200">
              <span className="text-[10px] sm:text-xs text-slate-500 flex items-center gap-1 font-semibold">
                <Compass className="w-3.5 h-3.5 text-indigo-600" /> Grip
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-display text-sm sm:text-lg font-bold text-slate-900">
                  {vehicle.handling}%
                </span>
                {renderDelta(vehicle.handling, equippedVehicle.handling, '%')}
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full"
                  style={{ width: `${vehicle.handling}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col bg-white p-2.5 rounded-xl border border-slate-200">
              <span className="text-[10px] sm:text-xs text-slate-500 flex items-center gap-1 font-semibold">
                <Fuel className="w-3.5 h-3.5 text-amber-600" /> Tank
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-display text-sm sm:text-lg font-bold text-slate-900">
                  {vehicle.fuelCapacity}L
                </span>
                {renderDelta(vehicle.fuelCapacity, equippedVehicle.fuelCapacity, 'L')}
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${Math.min(100, (vehicle.fuelCapacity / 110) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Action buttons on Details Screen */}
          <div className="flex items-center gap-2 shrink-0">
            <TactileButton
              variant="porcelain"
              size="md"
              onClick={() => {
                soundManager.playClick();
                setViewMode('customize');
              }}
              className="!min-h-[44px] flex-1"
            >
              <Paintbrush className="w-4 h-4 shrink-0 text-sky-600" />
              <span>Customize</span>
            </TactileButton>

            {isSelected ? (
              <div className="flex-1 min-h-[44px] py-2 bg-sky-100 text-sky-900 font-extrabold rounded-xl border border-sky-300 flex items-center justify-center gap-2 text-xs sm:text-sm">
                <Check className="w-4 h-4 text-sky-700" />
                <span>Equipped</span>
              </div>
            ) : isUnlocked ? (
              <TactileButton
                variant="sky"
                size="md"
                onClick={() => onSelectVehicle(vehicle.id)}
                className="!min-h-[44px] flex-1"
              >
                <span>Equip</span>
              </TactileButton>
            ) : (
              <TactileButton
                variant="emerald"
                size="md"
                disabled={!canAfford}
                onClick={() => onUnlockVehicle(vehicle)}
                className="!min-h-[44px] flex-1 tabular-nums"
              >
                <CircleDollarSign className="w-4 h-4 shrink-0" />
                <span>Buy (${vehicle.price})</span>
              </TactileButton>
            )}
          </div>
        </main>
      </div>
    );
  }

  // 3. Main Showroom View Screen (Guaranteed Sizing, Side-by-Side in Landscape)
  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-slate-100 text-slate-900 flex flex-col overflow-hidden select-none">
      {/* Top Header */}
      <header className="flex items-center justify-between px-4 py-2 sm:py-3 bg-transparent shrink-0 h-14">
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-sm flex items-center justify-center text-slate-800 transition-all touch-manipulation"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
          Garage &amp; Dealership
        </h1>

        <div className="font-display px-3 py-1.5 bg-emerald-600 rounded-xl text-white text-xs font-bold tabular-nums">
          ${playerStats.cash}
        </div>
      </header>

      {/* Main Showroom Body - Guaranteed Sizing, No Scroll */}
      <main className="w-full max-w-7xl mx-auto px-2 sm:px-4 pb-2 sm:pb-4 flex-1 min-h-0 flex flex-col md:flex-row gap-3 overflow-hidden">
        {/* Left Stage: 3D Turntable with explicit height/min-height */}
        <section className="flex-1 min-w-0 min-h-[260px] md:min-h-0 h-full relative bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <VehiclePreview3D
            vehicle={vehicle}
            customization={currentCustomization}
            interactive
            className="w-full h-full min-h-[260px]"
          />

          <TactileButton
            variant="porcelain"
            size="icon"
            onClick={handlePrev}
            className="!absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 !min-h-[40px] !min-w-[40px]"
            aria-label="Previous Vehicle"
          >
            <ChevronLeft className="w-5 h-5 text-slate-800" />
          </TactileButton>

          <TactileButton
            variant="porcelain"
            size="icon"
            onClick={handleNext}
            className="!absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 !min-h-[40px] !min-w-[40px]"
            aria-label="Next Vehicle"
          >
            <ChevronRight className="w-5 h-5 text-slate-800" />
          </TactileButton>

          <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3 sm:left-3 bg-white/95 px-2.5 py-1 rounded-xl border border-slate-200 shadow-sm flex items-center gap-1.5 text-[11px]">
            <span className="font-bold capitalize text-sky-700">{vehicle.type}</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="text-slate-500 font-semibold tabular-nums">
              {currentIndex + 1}/{INITIAL_VEHICLES.length}
            </span>
          </div>
        </section>

        {/* Right Info Column - Compact, No Scroll */}
        <section className="w-full md:w-[320px] shrink-0 h-full flex flex-col justify-between bg-white border border-slate-200 rounded-3xl p-3.5 sm:p-4 shadow-sm gap-2.5 overflow-y-auto">
          <div className="flex flex-col gap-1">
            <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 leading-tight truncate">
              {vehicle.name}
            </h2>
            <p className="text-[11px] font-semibold text-sky-700 truncate">
              {details.tagline}
            </p>
          </div>

          <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-2xl border border-slate-200 tabular-nums">
            <span className="text-xs font-bold text-slate-600">Price / Status</span>
            <span className="font-display text-sm font-extrabold text-emerald-700">
              {isSelected ? 'Equipped' : isUnlocked ? 'Owned' : `$${vehicle.price}`}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <TactileButton
              variant="porcelain"
              size="sm"
              fullWidth
              onClick={() => {
                soundManager.playClick();
                setViewMode('details');
              }}
              className="!min-h-[40px]"
            >
              <Info className="w-4 h-4 shrink-0 text-sky-600" />
              <span>View Specs &amp; Details</span>
            </TactileButton>

            <TactileButton
              variant="porcelain"
              size="sm"
              fullWidth
              onClick={() => {
                soundManager.playClick();
                setViewMode('customize');
              }}
              className="!min-h-[40px]"
            >
              <Paintbrush className="w-4 h-4 shrink-0 text-sky-600" />
              <span>Customize Car</span>
            </TactileButton>
          </div>

          {/* Primary Action Button */}
          {isSelected ? (
            <div className="w-full min-h-[42px] py-2 bg-sky-100 text-sky-900 font-extrabold rounded-xl border border-sky-300 flex items-center justify-center gap-2 text-xs shrink-0">
              <Check className="w-4 h-4 text-sky-700" />
              <span>Currently Equipped</span>
            </div>
          ) : isUnlocked ? (
            <TactileButton
              variant="sky"
              size="sm"
              fullWidth
              onClick={() => onSelectVehicle(vehicle.id)}
              className="!min-h-[42px] shrink-0"
            >
              <span>Equip {vehicle.name}</span>
            </TactileButton>
          ) : (
            <TactileButton
              variant="emerald"
              size="sm"
              fullWidth
              disabled={!canAfford}
              onClick={() => onUnlockVehicle(vehicle)}
              className="!min-h-[42px] tabular-nums shrink-0"
            >
              <CircleDollarSign className="w-4 h-4 shrink-0" />
              <span>Buy &amp; Equip (${vehicle.price})</span>
            </TactileButton>
          )}
        </section>
      </main>
    </div>
  );
};
