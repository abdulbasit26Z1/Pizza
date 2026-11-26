import { Vehicle, PlayerStats, PizzaOrder, Mission, PizzaShopBranch } from '../types';

export const PIZZA_SHOP_BRANCHES: PizzaShopBranch[] = [
  {
    id: 'shop_central',
    name: 'Pizza Express Central',
    district: 'Grand Avenue West',
    accentColor: '#dc2626',
    pickupPos: { x: -42, z: -9 }
  },
  {
    id: 'shop_napoli',
    name: 'Napoli Wood-Fired',
    district: 'Downtown East Plaza',
    accentColor: '#ea580c',
    pickupPos: { x: 126, z: 75 }
  },
  {
    id: 'shop_roma',
    name: 'Roma Slice & Grill',
    district: 'Westside Boulevard',
    accentColor: '#16a34a',
    pickupPos: { x: -126, z: 75 }
  },
  {
    id: 'shop_metro',
    name: 'Metro Crust Express',
    district: 'Uptown North Crossing',
    accentColor: '#0284c7',
    pickupPos: { x: 42, z: -93 }
  }
];

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'sedan_standard',
    name: 'City Express Sedan',
    price: 0,
    unlocked: true,
    topSpeed: 115,
    acceleration: 70,
    handling: 76,
    fuelCapacity: 60,
    color: '#0284c7',
    secondaryColor: '#f8fafc',
    type: 'sedan'
  },
  {
    id: 'pizza_scooter',
    name: 'Vespa Express Trike',
    price: 250,
    unlocked: false,
    topSpeed: 108,
    acceleration: 82,
    handling: 94,
    fuelCapacity: 40,
    color: '#e11d48',
    secondaryColor: '#fef3c7',
    type: 'scooter'
  },
  {
    id: 'delivery_van',
    name: 'Cargo Master Van',
    price: 450,
    unlocked: false,
    topSpeed: 104,
    acceleration: 64,
    handling: 65,
    fuelCapacity: 90,
    color: '#f59e0b',
    secondaryColor: '#1e293b',
    type: 'van'
  },
  {
    id: 'hatch_rally',
    name: 'Turbo Rally Hatch',
    price: 680,
    unlocked: false,
    topSpeed: 138,
    acceleration: 84,
    handling: 90,
    fuelCapacity: 55,
    color: '#2563eb',
    secondaryColor: '#facc15',
    type: 'hatchback'
  },
  {
    id: 'sports_coupe',
    name: 'Apex Sports Coupe',
    price: 900,
    unlocked: false,
    topSpeed: 158,
    acceleration: 88,
    handling: 88,
    fuelCapacity: 52,
    color: '#ef4444',
    secondaryColor: '#0f172a',
    type: 'sports'
  },
  {
    id: 'pickup_truck',
    name: 'Ranchero Utility 4x4',
    price: 1150,
    unlocked: false,
    topSpeed: 126,
    acceleration: 74,
    handling: 72,
    fuelCapacity: 95,
    color: '#ea580c',
    secondaryColor: '#1e293b',
    type: 'pickup'
  },
  {
    id: 'heavy_suv',
    name: 'Titan Heavy Duty SUV',
    price: 1400,
    unlocked: false,
    topSpeed: 134,
    acceleration: 76,
    handling: 73,
    fuelCapacity: 105,
    color: '#10b981',
    secondaryColor: '#0f172a',
    type: 'suv'
  },
  {
    id: 'muscle_v8',
    name: 'Interceptor V8 Muscle',
    price: 1850,
    unlocked: false,
    topSpeed: 172,
    acceleration: 92,
    handling: 80,
    fuelCapacity: 68,
    color: '#1e293b',
    secondaryColor: '#f59e0b',
    type: 'muscle'
  },
  {
    id: 'hyper_runner',
    name: 'Venom Hyper GT',
    price: 2500,
    unlocked: false,
    topSpeed: 192,
    acceleration: 97,
    handling: 95,
    fuelCapacity: 48,
    color: '#8b5cf6',
    secondaryColor: '#f1f5f9',
    type: 'supercar'
  },
  {
    id: 'volt_concept',
    name: 'Volt Aero Concept EV',
    price: 3400,
    unlocked: false,
    topSpeed: 210,
    acceleration: 100,
    handling: 98,
    fuelCapacity: 85,
    color: '#06b6d4',
    secondaryColor: '#0f172a',
    type: 'supercar'
  },
  {
    id: 'cabrio_roadster',
    name: 'Sunburst Spider Roadster',
    price: 1050,
    unlocked: false,
    topSpeed: 152,
    acceleration: 86,
    handling: 91,
    fuelCapacity: 54,
    color: '#f59e0b',
    secondaryColor: '#78350f',
    type: 'convertible'
  },
  {
    id: 'city_taxi_pro',
    name: 'Metro Yellow Cab Pro',
    price: 520,
    unlocked: false,
    topSpeed: 122,
    acceleration: 74,
    handling: 82,
    fuelCapacity: 72,
    color: '#facc15',
    secondaryColor: '#0f172a',
    type: 'sedan'
  },
  {
    id: 'police_interceptor',
    name: 'Pursuit Interceptor V8',
    price: 1650,
    unlocked: false,
    topSpeed: 168,
    acceleration: 91,
    handling: 89,
    fuelCapacity: 76,
    color: '#0f172a',
    secondaryColor: '#f8fafc',
    type: 'muscle'
  },
  {
    id: 'street_limo',
    name: 'Midnight VIP Limousine',
    price: 2200,
    unlocked: false,
    topSpeed: 144,
    acceleration: 72,
    handling: 68,
    fuelCapacity: 110,
    color: '#18181b',
    secondaryColor: '#e2e8f0',
    type: 'limo'
  },
  {
    id: 'turbo_drift_jdm',
    name: 'Skyline Drift GT-R',
    price: 1950,
    unlocked: false,
    topSpeed: 178,
    acceleration: 94,
    handling: 94,
    fuelCapacity: 58,
    color: '#2563eb',
    secondaryColor: '#e2e8f0',
    type: 'sports'
  },
  {
    id: 'cyber_buggy',
    name: 'Baja Dune Courier 4x4',
    price: 1300,
    unlocked: false,
    topSpeed: 140,
    acceleration: 85,
    handling: 92,
    fuelCapacity: 78,
    color: '#84cc16',
    secondaryColor: '#1e293b',
    type: 'buggy'
  },
  {
    id: 'fire_chief_rig',
    name: 'Blaze Rescue Crew 4x4',
    price: 1750,
    unlocked: false,
    topSpeed: 138,
    acceleration: 79,
    handling: 76,
    fuelCapacity: 100,
    color: '#dc2626',
    secondaryColor: '#f8fafc',
    type: 'pickup'
  },
  {
    id: 'luxury_grand_tourer',
    name: 'Aurelia Grand Tourer',
    price: 2800,
    unlocked: false,
    topSpeed: 186,
    acceleration: 95,
    handling: 93,
    fuelCapacity: 66,
    color: '#be185d',
    secondaryColor: '#fef3c7',
    type: 'convertible'
  },
  {
    id: 'vintage_classic',
    name: '1968 Milano Classic',
    price: 780,
    unlocked: false,
    topSpeed: 128,
    acceleration: 75,
    handling: 81,
    fuelCapacity: 62,
    color: '#14b8a6',
    secondaryColor: '#fefce8',
    type: 'classic'
  },
  {
    id: 'hyper_lmp',
    name: 'Le Mans Aero Prototype',
    price: 4200,
    unlocked: false,
    topSpeed: 218,
    acceleration: 99,
    handling: 99,
    fuelCapacity: 56,
    color: '#e11d48',
    secondaryColor: '#f8fafc',
    type: 'supercar'
  },
  {
    id: 'monsoon_atv',
    name: 'Turbo Street Hopper',
    price: 600,
    unlocked: false,
    topSpeed: 118,
    acceleration: 87,
    handling: 96,
    fuelCapacity: 46,
    color: '#f97316',
    secondaryColor: '#1e293b',
    type: 'buggy'
  },
  {
    id: 'apex_formula',
    name: 'Apex GP Street Formula',
    price: 5000,
    unlocked: false,
    topSpeed: 230,
    acceleration: 100,
    handling: 100,
    fuelCapacity: 64,
    color: '#dc2626',
    secondaryColor: '#facc15',
    type: 'formula'
  }
];

export const SAMPLE_ORDERS: PizzaOrder[] = [
  {
    id: 'order_1',
    shopId: 'shop_central',
    customerName: 'Aarav Sharma',
    address: '244 Grand Avenue',
    pizzaType: 'Pepperoni Feast Large',
    distanceMeter: 170,
    payout: 55,
    timeLimitSec: 75,
    destinationPos: { x: 126, z: -7 },
    customerPos: { x: 126, z: -14.5, rotY: 0 },
    appearance: {
      skinColor: 0xd99b72,
      shirtColor: 0x2563eb,
      pantsColor: 0x1e293b,
      hairColor: 0x18181b,
      hairStyle: 'short',
      hasBag: true
    }
  },
  {
    id: 'order_2',
    shopId: 'shop_roma',
    customerName: 'Maya Verma',
    address: '89 Innovation Blvd',
    pizzaType: 'Four Cheese Supreme',
    distanceMeter: 195,
    payout: 75,
    timeLimitSec: 90,
    destinationPos: { x: -77, z: 126 },
    customerPos: { x: -69.5, z: 126, rotY: -Math.PI / 2 },
    appearance: {
      skinColor: 0xe6b89c,
      shirtColor: 0xe11d48,
      pantsColor: 0x334155,
      hairColor: 0x3f2314,
      hairStyle: 'ponytail',
      hasBag: true
    }
  },
  {
    id: 'order_3',
    shopId: 'shop_napoli',
    customerName: 'Kabir Patel',
    address: '12 Marina Drive',
    pizzaType: 'BBQ Chicken Deluxe',
    distanceMeter: 310,
    payout: 105,
    timeLimitSec: 115,
    destinationPos: { x: 210, z: 161 },
    customerPos: { x: 210, z: 153.5, rotY: 0 },
    appearance: {
      skinColor: 0xc6865c,
      shirtColor: 0x059669,
      pantsColor: 0x1f2937,
      hairColor: 0x0f172a,
      hairStyle: 'cap',
      hasBag: false
    }
  },
  {
    id: 'order_4',
    shopId: 'shop_central',
    customerName: 'Zoya Khan',
    address: '501 Oakwood Lane',
    pizzaType: 'Truffle Mushroom Special',
    distanceMeter: 145,
    payout: 48,
    timeLimitSec: 65,
    destinationPos: { x: -126, z: -77 },
    customerPos: { x: -126, z: -69.5, rotY: Math.PI },
    appearance: {
      skinColor: 0xf1c29b,
      shirtColor: 0xd97706,
      pantsColor: 0x0f172a,
      hairColor: 0x271911,
      hairStyle: 'beanie',
      hasBag: true
    }
  },
  {
    id: 'order_5',
    shopId: 'shop_metro',
    customerName: 'Rohan Malhotra',
    address: '77 Sunset Plaza',
    pizzaType: 'Tandoori Paneer Pan',
    distanceMeter: 245,
    payout: 88,
    timeLimitSec: 95,
    destinationPos: { x: 161, z: -126 },
    customerPos: { x: 153.5, z: -126, rotY: -Math.PI / 2 },
    appearance: {
      skinColor: 0xd4966e,
      shirtColor: 0x7c3aed,
      pantsColor: 0x1e293b,
      hairColor: 0x111827,
      hairStyle: 'short',
      hasBag: false
    }
  },
  {
    id: 'order_6',
    shopId: 'shop_napoli',
    customerName: 'Elena Vance',
    address: '104 Central Park Gate',
    pizzaType: 'Napoli Margherita DOP',
    distanceMeter: 185,
    payout: 72,
    timeLimitSec: 85,
    destinationPos: { x: 84, z: -126 },
    customerPos: { x: 69.5, z: -126, rotY: Math.PI / 2 },
    appearance: {
      skinColor: 0xf1c29b,
      shirtColor: 0x0ea5e9,
      pantsColor: 0x334155,
      hairColor: 0x78350f,
      hairStyle: 'ponytail',
      hasBag: true
    }
  },
  {
    id: 'order_7',
    shopId: 'shop_roma',
    customerName: 'Dr. Arjun Rao',
    address: 'City Hospital Wing B',
    pizzaType: 'Double Garlic Herb',
    distanceMeter: 215,
    payout: 92,
    timeLimitSec: 95,
    destinationPos: { x: -42, z: 161 },
    customerPos: { x: -42, z: 153.5, rotY: 0 },
    appearance: {
      skinColor: 0xc6865c,
      shirtColor: 0xf8fafc,
      pantsColor: 0x0f172a,
      hairColor: 0x18181b,
      hairStyle: 'short',
      hasBag: true
    }
  },
  {
    id: 'order_8',
    shopId: 'shop_metro',
    customerName: 'Sofia Chen',
    address: '88 Market Square',
    pizzaType: 'Spicy Diavola Rustica',
    distanceMeter: 260,
    payout: 112,
    timeLimitSec: 105,
    destinationPos: { x: 42, z: 91 },
    customerPos: { x: 42, z: 98.5, rotY: Math.PI },
    appearance: {
      skinColor: 0xf1c29b,
      shirtColor: 0xf43f5e,
      pantsColor: 0x1e293b,
      hairColor: 0x0f172a,
      hairStyle: 'cap',
      hasBag: false
    }
  }
];

export const INITIAL_MISSIONS: Mission[] = [
  {
    id: 'm1',
    title: 'First Delivery Run',
    description: 'Complete 1 hot pizza delivery',
    reward: 100,
    targetCount: 1,
    currentCount: 0,
    completed: false
  },
  {
    id: 'm2',
    title: 'Pro City Courier',
    description: 'Deliver 5 hot pizzas on time',
    reward: 350,
    targetCount: 5,
    currentCount: 0,
    completed: false
  },
  {
    id: 'm3',
    title: 'Fleet Enthusiast',
    description: 'Unlock 2 vehicles in garage',
    reward: 450,
    targetCount: 2,
    currentCount: 1,
    completed: false
  },
  {
    id: 'm4',
    title: 'Street Coin Hunter',
    description: 'Collect 5 golden street coins',
    reward: 180,
    targetCount: 5,
    currentCount: 0,
    completed: false
  },
  {
    id: 'm5',
    title: 'Speed Trap Ace',
    description: 'Trigger 3 highway radar cameras',
    reward: 240,
    targetCount: 3,
    currentCount: 0,
    completed: false
  },
  {
    id: 'm6',
    title: 'Master Collector',
    description: 'Own 5 rides in your dealership',
    reward: 800,
    targetCount: 5,
    currentCount: 1,
    completed: false
  }
];

export interface DailyCheckInReward {
  day: number;
  label: string;
  cash: number;
  bonusNote: string;
}

export const DAILY_CHECKIN_REWARDS: DailyCheckInReward[] = [
  { day: 1, label: 'Day 1', cash: 75, bonusNote: 'Shift Starter' },
  { day: 2, label: 'Day 2', cash: 120, bonusNote: 'Fuel Stipend' },
  { day: 3, label: 'Day 3', cash: 180, bonusNote: 'Express Bonus' },
  { day: 4, label: 'Day 4', cash: 250, bonusNote: 'Turbo Payday' },
  { day: 5, label: 'Day 5', cash: 340, bonusNote: 'Hot Streak' },
  { day: 6, label: 'Day 6', cash: 460, bonusNote: 'VIP Courier' },
  { day: 7, label: 'Day 7', cash: 700, bonusNote: 'Grand Jackpot' }
];

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(date = new Date()): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getLocalDateKey(copy);
}

export function buildMissionsFromStats(stats: PlayerStats): Mission[] {
  const owned = stats.unlockedVehicleIds.length;
  const claimed = new Set(stats.claimedMissionIds || []);
  return INITIAL_MISSIONS.map((m) => {
    let currentCount = m.currentCount;
    if (m.id === 'm1' || m.id === 'm2') {
      currentCount = stats.deliveriesCompleted;
    } else if (m.id === 'm3' || m.id === 'm6') {
      currentCount = owned;
    } else if (m.id === 'm4') {
      currentCount = stats.coinsCollected;
    } else if (m.id === 'm5') {
      currentCount = stats.speedTrapsHit;
    }
    return {
      ...m,
      currentCount,
      completed: claimed.has(m.id)
    };
  });
}

export const DEFAULT_VEHICLE_CUSTOMIZATION = {
  bonnetStyle: 'stock' as const,
  trunkStyle: 'stock' as const,
  bumperStyle: 'stock' as const,
  roofStyle: 'stock' as const,
  seatColor: '#1e293b'
};

export const PAINT_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Sky Blue', hex: '#0284c7' },
  { name: 'Crimson Red', hex: '#dc2626' },
  { name: 'Obsidian', hex: '#0f172a' },
  { name: 'Sunburst', hex: '#f59e0b' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Violet GT', hex: '#7c3aed' },
  { name: 'Pearl White', hex: '#f8fafc' },
  { name: 'Cyan EV', hex: '#06b6d4' }
];

export const SEAT_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Charcoal', hex: '#1e293b' },
  { name: 'Racing Red', hex: '#dc2626' },
  { name: 'Cognac Tan', hex: '#b45309' },
  { name: 'Cream', hex: '#f1f5f9' },
  { name: 'Cobalt', hex: '#1d4ed8' },
  { name: 'Emerald', hex: '#047857' }
];

const STORAGE_KEY = 'pizza_delivery_3d_save_v3';

export const DEFAULT_SHOP_UPGRADES = {
  thermalBagLevel: 1,
  ovenLevel: 1,
  suspensionLevel: 1,
  nitroLevel: 1
};

export const DEFAULT_GAME_SETTINGS = {
  steeringSensitivity: 1.0,
  invertSteer: false,
  autoCenterCamera: true,
  masterVolume: 85,
  sfxVolume: 90,
  musicVolume: 75,
  ambienceVolume: 75,
  graphicsQuality: 'high' as const,
  shadowsEnabled: true,
  showFps: false,
  cameraFov: 'normal' as const,
  speedUnit: 'kmh' as const,
  trafficDensity: 'high' as const,
  minimapZoom: 'medium' as const,
  hapticsEnabled: true,
  weatherIntensity: 'clear' as const
};

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('pizza_delivery_3d_save_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        cash: parsed.cash ?? 250,
        deliveriesCompleted: parsed.deliveriesCompleted ?? 0,
        deliveriesFailed: parsed.deliveriesFailed ?? 0,
        totalTipsEarned: parsed.totalTipsEarned ?? 0,
        deliveryStreak: parsed.deliveryStreak ?? 0,
        coinsCollected: parsed.coinsCollected ?? 0,
        speedTrapsHit: parsed.speedTrapsHit ?? 0,
        selectedVehicleId: parsed.selectedVehicleId ?? 'sedan_standard',
        unlockedVehicleIds: parsed.unlockedVehicleIds ?? ['sedan_standard'],
        vehicleFuel: parsed.vehicleFuel ?? 60,
        tireConditionPercent: parsed.tireConditionPercent ?? 100,
        unlockedRecipes: parsed.unlockedRecipes ?? ['Pepperoni Feast Large'],
        shopUpgrades: {
          thermalBagLevel: parsed.shopUpgrades?.thermalBagLevel ?? 1,
          ovenLevel: parsed.shopUpgrades?.ovenLevel ?? 1,
          suspensionLevel: parsed.shopUpgrades?.suspensionLevel ?? 1,
          nitroLevel: parsed.shopUpgrades?.nitroLevel ?? 1
        },
        steeringMode: parsed.steeringMode ?? 'buttons',
        lastDailyCheckInDate: parsed.lastDailyCheckInDate ?? null,
        dailyCheckInStreak: parsed.dailyCheckInStreak ?? 0,
        totalCheckIns: parsed.totalCheckIns ?? 0,
        claimedMissionIds: Array.isArray(parsed.claimedMissionIds) ? parsed.claimedMissionIds : [],
        vehicleCustomizations:
          parsed.vehicleCustomizations && typeof parsed.vehicleCustomizations === 'object'
            ? parsed.vehicleCustomizations
            : {},
        settings: {
          ...DEFAULT_GAME_SETTINGS,
          ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {})
        },
        gameMode: parsed.gameMode ?? 'ranked'
      };
    }
  } catch (e) {
    console.error('Failed to load save data:', e);
  }

  return {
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
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (e) {
    console.error('Failed to save data:', e);
  }
}
