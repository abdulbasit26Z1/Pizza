export type GameStateMode = 'MENU' | 'SHOP' | 'DRIVING' | 'PAUSED' | 'GAME_OVER' | 'MISSION_COMPLETE';

export type CameraMode = 'chase' | 'wide' | 'overhead';

export type SteeringMode = 'buttons' | 'wheel' | 'joystick' | 'slider' | 'gyro';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type SpeedUnit = 'kmh' | 'mph';
export type TrafficDensity = 'low' | 'normal' | 'high';
export type MinimapZoom = 'close' | 'medium' | 'far';
export type WeatherIntensity = 'clear' | 'light' | 'heavy' | 'storm';
export type CameraFovPreset = 'normal' | 'wide' | 'cinematic';

export interface GameSettings {
  steeringSensitivity: number;
  invertSteer: boolean;
  autoCenterCamera: boolean;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  ambienceVolume: number;
  graphicsQuality: GraphicsQuality;
  shadowsEnabled: boolean;
  showFps: boolean;
  cameraFov: CameraFovPreset;
  speedUnit: SpeedUnit;
  trafficDensity: TrafficDensity;
  minimapZoom: MinimapZoom;
  hapticsEnabled: boolean;
  weatherIntensity: WeatherIntensity;
}

export type VehicleBodyType =
  | 'sedan'
  | 'sports'
  | 'suv'
  | 'van'
  | 'supercar'
  | 'scooter'
  | 'hatchback'
  | 'pickup'
  | 'muscle'
  | 'convertible'
  | 'limo'
  | 'buggy'
  | 'classic'
  | 'formula';

export interface Vehicle {
  id: string;
  name: string;
  price: number;
  unlocked: boolean;
  topSpeed: number; // km/h
  acceleration: number; // rate
  handling: number; // turn rate
  fuelCapacity: number; // max fuel
  color: string;
  secondaryColor: string;
  type: VehicleBodyType;
}

export interface CustomerAppearance {
  skinColor: number;
  shirtColor: number;
  pantsColor: number;
  hairColor: number;
  hairStyle: 'short' | 'cap' | 'ponytail' | 'beanie';
  hasBag?: boolean;
}

export interface PizzaShopBranch {
  id: string;
  name: string;
  district: string;
  accentColor: string;
  pickupPos: { x: number; z: number };
}

export interface PizzaOrder {
  id: string;
  shopId: string;
  customerName: string;
  address: string;
  pizzaType: string;
  distanceMeter: number;
  payout: number;
  timeLimitSec: number;
  destinationPos: { x: number; z: number };
  customerPos: { x: number; z: number; rotY: number };
  appearance: CustomerAppearance;
}

export interface ShopUpgrades {
  thermalBagLevel: number; // +15s timer per level
  ovenLevel: number;       // +$15 payout per level
  suspensionLevel: number; // -20% tire wear per level
  nitroLevel: number;      // +1.5s nitro capacity per level
}

export type BonnetStyle = 'stock' | 'vented' | 'blower' | 'carbon';
export type TrunkStyle = 'stock' | 'ducktail' | 'gt_wing' | 'luggage';
export type BumperStyle = 'stock' | 'sport' | 'offroad' | 'chrome';
export type RoofStyle = 'stock' | 'sunroof' | 'scoop' | 'rack';

export interface VehicleCustomization {
  paintColor?: string;
  bonnetStyle: BonnetStyle;
  trunkStyle: TrunkStyle;
  bumperStyle: BumperStyle;
  roofStyle: RoofStyle;
  seatColor: string;
}

export interface PlayerStats {
  cash: number;
  deliveriesCompleted: number;
  deliveriesFailed: number;
  totalTipsEarned: number;
  deliveryStreak: number;
  coinsCollected: number;
  speedTrapsHit: number;
  selectedVehicleId: string;
  unlockedVehicleIds: string[];
  vehicleFuel: number; // 0 to max
  tireConditionPercent: number; // 0 to 100
  unlockedRecipes: string[];
  shopUpgrades: ShopUpgrades;
  steeringMode: SteeringMode;
  lastDailyCheckInDate: string | null;
  dailyCheckInStreak: number;
  totalCheckIns: number;
  claimedMissionIds: string[];
  vehicleCustomizations: Record<string, VehicleCustomization>;
  settings: GameSettings;
  gameMode: 'ranked' | 'free';
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  reward: number;
  targetCount: number;
  currentCount: number;
  completed: boolean;
}
