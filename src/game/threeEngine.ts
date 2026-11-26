import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Vehicle, PizzaOrder, CameraMode, VehicleCustomization, GameSettings, GraphicsQuality, WeatherIntensity } from '../types';
import { CharacterRig, createDetailedCharacter, animateCharacter } from './characterBuilder';
import { VehicleRig, createDetailedVehicle } from './vehicleBuilder';
import {
  buildCityWorld,
  WalkingPedestrian,
  PizzaShopInstance,
  StreetCollectible,
  SpeedCameraTrap
} from './worldBuilder';
import { SAMPLE_ORDERS } from '../lib/storage';
import { soundManager } from '../lib/audio';

export type OrderCarryStage = 'none' | 'at_shop' | 'in_hands' | 'in_car';

export interface GameEngineState {
  speedKmh: number;
  rpm: number;
  fuel: number;
  maxFuel: number;
  tireHealth: number;
  nitroPercent: number;
  isBoosting: boolean;
  headlightsOn: boolean;
  isOnFoot: boolean;
  canEnterVehicle: boolean;
  distanceToCar: number;
  orderCarryStage: OrderCarryStage;
  isNearPickupCounter: boolean;
  isNearCustomerDrop: boolean;
  pickupCounterPosition: { x: number; z: number } | null;
  fps: number;
  sectorX: number;
  sectorZ: number;
  odometerKm: number;
  distanceToDestination: number;
  distanceToShop: number;
  nearestShopId: string;
  nearestShopName: string;
  targetRelativeBearingDeg: number;
  isNearPizzaShop: boolean;
  isNearGasStation: boolean;
  isNearDestination: boolean;
  currentGear: string;
  compassAngle: number;
  cameraMode: CameraMode;
  playerPosition: { x: number; z: number };
  parkedCarPosition: { x: number; z: number };
  pizzaShopPositions: { id: string; name: string; x: number; z: number }[];
  gasStationPositions: { x: number; z: number }[];
  destinationPosition: { x: number; z: number } | null;
  customWaypoint: { x: number; z: number; label: string } | null;
  trafficPositions: { x: number; z: number; kind: number }[];
  pedestrianPositions: { x: number; z: number }[];
}

const WORLD_PERIOD = 672; // 8 blocks * 84m pitch
const HALF_PERIOD = WORLD_PERIOD / 2; // 336m

function wrapDelta(d: number): number {
  return d - Math.round(d / WORLD_PERIOD) * WORLD_PERIOD;
}

function wrapCoord(v: number): { value: number; sectorDelta: number; shift: number } {
  if (v >= HALF_PERIOD) {
    return { value: v - WORLD_PERIOD, sectorDelta: 1, shift: -WORLD_PERIOD };
  }
  if (v < -HALF_PERIOD) {
    return { value: v + WORLD_PERIOD, sectorDelta: -1, shift: WORLD_PERIOD };
  }
  return { value: v, sectorDelta: 0, shift: 0 };
}

function wrapDist(ax: number, az: number, bx: number, bz: number): number {
  const dx = wrapDelta(bx - ax);
  const dz = wrapDelta(bz - az);
  return Math.hypot(dx, dz);
}

// Reusable math objects (zero-GC inside render loop)
const _lookTarget = new THREE.Vector3();
const _nextPos = new THREE.Vector3();
const _testPosX = new THREE.Vector3();
const _testPosZ = new THREE.Vector3();

export class ThreeEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private clock = new THREE.Clock();
  private animFrameId: number | null = null;
  private timeoutId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private isDisposed = false;
  private isSoftwareGl = false;

  // Vehicle, On-Foot Courier & Infinite Sector Physics
  private vehicleRig: VehicleRig | null = null;
  private carPosition = new THREE.Vector3(-42, 0, -9);
  private carRotation = Math.PI / 2; // Facing +X down Grand Avenue from Pizza Shop bay
  private isOnFoot = false;
  private onFootPosition = new THREE.Vector3(-42, 0, -12);
  private onFootRotation = Math.PI / 2;
  private onFootSpeed = 0;
  private footstepTimer = 0;
  private playerCharRig!: CharacterRig;
  private playerPizzaBoxes!: THREE.Group;
  private parkedCarBeacon!: THREE.Mesh;

  private sectorX = 0;
  private sectorZ = 0;
  private odometerMeters = 0;

  private currentSpeed = 0; // units/sec (world scale)
  private steerAngle = 0; // -1 to +1 smoothed steering input
  private brakeStopCooldown = 0;
  private maxSpeedUnits = 34; // ~115 km/h scale
  private accelerationUnits = 26;
  private brakeDecelUnits = 56;
  private turnRateRad = 2.35;
  private cameraMode: CameraMode = 'chase';

  // Active vehicle & upgrade stats
  private activeVehicle: Vehicle | null = null;
  private currentFuel = 60;
  private maxFuel = 60;
  private tireHealth = 100;
  private tireWearMultiplier = 1.0;
  private nitroPercent = 100;
  private nitroCapacityMultiplier = 1.0;
  private isBoosting = false;
  private wasBoosting = false;
  private headlightsOn = false;
  private prevGear = 'N';
  private lastCollisionSoundAt = 0;
  private lastHornGreetAt = 0;
  private speedCheatMult = 1.0;
  private cameraShake = 0;

  // Live Player Settings & Performance Metrics
  private dirLight!: THREE.DirectionalLight;
  private steeringSensitivity = 1.0;
  private invertSteer = false;
  private autoCenterCamera = true;
  private cameraFovOffset = 0;
  private activeTrafficCount = 40;
  private graphicsQuality: GraphicsQuality = 'high';
  private shadowsEnabled = true;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private currentFps = 60;

  // Weather system state
  private weatherIntensity: WeatherIntensity = 'clear';
  private rainParticles: THREE.Points | null = null;
  private rainGeo: THREE.BufferGeometry | null = null;
  private lightningTimer = 0;
  private lightningInterval = 6.0;

  // Control state
  public inputs = {
    accelerate: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    handbrake: false,
    boost: false,
    analogSteer: 0
  };

  // World & Characters
  private buildings: THREE.Box3[] = [];
  private trafficCars: {
    group: THREE.Group;
    kind: number;
    speed: number;
    baseSpeed: number;
    halfWid: number;
    halfLen: number;
    mass: number;
    knockVx: number;
    knockVz: number;
    hitStun: number;
    direction: THREE.Vector3;
    wheels: THREE.Mesh[];
    beacons?: [THREE.Mesh, THREE.Mesh];
  }[] = [];
  private pizzaShops: PizzaShopInstance[] = [];
  private gasStationPositions: THREE.Vector3[] = [];
  private walkingPedestrians: WalkingPedestrian[] = [];
  private ambientCitizens: CharacterRig[] = [];
  private collectibles: StreetCollectible[] = [];
  private speedTraps: SpeedCameraTrap[] = [];
  private helicopterRotors: THREE.Group[] = [];
  private customerRigs = new Map<string, CharacterRig>();

  // Important locations, Order Box Carrying & Custom GPS Waypoint
  private destinationPos: THREE.Vector3 | null = null;
  private pickupCounterPos: THREE.Vector3 | null = null;
  private pickupCounterGroup!: THREE.Group;
  private orderCarryStage: OrderCarryStage = 'none';
  private customWaypoint: { x: number; z: number; label: string } | null = null;
  private customWaypointMarker!: THREE.Group;
  private activeOrderId: string | null = null;
  private destinationMarkerGroup: THREE.Group | null = null;
  private destinationBeam!: THREE.Mesh;

  // Callbacks
  private onStateUpdate?: (state: GameEngineState) => void;
  private onDeliverComplete?: () => void;
  private onCollectItem?: (kind: 'coin' | 'nitro' | 'repair' | 'fuel', bonusCash: number) => void;
  private onSpeedTrapHit?: (bonusCash: number) => void;
  private deliveryTriggered = false;
  private hudEmitTimer = 0;

  // Bound event handlers for clean removal
  private keyDownHandler!: (e: KeyboardEvent) => void;
  private keyUpHandler!: (e: KeyboardEvent) => void;
  private blurHandler!: () => void;
  private visibilityHandler!: () => void;

  constructor(container: HTMLElement) {
    this.container = container;

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // 1. Scene - Bright Daytime Sky & Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbbe4fc);
    this.scene.fog = new THREE.FogExp2(0xd6ecfa, 0.0017);

    // 2. Camera
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.2, 900);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Studio IBL Environment Map for metallic paint & glass reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // 4. Setup Lights, City World, Customers, Vehicle & Traffic
    this.setupLights();
    this.initWeather();
    const worldRes = buildCityWorld(this.scene, maxAniso);
    this.buildings = worldRes.buildings;
    this.pizzaShops = worldRes.pizzaShops;
    this.gasStationPositions = worldRes.gasStationPositions;
    this.walkingPedestrians = worldRes.walkingPedestrians;
    this.ambientCitizens = worldRes.ambientCitizens;
    this.collectibles = worldRes.collectibles;
    this.speedTraps = worldRes.speedTraps;
    this.helicopterRotors = worldRes.helicopterRotors;

    this.setupCustomersOnRoad();
    this.setupPlayerCourierCharacter();
    this.createCarMesh('#0284c7', 'sedan');
    this.setupDestinationMarker();
    this.setupTraffic();

    // Initialize camera at starting position cleanly
    this.camera.position.set(this.carPosition.x - 16, 8, this.carPosition.z);
    this.camera.lookAt(this.carPosition.x + 4, 2, this.carPosition.z);

    // Pre-warm shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();

    // ResizeObserver & window resize
    window.addEventListener('resize', this.onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }

    // Start loop
    this.clock.start();
    this.tick();
  }

  public setCallbacks(
    onStateUpdate: (state: GameEngineState) => void,
    onDeliverComplete: () => void,
    onCollectItem?: (kind: 'coin' | 'nitro' | 'repair' | 'fuel', bonusCash: number) => void,
    onSpeedTrapHit?: (bonusCash: number) => void
  ) {
    this.onStateUpdate = onStateUpdate;
    this.onDeliverComplete = onDeliverComplete;
    this.onCollectItem = onCollectItem;
    this.onSpeedTrapHit = onSpeedTrapHit;
  }

  public setVehicle(vehicle: Vehicle, customization?: VehicleCustomization) {
    this.activeVehicle = vehicle;
    this.maxSpeedUnits = (vehicle.topSpeed / 115) * 34;
    this.accelerationUnits = (vehicle.acceleration / 100) * 32;
    this.turnRateRad = 1.6 + (vehicle.handling / 100) * 1.1;
    this.maxFuel = vehicle.fuelCapacity;

    if (this.vehicleRig) {
      this.scene.remove(this.vehicleRig.rootGroup);
    }
    this.createCarMesh(vehicle.color, vehicle.type, customization);
  }

  public setFuelAndTires(fuel: number, tireCondition: number) {
    this.currentFuel = Math.min(fuel, this.maxFuel);
    this.tireHealth = tireCondition;
  }

  public setTireWearMultiplier(multiplier: number) {
    this.tireWearMultiplier = Math.max(0.25, multiplier);
  }

  public setNitroCapacityMultiplier(multiplier: number) {
    this.nitroCapacityMultiplier = Math.max(1.0, multiplier);
  }

  public setSpeedCheatMultiplier(multiplier: number) {
    this.speedCheatMult = Math.max(1.0, Math.min(2.0, multiplier));
  }

  public applySettings(settings: GameSettings) {
    this.steeringSensitivity = Math.max(0.5, Math.min(1.8, settings.steeringSensitivity));
    this.invertSteer = settings.invertSteer;
    this.autoCenterCamera = settings.autoCenterCamera;
    this.cameraFovOffset = settings.cameraFov === 'wide' ? 10 : settings.cameraFov === 'cinematic' ? -6 : 0;
    this.graphicsQuality = settings.graphicsQuality;
    this.shadowsEnabled = settings.shadowsEnabled;

    // Traffic density control across the 40-vehicle fleet
    this.activeTrafficCount =
      settings.trafficDensity === 'low' ? 16 : settings.trafficDensity === 'normal' ? 28 : 40;
    for (let i = 0; i < this.trafficCars.length; i++) {
      this.trafficCars[i].group.visible = i < this.activeTrafficCount;
    }

    // Graphics preset adjustments
    if (!this.isSoftwareGl) {
      const baseDpr = window.devicePixelRatio || 1;
      const targetDpr =
        this.graphicsQuality === 'low'
          ? 1
          : this.graphicsQuality === 'medium'
          ? Math.min(baseDpr, 1.5)
          : Math.min(baseDpr, 2);
      this.renderer.setPixelRatio(targetDpr);

      const useShadows = this.shadowsEnabled && this.graphicsQuality !== 'low';
      this.renderer.shadowMap.enabled = useShadows;
      if (this.dirLight) {
        this.dirLight.castShadow = useShadows;
      }
    }

    this.weatherIntensity = settings.weatherIntensity || 'clear';
    if (this.rainParticles) {
      this.rainParticles.visible = this.weatherIntensity !== 'clear';
    }

    let targetBg = 0xbbe4fc;
    const baseFog =
      this.graphicsQuality === 'low' ? 0.0026 : this.graphicsQuality === 'medium' ? 0.0019 : 0.0015;
    let targetFogDensity = baseFog;

    if (this.weatherIntensity === 'light') {
      targetBg = 0x9fb5cc;
      targetFogDensity = 0.0028;
    } else if (this.weatherIntensity === 'heavy') {
      targetBg = 0x7b93ab;
      targetFogDensity = 0.0045;
    } else if (this.weatherIntensity === 'storm') {
      targetBg = 0x38485a;
      targetFogDensity = 0.0068;
    }

    this.scene.background = new THREE.Color(targetBg);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color = new THREE.Color(targetBg);
      this.scene.fog.density = targetFogDensity;
    }
    this.camera.far =
      this.graphicsQuality === 'low' ? 540 : this.graphicsQuality === 'medium' ? 740 : 940;
    this.camera.updateProjectionMatrix();
  }

  private initWeather() {
    const count = 3500;
    this.rainGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = Math.random() * 35;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xadcceb,
      size: 0.28,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending
    });
    this.rainParticles = new THREE.Points(this.rainGeo, rainMat);
    this.rainParticles.visible = false;
    this.scene.add(this.rainParticles);
  }

  private updateWeather(dt: number) {
    if (this.weatherIntensity !== 'clear' && this.rainParticles && this.rainGeo) {
      const posAttr = this.rainGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const camPos = this.camera.position;
      const speedY = this.weatherIntensity === 'storm' ? 52 : this.weatherIntensity === 'heavy' ? 40 : 28;

      for (let i = 0; i < arr.length / 3; i++) {
        arr[i * 3 + 1] -= speedY * dt;
        arr[i * 3] -= 3.5 * dt;

        if (arr[i * 3 + 1] < 0) {
          arr[i * 3 + 1] = 25 + Math.random() * 10;
          arr[i * 3] = camPos.x + (Math.random() - 0.5) * 80;
          arr[i * 3 + 2] = camPos.z + (Math.random() - 0.5) * 80;
        }
      }
      posAttr.needsUpdate = true;

      if (this.weatherIntensity === 'storm') {
        this.lightningTimer += dt;
        if (this.lightningTimer >= this.lightningInterval) {
          this.lightningTimer = 0;
          this.lightningInterval = 4.0 + Math.random() * 8.0;
          if (this.dirLight) {
            this.dirLight.intensity = 7.5;
            setTimeout(() => {
              if (this.dirLight) this.dirLight.intensity = 1.2;
            }, 120);
          }
          if (this.scene.fog instanceof THREE.FogExp2) {
            const origFogColor = this.scene.fog.color.clone();
            this.scene.fog.color.setHex(0xdce7ff);
            setTimeout(() => {
              if (this.scene.fog instanceof THREE.FogExp2) {
                this.scene.fog.color.copy(origFogColor);
              }
            }, 120);
          }
        }
      }
    }
  }

  public setDestination(order: PizzaOrder | null) {
    this.deliveryTriggered = false;
    if (order) {
      const isNewOrder = order.id !== this.activeOrderId || this.orderCarryStage === 'none';
      this.activeOrderId = order.id;
      this.destinationPos = new THREE.Vector3(order.destinationPos.x, 0, order.destinationPos.z);

      const shop =
        this.pizzaShops.find((s) => s.id === order.shopId) || this.pizzaShops[0];
      if (shop) {
        this.pickupCounterPos = new THREE.Vector3(
          shop.pickupPos.x + 2.0,
          0,
          shop.pickupPos.z - 8.5
        );
      }

      if (isNewOrder) {
        this.orderCarryStage = 'at_shop';
      }

      if (this.destinationMarkerGroup) {
        this.destinationMarkerGroup.position.set(order.destinationPos.x, 0, order.destinationPos.z);
        this.destinationMarkerGroup.visible = true;
      }

      this.syncPizzaBoxVisibility();
    } else {
      this.activeOrderId = null;
      this.destinationPos = null;
      this.pickupCounterPos = null;
      this.orderCarryStage = 'none';
      if (this.destinationMarkerGroup) {
        this.destinationMarkerGroup.visible = false;
      }
      this.syncPizzaBoxVisibility();
    }
  }

  private syncPizzaBoxVisibility() {
    if (this.vehicleRig) {
      this.vehicleRig.pizzaBoxStack.visible = this.orderCarryStage === 'in_car';
    }
    if (this.playerPizzaBoxes) {
      this.playerPizzaBoxes.visible = this.orderCarryStage === 'in_hands';
    }
    if (this.pickupCounterGroup) {
      if (this.pickupCounterPos && this.orderCarryStage === 'at_shop') {
        this.pickupCounterGroup.position.set(this.pickupCounterPos.x, 0, this.pickupCounterPos.z);
        this.pickupCounterGroup.visible = true;
      } else {
        this.pickupCounterGroup.visible = false;
      }
    }
  }

  public setCustomWaypoint(waypoint: { x: number; z: number; label: string } | null) {
    this.customWaypoint = waypoint;
    if (this.customWaypointMarker) {
      if (waypoint) {
        this.customWaypointMarker.position.set(waypoint.x, 0, waypoint.z);
        this.customWaypointMarker.visible = true;
      } else {
        this.customWaypointMarker.visible = false;
      }
    }
  }

  public placeAtShopPickupBay(shopId?: string) {
    const shop =
      (shopId ? this.pizzaShops.find((s) => s.id === shopId) : undefined) ||
      this.pizzaShops[0];

    if (shop) {
      this.carPosition.set(shop.pickupPos.x, 0, shop.pickupPos.z);
      this.pickupCounterPos = new THREE.Vector3(
        shop.pickupPos.x + 2.0,
        0,
        shop.pickupPos.z - 8.5
      );
    } else {
      this.carPosition.set(-42, 0, -9);
      this.pickupCounterPos = new THREE.Vector3(-40, 0, -17.5);
    }
    this.carRotation = Math.PI / 2;
    this.currentSpeed = 0;
    this.steerAngle = 0;
    this.isOnFoot = false;
    this.onFootSpeed = 0;
    this.deliveryTriggered = false;
    this.orderCarryStage = this.activeOrderId ? 'at_shop' : 'none';
    if (this.playerCharRig) this.playerCharRig.group.visible = false;
    if (this.parkedCarBeacon) this.parkedCarBeacon.visible = false;
    this.syncPizzaBoxVisibility();
    this.resetInputs();
    if (this.vehicleRig) {
      this.vehicleRig.rootGroup.position.copy(this.carPosition);
      this.vehicleRig.rootGroup.rotation.y = this.carRotation;
    }
  }

  public pickupOrDropOrderBox(): { action: 'picked' | 'dropped' | 'none' } {
    if (!this.isOnFoot) return { action: 'none' };

    if (this.orderCarryStage === 'at_shop' && this.pickupCounterPos) {
      const dist = wrapDist(
        this.onFootPosition.x,
        this.onFootPosition.z,
        this.pickupCounterPos.x,
        this.pickupCounterPos.z
      );
      if (dist <= 5.5) {
        this.orderCarryStage = 'in_hands';
        this.syncPizzaBoxVisibility();
        soundManager.playOvenReady();
        return { action: 'picked' };
      }
    }

    if (this.orderCarryStage === 'in_hands' && this.destinationPos) {
      const dist = wrapDist(
        this.onFootPosition.x,
        this.onFootPosition.z,
        this.destinationPos.x,
        this.destinationPos.z
      );
      if (dist <= 6.0) {
        this.completeDeliveryDrop();
        return { action: 'dropped' };
      }
    }

    return { action: 'none' };
  }

  private completeDeliveryDrop() {
    if (this.deliveryTriggered || !this.destinationPos || !this.onDeliverComplete) return;
    this.deliveryTriggered = true;
    this.currentSpeed *= 0.2;
    this.onFootSpeed = 0;
    this.orderCarryStage = 'none';
    this.syncPizzaBoxVisibility();
    this.resetInputs();
    soundManager.stopDrivingLoops();
    this.onDeliverComplete();
  }

  public toggleExitEnterVehicle(): { onFoot: boolean; tooFarMeters?: number } {
    if (!this.isOnFoot) {
      // Exit parked car
      this.currentSpeed = 0;
      this.steerAngle = 0;
      this.resetInputs();
      soundManager.stopDrivingLoops();
      soundManager.playCarDoor();

      if (this.orderCarryStage === 'in_car') {
        this.orderCarryStage = 'in_hands';
      }

      // Find clear sidewalk/street spot next to car (try left, right, behind, front)
      const offsets = [
        [-Math.cos(this.carRotation) * 2.5, Math.sin(this.carRotation) * 2.5],
        [Math.cos(this.carRotation) * 2.5, -Math.sin(this.carRotation) * 2.5],
        [-Math.sin(this.carRotation) * 3.2, -Math.cos(this.carRotation) * 3.2],
        [Math.sin(this.carRotation) * 3.2, Math.cos(this.carRotation) * 3.2]
      ];
      let chosenX = this.carPosition.x + offsets[0][0];
      let chosenZ = this.carPosition.z + offsets[0][1];
      for (const [ox, oz] of offsets) {
        const probe = new THREE.Vector3(this.carPosition.x + ox, 0, this.carPosition.z + oz);
        let blocked = false;
        for (let b = 0; b < this.buildings.length; b++) {
          if (this.buildings[b].distanceToPoint(probe) < 0.85) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          chosenX = probe.x;
          chosenZ = probe.z;
          break;
        }
      }

      this.onFootPosition.set(chosenX, 0, chosenZ);
      this.onFootRotation = this.carRotation;
      this.onFootSpeed = 0;
      this.isOnFoot = true;

      if (this.playerCharRig) {
        this.playerCharRig.group.position.set(this.onFootPosition.x, 0.08, this.onFootPosition.z);
        this.playerCharRig.group.rotation.y = this.onFootRotation;
        this.playerCharRig.group.visible = true;
      }
      if (this.parkedCarBeacon) {
        this.parkedCarBeacon.position.set(this.carPosition.x, 3.6, this.carPosition.z);
        this.parkedCarBeacon.visible = true;
      }
      this.syncPizzaBoxVisibility();
      return { onFoot: true };
    } else {
      const distToCar = wrapDist(
        this.onFootPosition.x,
        this.onFootPosition.z,
        this.carPosition.x,
        this.carPosition.z
      );
      if (distToCar > 6.5) {
        return { onFoot: true, tooFarMeters: Math.round(distToCar) };
      }
      this.isOnFoot = false;
      this.onFootSpeed = 0;
      this.resetInputs();
      if (this.orderCarryStage === 'in_hands') {
        this.orderCarryStage = 'in_car';
      }
      if (this.playerCharRig) this.playerCharRig.group.visible = false;
      if (this.parkedCarBeacon) this.parkedCarBeacon.visible = false;
      this.syncPizzaBoxVisibility();
      soundManager.playCarDoor();
      soundManager.playStartEngine();
      return { onFoot: false };
    }
  }

  public resetInputs() {
    this.inputs.accelerate = false;
    this.inputs.brake = false;
    this.inputs.steerLeft = false;
    this.inputs.steerRight = false;
    this.inputs.handbrake = false;
    this.inputs.boost = false;
    this.inputs.analogSteer = 0;
  }

  public stopAudioOnPause() {
    this.resetInputs();
    soundManager.stopDrivingLoops();
  }

  public cycleCameraMode(): CameraMode {
    const modes: CameraMode[] = ['chase', 'wide', 'overhead'];
    const nextIdx = (modes.indexOf(this.cameraMode) + 1) % modes.length;
    this.cameraMode = modes[nextIdx];
    soundManager.playCameraSwitch();
    return this.cameraMode;
  }

  public toggleHeadlights(): boolean {
    this.headlightsOn = !this.headlightsOn;
    if (this.vehicleRig) {
      this.vehicleRig.headlightBeams.visible = this.headlightsOn;
    }
    soundManager.playHeadlights();
    return this.headlightsOn;
  }

  public honkHorn() {
    soundManager.playHorn();
    const activePos = this.isOnFoot ? this.onFootPosition : this.carPosition;
    const now = performance.now();
    if (now - this.lastHornGreetAt > 1200) {
      let nearAnyone = false;
      for (let i = 0; i < this.walkingPedestrians.length; i++) {
        const p = this.walkingPedestrians[i].rig.group.position;
        if (wrapDist(p.x, p.z, activePos.x, activePos.z) < 22) {
          nearAnyone = true;
          break;
        }
      }
      if (!nearAnyone) {
        this.customerRigs.forEach((rig) => {
          const p = rig.group.position;
          if (wrapDist(p.x, p.z, activePos.x, activePos.z) < 22) {
            nearAnyone = true;
          }
        });
      }
      if (nearAnyone) {
        this.lastHornGreetAt = now;
        soundManager.playPedestrianGreet();
      }
    }
  }

  private setupLights() {
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x94a3b8, 0.95);
    hemiLight.position.set(0, 120, 0);
    this.scene.add(hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.dirLight.position.set(110, 170, 80);
    if (!this.isSoftwareGl) {
      this.dirLight.castShadow = this.shadowsEnabled;
      this.dirLight.shadow.mapSize.width = 2048;
      this.dirLight.shadow.mapSize.height = 2048;
      this.dirLight.shadow.camera.near = 10;
      this.dirLight.shadow.camera.far = 420;
      const d = 175;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.bias = -0.0005;
      this.dirLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.dirLight);
  }

  private setupCustomersOnRoad() {
    SAMPLE_ORDERS.forEach((order) => {
      const rig = createDetailedCharacter({
        ...order.appearance,
        scale: 1.12
      });
      rig.group.position.set(order.customerPos.x, 0.24, order.customerPos.z);
      rig.group.rotation.y = order.customerPos.rotY;

      const matMesh = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 20),
        new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.25 })
      );
      matMesh.rotation.x = -Math.PI / 2;
      matMesh.position.y = 0.02;
      rig.group.add(matMesh);

      this.scene.add(rig.group);
      this.customerRigs.set(order.id, rig);
    });
  }

  private setupPlayerCourierCharacter() {
    this.playerCharRig = createDetailedCharacter({
      skinColor: 0xd99b72,
      shirtColor: 0xdc2626,
      pantsColor: 0x1e293b,
      hairColor: 0x18181b,
      hairStyle: 'cap',
      hasBag: true,
      scale: 1.08
    });

    // Pizza delivery box stack carried in courier hands when order is active
    this.playerPizzaBoxes = new THREE.Group();
    this.playerPizzaBoxes.position.set(0, 1.05, 0.36);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
    const sealMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    for (let b = 0; b < 2; b++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), boxMat);
      box.position.y = b * 0.095;
      const seal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 0.14), sealMat);
      seal.position.y = b * 0.095;
      this.playerPizzaBoxes.add(box, seal);
    }
    this.playerPizzaBoxes.visible = false;
    this.playerCharRig.torsoGroup.add(this.playerPizzaBoxes);

    this.playerCharRig.group.visible = false;
    this.scene.add(this.playerCharRig.group);

    // Floating Parked Car Locator Beacon when on foot
    this.parkedCarBeacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: false })
    );
    this.parkedCarBeacon.visible = false;
    this.scene.add(this.parkedCarBeacon);

    // Shop Pickup Counter Pedestal + Spinning Pizza Box Stack (for walking up to pick up boxes)
    this.pickupCounterGroup = new THREE.Group();
    const pedTable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.78, 0.85, 16),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
    );
    pedTable.position.y = 0.425;
    const pedRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.0, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
    );
    pedRing.rotation.x = -Math.PI / 2;
    pedRing.position.y = 0.06;
    const pedBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.25, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.35 })
    );
    pedBeacon.position.y = 8;
    const pedStack = new THREE.Group();
    pedStack.position.y = 0.94;
    for (let b = 0; b < 3; b++) {
      const pbox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.52), boxMat);
      pbox.position.y = b * 0.1;
      const pseal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.095, 0.16), sealMat);
      pseal.position.y = b * 0.1;
      pedStack.add(pbox, pseal);
    }
    this.pickupCounterGroup.add(pedTable, pedRing, pedBeacon, pedStack);
    this.pickupCounterGroup.visible = false;
    this.scene.add(this.pickupCounterGroup);

    // Custom GPS Waypoint Beacon from Interactive City Map
    this.customWaypointMarker = new THREE.Group();
    const wpBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.45, 50, 14),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    wpBeam.position.y = 25;
    const wpRing = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 4.0, 28),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
    );
    wpRing.rotation.x = -Math.PI / 2;
    wpRing.position.y = 0.12;
    this.customWaypointMarker.add(wpBeam, wpRing);
    this.customWaypointMarker.visible = false;
    this.scene.add(this.customWaypointMarker);
  }

  private createCarMesh(colorHex: string, type: string = 'sedan', customization?: VehicleCustomization) {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.vehicleRig = createDetailedVehicle(colorHex, type, maxAniso, customization);
    this.vehicleRig.pizzaBoxStack.visible = this.orderCarryStage === 'in_car';
    this.vehicleRig.headlightBeams.visible = this.headlightsOn;
    this.vehicleRig.rootGroup.position.copy(this.carPosition);
    this.vehicleRig.rootGroup.rotation.y = this.carRotation;
    this.scene.add(this.vehicleRig.rootGroup);
  }

  private setupDestinationMarker() {
    this.destinationMarkerGroup = new THREE.Group();

    const beamGeo = new THREE.CylinderGeometry(0.45, 0.65, 65, 16);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide
    });
    this.destinationBeam = new THREE.Mesh(beamGeo, beamMat);
    this.destinationBeam.position.y = 32.5;
    this.destinationMarkerGroup.add(this.destinationBeam);

    const ringGeo = new THREE.RingGeometry(4.2, 5.8, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.1;
    this.destinationMarkerGroup.add(ring);

    const innerDisk = new THREE.Mesh(
      new THREE.CircleGeometry(4.1, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    innerDisk.rotation.x = -Math.PI / 2;
    innerDisk.position.y = 0.09;
    this.destinationMarkerGroup.add(innerDisk);

    this.destinationMarkerGroup.visible = false;
    this.scene.add(this.destinationMarkerGroup);
  }

  private createCurvedTrafficBodyGeo(len: number, wid: number, height: number, isAero: boolean): THREE.BufferGeometry {
    const hl = len / 2;
    const bevel = Math.min(0.14, wid * 0.08);
    const innerW = Math.max(0.3, wid - bevel * 2);
    const shape = new THREE.Shape();
    shape.moveTo(-hl + 0.08, 0);
    shape.lineTo(hl - 0.08, 0);
    shape.quadraticCurveTo(hl + 0.08, height * 0.36, hl - 0.06, height * (isAero ? 0.65 : 0.85));
    shape.quadraticCurveTo(hl * 0.55, height * 1.02, 0, height);
    shape.quadraticCurveTo(-hl * 0.65, height * 1.02, -hl + 0.08, height * (isAero ? 0.85 : 0.88));
    shape.quadraticCurveTo(-hl - 0.06, height * 0.45, -hl + 0.08, 0);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: innerW,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 10
    });
    geo.translate(0, 0, -innerW / 2);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  private setupTraffic() {
    // 40 Active Vehicles across 20 Distinct Curved Vehicle Types (2 of each type)
    const roadOffsets = [-252, -168, -84, 0, 84, 168, 252];
    const sedanColors = [0xef4444, 0x10b981, 0x3b82f6, 0x8b5cf6, 0x64748b, 0x06b6d4, 0xec4899];
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.5 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.2, metalness: 0.85 });
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const taxiSignMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const blueBeaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const redBeaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    for (let i = 0; i < 40; i++) {
      // 20 Distinct Vehicle Types (kind = 0..19)
      const kind = i % 20;
      const group = new THREE.Group();
      const wheels: THREE.Mesh[] = [];
      let beacons: [THREE.Mesh, THREE.Mesh] | undefined;

      let len = 4.4;
      let wid = 2.05;
      let wheelR = 0.38;
      let speed = 10 + (i % 5) * 1.9;
      let mass = 1.1;

      if (kind === 3) {
        // 3: Blue & White City Transit Bus (Curved nose & roof)
        len = 8.4; wid = 2.35; wheelR = 0.48; speed = 8.0; mass = 3.2;
        const busMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.3 });
        const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
        const lower = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len, wid, 1.35, false), busMat);
        lower.position.y = 0.38;
        lower.castShadow = !this.isSoftwareGl;
        const upper = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len * 0.94, wid * 0.94, 1.15, true), whiteMat);
        upper.position.y = 1.65;
        const winBand = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, len * 0.84, 4, 8), glassMat);
        winBand.rotation.x = Math.PI / 2;
        winBand.scale.set(wid * 1.48, 0.72, 1);
        winBand.position.y = 2.15;
        const acUnit = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 2.0, 4, 8), trimMat);
        acUnit.rotation.x = Math.PI / 2;
        acUnit.scale.set(3.2, 0.65, 1);
        acUnit.position.set(0, 2.9, 0);
        group.add(lower, upper, winBand, acUnit);
      } else if (kind === 10) {
        // 10: Yellow School Bus (Curved nose + rounded body)
        len = 7.8; wid = 2.3; wheelR = 0.46; speed = 8.4; mass = 3.0;
        const yellowBus = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
        const body = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len, wid, 2.1, false), yellowBus);
        body.position.y = 0.4;
        body.castShadow = !this.isSoftwareGl;
        const win = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len * 0.82, wid * 0.99, 0.66, true), glassMat);
        win.position.y = 1.68;
        const hood = new THREE.Mesh(this.createCurvedTrafficBodyGeo(1.45, wid * 0.86, 0.96, true), yellowBus);
        hood.position.set(0, 0.42, len / 2 + 0.42);
        group.add(body, win, hood);
      } else if (kind === 6) {
        // 6: Red Fire Engine with Rounded Cab & Flashing Beacons
        len = 7.4; wid = 2.35; wheelR = 0.48; speed = 15.0; mass = 3.1;
        const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.35 });
        const ladderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
        const body = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len, wid, 1.92, false), redMat);
        body.position.y = 0.42;
        body.castShadow = !this.isSoftwareGl;
        const wind = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.82, 0.68, 0.12), glassMat);
        wind.position.set(0, 1.74, len / 2 - 0.04);
        const ladder = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, len * 0.68, 4, 8), ladderMat);
        ladder.rotation.x = Math.PI / 2;
        ladder.scale.set(2.8, 0.65, 1);
        ladder.position.set(0, 2.48, -0.5);
        const bL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 4, 8), redBeaconMat.clone());
        bL.rotation.z = Math.PI / 2;
        bL.position.set(-0.5, 2.46, len / 2 - 0.55);
        const bR = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 4, 8), blueBeaconMat.clone());
        bR.rotation.z = Math.PI / 2;
        bR.position.set(0.5, 2.46, len / 2 - 0.55);
        beacons = [bL, bR];
        group.add(body, wind, ladder, bL, bR);
      } else if (kind === 7) {
        // 7: Green Garbage & Recycling Compactor Truck
        len = 6.2; wid = 2.25; wheelR = 0.46; speed = 7.8; mass = 2.7;
        const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
        const cab = new THREE.Mesh(this.createCurvedTrafficBodyGeo(1.85, wid * 0.9, 1.72, true), greenMat);
        cab.position.set(0, 0.42, 2.05);
        const wind = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.78, 0.62, 0.1), glassMat);
        wind.position.set(0, 1.65, 2.94);
        const hopper = new THREE.Mesh(this.createCurvedTrafficBodyGeo(4.1, wid, 2.15, false), greenMat);
        hopper.position.set(0, 0.45, -0.95);
        const yellowStripe = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.04, 0.24, 3.85), taxiSignMat);
        yellowStripe.position.set(0, 1.55, -0.95);
        group.add(cab, wind, hopper, yellowStripe);
      } else if (kind === 14) {
        // 14: Heavy Construction Dump Truck
        len = 6.0; wid = 2.3; wheelR = 0.48; speed = 8.2; mass = 2.8;
        const cabMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 });
        const bedMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65, metalness: 0.25 });
        const cab = new THREE.Mesh(this.createCurvedTrafficBodyGeo(1.75, wid * 0.9, 1.7, true), cabMat);
        cab.position.set(0, 0.44, 1.95);
        const wind = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.78, 0.58, 0.1), glassMat);
        wind.position.set(0, 1.68, 2.78);
        const bed = new THREE.Mesh(this.createCurvedTrafficBodyGeo(3.65, wid, 1.42, false), bedMat);
        bed.position.set(0, 0.72, -0.95);
        const dirt = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), trimMat);
        dirt.scale.set(0.95, 0.45, 1.65);
        dirt.position.set(0, 2.12, -0.95);
        group.add(cab, wind, bed, dirt);
      } else if (kind === 2 || kind === 8 || kind === 9 || kind === 15) {
        // 2: Box Truck, 8: Pizza Express Van, 9: Ice Cream Truck, 15: Armored Bank Van
        len = 5.4; wid = 2.15; wheelR = 0.43; speed = kind === 8 ? 12.2 : 9.2; mass = 2.1;
        const cabColor =
          kind === 8 ? 0xdc2626 : kind === 9 ? 0xf472b6 : kind === 15 ? 0x334155 : 0xf97316;
        const boxColor =
          kind === 8 ? 0xfef2f2 : kind === 9 ? 0xfdf2f8 : kind === 15 ? 0x475569 : 0xf8fafc;
        const cabMat = new THREE.MeshStandardMaterial({ color: cabColor, roughness: 0.35, metalness: 0.3 });
        const cargoMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.55 });
        const cab = new THREE.Mesh(this.createCurvedTrafficBodyGeo(1.78, wid * 0.92, 1.62, true), cabMat);
        cab.position.set(0, 0.42, 1.68);
        const wind = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.8, 0.62, 0.1), glassMat);
        wind.position.set(0, 1.56, 2.52);
        const box = new THREE.Mesh(this.createCurvedTrafficBodyGeo(3.4, wid, 2.02, false), cargoMat);
        box.position.set(0, 0.44, -0.9);
        group.add(cab, wind, box);

        if (kind === 8) {
          const sign = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.72, 4, 8), hlMat);
          sign.rotation.x = Math.PI / 2;
          sign.scale.set(2.2, 0.8, 1);
          sign.position.set(0, 2.66, 0.2);
          group.add(sign);
        } else if (kind === 9) {
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.42, 0.95, 12),
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 })
          );
          cone.position.set(0, 2.9, -0.2);
          cone.rotation.x = Math.PI;
          group.add(cone);
        } else if (kind === 15) {
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.04, 0.24, 3.2), rimMat);
          stripe.position.set(0, 1.35, -0.9);
          group.add(stripe);
        }
      } else if (kind === 5) {
        // 5: Emergency Ambulance (Curved aero van shell)
        len = 5.2; wid = 2.15; wheelR = 0.42; speed = 15.2; mass = 1.9;
        const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
        const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
        const body = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len, wid, 1.72, true), whiteMat);
        body.position.y = 0.4;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.04, 0.3, len * 0.94), redMat);
        stripe.position.y = 1.15;
        const wind = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.8, 0.56, 0.1), glassMat);
        wind.position.set(0, 1.56, len / 2 - 0.14);
        const bL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 8), blueBeaconMat.clone());
        bL.rotation.z = Math.PI / 2;
        bL.position.set(-0.35, 2.22, 1.3);
        const bR = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 8), redBeaconMat.clone());
        bR.rotation.z = Math.PI / 2;
        bR.position.set(0.35, 2.22, 1.3);
        beacons = [bL, bR];
        group.add(body, stripe, wind, bL, bR);
      } else if (kind === 16) {
        // 16: Express Delivery Scooter / Moped with Helmeted Rider
        len = 2.1; wid = 0.85; wheelR = 0.28; speed = 13.5; mass = 0.45;
        const scootMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
        const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.15, 6, 12), scootMat);
        hull.rotation.x = Math.PI / 2;
        hull.position.y = 0.55;
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.62), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        box.position.set(0, 1.05, -0.62);
        const rider = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.48, 6, 10), trimMat);
        rider.position.set(0, 1.15, 0.08);
        const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        helmet.position.set(0, 1.68, 0.12);
        group.add(hull, box, rider, helmet);
      } else if (kind === 13 || kind === 18) {
        // 13: 4x4 Pickup Truck | 18: Executive SUV Crossover (Curved fenders & sloped cabin)
        len = 4.9; wid = 2.12; wheelR = 0.44; speed = 11.4; mass = 1.65;
        const bodyMat = new THREE.MeshStandardMaterial({
          color: kind === 13 ? 0x1d4ed8 : 0x94a3b8,
          roughness: 0.32,
          metalness: 0.55
        });
        const base = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len, wid, 0.88, false), bodyMat);
        base.position.y = 0.42;
        const cabLen = kind === 13 ? 1.85 : 2.95;
        const cabZ = kind === 13 ? 0.55 : -0.35;
        const cabin = new THREE.Mesh(this.createCurvedTrafficBodyGeo(cabLen, wid * 0.84, 0.72, true), glassMat);
        cabin.position.set(0, 1.26, cabZ);
        const roof = new THREE.Mesh(this.createCurvedTrafficBodyGeo(cabLen * 0.78, wid * 0.8, 0.12, true), bodyMat);
        roof.position.set(0, 1.94, cabZ - 0.05);
        group.add(base, cabin, roof);
        if (kind === 13) {
          const roll = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 12, Math.PI), rimMat);
          roll.position.set(0, 1.25, -0.5);
          group.add(roll);
        }
      } else if (kind === 12) {
        // 12: Luxury Stretch Limousine (Curved stretch silhouette)
        len = 7.2; wid = 2.08; wheelR = 0.38; speed = 11.2; mass = 1.9;
        const limoMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.7 });
        const body = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len, wid, 0.74, true), limoMat);
        body.position.y = 0.36;
        const cabin = new THREE.Mesh(this.createCurvedTrafficBodyGeo(4.4, 1.76, 0.58, true), glassMat);
        cabin.position.set(0, 1.06, -0.2);
        const roof = new THREE.Mesh(this.createCurvedTrafficBodyGeo(3.6, 1.66, 0.12, true), limoMat);
        roof.position.set(0, 1.6, -0.2);
        group.add(body, cabin, roof);
      } else {
        // 0: Yellow Taxi, 1: Sedan, 4: Police Cruiser, 11: Sports Coupe, 17: V8 Muscle, 19: Open Convertible
        const isPolice = kind === 4;
        const isAero = kind === 11 || kind === 17 || kind === 19;
        const carColor = isPolice
          ? 0x0f172a
          : kind === 0
          ? 0xfacc15
          : kind === 11
          ? 0x10b981
          : kind === 17
          ? 0x7e22ce
          : kind === 19
          ? 0xf59e0b
          : sedanColors[(i + kind) % sedanColors.length];
        if (isAero) speed = 13.8;
        if (isPolice) speed = 15.2;

        const bodyMat = new THREE.MeshStandardMaterial({ color: carColor, roughness: 0.26, metalness: 0.58 });
        const body = new THREE.Mesh(this.createCurvedTrafficBodyGeo(len, wid, isAero ? 0.66 : 0.72, isAero), bodyMat);
        body.position.y = 0.36;
        body.castShadow = !this.isSoftwareGl;
        const fBump = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, wid * 0.85, 4, 8), trimMat);
        fBump.rotation.z = Math.PI / 2;
        fBump.position.set(0, 0.48, len / 2 + 0.04);
        const rBump = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, wid * 0.85, 4, 8), trimMat);
        rBump.rotation.z = Math.PI / 2;
        rBump.position.set(0, 0.48, -len / 2 - 0.04);
        group.add(body, fBump, rBump);

        if (kind === 19) {
          const seats = new THREE.Mesh(
            new THREE.BoxGeometry(1.48, 0.42, 1.25),
            new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })
          );
          seats.position.set(0, 1.04, -0.2);
          const wind = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.46, 0.08), glassMat);
          wind.position.set(0, 1.24, 0.65);
          wind.rotation.x = -0.4;
          group.add(seats, wind);
        } else {
          const cabin = new THREE.Mesh(this.createCurvedTrafficBodyGeo(2.05, 1.7, 0.56, true), glassMat);
          cabin.position.set(0, 1.04, -0.2);
          const roofMat = isPolice ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }) : bodyMat;
          const roof = new THREE.Mesh(this.createCurvedTrafficBodyGeo(1.45, 1.6, 0.12, true), roofMat);
          roof.position.set(0, 1.56, -0.22);
          group.add(cabin, roof);
        }

        if (kind === 0) {
          const taxiSign = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), taxiSignMat);
          taxiSign.rotation.z = Math.PI / 2;
          taxiSign.position.set(0, 1.78, -0.15);
          group.add(taxiSign);
        } else if (kind === 11) {
          const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.65, 4, 8), trimMat);
          wing.rotation.z = Math.PI / 2;
          wing.scale.set(0.6, 1, 2.2);
          wing.position.set(0, 1.22, -len / 2 + 0.25);
          group.add(wing);
        } else if (kind === 17) {
          const blower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 10), rimMat);
          blower.rotation.x = Math.PI / 2;
          blower.position.set(0, 1.16, 1.15);
          group.add(blower);
        } else if (isPolice) {
          const doorPanel = new THREE.Mesh(
            new THREE.BoxGeometry(wid + 0.03, 0.46, 1.6),
            new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
          );
          doorPanel.position.set(0, 0.72, -0.1);
          const bL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 4, 8), redBeaconMat.clone());
          bL.rotation.z = Math.PI / 2;
          bL.position.set(-0.32, 1.78, -0.2);
          const bR = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 4, 8), blueBeaconMat.clone());
          bR.rotation.z = Math.PI / 2;
          bR.position.set(0.32, 1.78, -0.2);
          beacons = [bL, bR];
          group.add(doorPanel, bL, bR);
        }
      }

      // Headlights & Taillights
      const hlOffsets = kind === 16 ? [0] : [-wid * 0.33, wid * 0.33];
      hlOffsets.forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hlMat);
        hl.scale.set(1.4, 0.75, 0.7);
        hl.position.set(lx, 0.78, len / 2 + 0.02);
        const tl = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 6), tlMat);
        tl.rotation.z = Math.PI / 2;
        tl.position.set(lx, 0.78, -len / 2 - 0.02);
        group.add(hl, tl);
      });

      // Wheels with Rims
      const wGeo = new THREE.CylinderGeometry(wheelR, wheelR, kind === 16 ? 0.16 : 0.28, 16);
      wGeo.rotateZ(Math.PI / 2);
      const rGeo = new THREE.CylinderGeometry(wheelR * 0.55, wheelR * 0.55, kind === 16 ? 0.18 : 0.3, 12);
      rGeo.rotateZ(Math.PI / 2);
      const axleZ = len * 0.32;
      const wheelCoords =
        kind === 16
          ? [[0, axleZ], [0, -axleZ]]
          : [
              [-wid / 2 - 0.02, axleZ],
              [wid / 2 + 0.02, axleZ],
              [-wid / 2 - 0.02, -axleZ],
              [wid / 2 + 0.02, -axleZ]
            ];
      wheelCoords.forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wGeo, wheelMat);
        w.position.set(wx, wheelR, wz);
        const r = new THREE.Mesh(rGeo, rimMat);
        w.add(r);
        group.add(w);
        wheels.push(w);
      });

      const isHorizontal = i % 2 === 0;
      const roadCoord = roadOffsets[i % roadOffsets.length];
      const laneSign = i % 4 < 2 ? 1 : -1;
      const laneOffset = laneSign * 5.8;
      const alongCoord = ((i * 71) % 600) - 300;

      const direction = isHorizontal
        ? new THREE.Vector3(laneSign, 0, 0)
        : new THREE.Vector3(0, 0, laneSign);

      if (isHorizontal) {
        group.position.set(alongCoord, 0, roadCoord + laneOffset);
        group.rotation.y = laneSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        group.position.set(roadCoord + laneOffset, 0, alongCoord);
        group.rotation.y = laneSign > 0 ? 0 : Math.PI;
      }

      this.scene.add(group);
      this.trafficCars.push({
        group,
        kind,
        speed,
        baseSpeed: speed,
        halfWid: wid * 0.52,
        halfLen: len * 0.52,
        mass,
        knockVx: 0,
        knockVz: 0,
        hitStun: 0,
        direction,
        wheels,
        beacons
      });
    }
  }

  private bindEvents() {
    this.keyDownHandler = (e: KeyboardEvent) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') this.inputs.accelerate = true;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') this.inputs.brake = true;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') this.inputs.steerLeft = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') this.inputs.steerRight = true;
      if (e.key === ' ') this.inputs.handbrake = true;
      if (e.key === 'Shift') this.inputs.boost = true;
      if ((e.key === 'c' || e.key === 'C') && !e.repeat) this.cycleCameraMode();
      if ((e.key === 'h' || e.key === 'H') && !e.repeat) this.honkHorn();
      if ((e.key === 'l' || e.key === 'L') && !e.repeat) this.toggleHeadlights();
      if ((e.key === 'f' || e.key === 'F') && !e.repeat) this.toggleExitEnterVehicle();
      if ((e.key === 'g' || e.key === 'G') && !e.repeat) this.pickupOrDropOrderBox();
    };

    this.keyUpHandler = (e: KeyboardEvent) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') this.inputs.accelerate = false;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') this.inputs.brake = false;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') this.inputs.steerLeft = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') this.inputs.steerRight = false;
      if (e.key === ' ') this.inputs.handbrake = false;
      if (e.key === 'Shift') this.inputs.boost = false;
    };

    this.blurHandler = () => {
      this.resetInputs();
      soundManager.stopDrivingLoops();
    };
    this.visibilityHandler = () => {
      if (document.hidden) {
        this.resetInputs();
        soundManager.stopDrivingLoops();
      }
    };

    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
    window.addEventListener('blur', this.blurHandler);
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  private onResize = () => {
    if (!this.container || this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timeoutId = window.setTimeout(cb, 80);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.isDisposed) return;

    const rawDelta = this.clock.getDelta();
    const dt = Math.min(rawDelta, 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Rolling FPS sampler
    this.fpsFrames += 1;
    this.fpsAccum += rawDelta;
    if (this.fpsAccum >= 0.45) {
      this.currentFps = Math.max(1, Math.round(this.fpsFrames / this.fpsAccum));
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    if (this.isOnFoot) {
      this.updatePlayerOnFoot(dt, elapsed);
    } else {
      this.updatePhysics(dt);
    }
    this.updateTraffic(dt, elapsed);
    this.updateCharacters(elapsed);
    this.updateCollectiblesAndTraps(dt, elapsed);
    this.updateCamera(dt);
    this.checkInteractions(dt);
    this.updateWeather(dt);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.animFrameId = requestAnimationFrame(this.tick);
    }
  };

  private updatePlayerOnFoot(dt: number, elapsed: number) {
    // 1. Turning (Buttons + Wheel/Joystick/Slider/Gyro analogSteer)
    let turnInput = this.inputs.analogSteer;
    if (this.inputs.steerLeft) turnInput += 1;
    if (this.inputs.steerRight) turnInput -= 1;
    turnInput = THREE.MathUtils.clamp(turnInput, -1, 1);
    if (this.invertSteer) turnInput = -turnInput;
    this.onFootRotation += turnInput * 3.2 * this.steeringSensitivity * dt;

    // 2. Walk / Sprint velocity
    const sprinting = this.inputs.boost;
    const maxWalk = sprinting ? 11.8 : 6.6;
    let targetSpeed = 0;
    if (this.inputs.accelerate || (sprinting && !this.inputs.brake)) {
      targetSpeed = maxWalk;
    } else if (this.inputs.brake) {
      targetSpeed = -4.0;
    }
    this.onFootSpeed = THREE.MathUtils.damp(this.onFootSpeed, targetSpeed, 12, dt);
    if (Math.abs(this.onFootSpeed) < 0.08) this.onFootSpeed = 0;

    // 3. Detailed Collision against buildings, props, parked car & moving traffic
    const dx = Math.sin(this.onFootRotation) * this.onFootSpeed * dt;
    const dz = Math.cos(this.onFootRotation) * this.onFootSpeed * dt;
    const pedRadius = 0.65;

    _nextPos.copy(this.onFootPosition);
    _testPosX.set(this.onFootPosition.x + dx, 0, this.onFootPosition.z);
    let hitX = false;
    for (let i = 0; i < this.buildings.length; i++) {
      if (this.buildings[i].distanceToPoint(_testPosX) < pedRadius) {
        hitX = true;
        break;
      }
    }
    if (!hitX) _nextPos.x += dx;

    _testPosZ.set(_nextPos.x, 0, this.onFootPosition.z + dz);
    let hitZ = false;
    for (let i = 0; i < this.buildings.length; i++) {
      if (this.buildings[i].distanceToPoint(_testPosZ) < pedRadius) {
        hitZ = true;
        break;
      }
    }
    if (!hitZ) _nextPos.z += dz;

    // Collide against own parked vehicle
    const carDiffX = wrapDelta(_nextPos.x - this.carPosition.x);
    const carDiffZ = wrapDelta(_nextPos.z - this.carPosition.z);
    const carDistSq = carDiffX * carDiffX + carDiffZ * carDiffZ;
    if (carDistSq > 0.001 && carDistSq < 2.2 * 2.2) {
      const d = Math.sqrt(carDistSq);
      const push = 2.2 - d;
      _nextPos.x += (carDiffX / d) * push;
      _nextPos.z += (carDiffZ / d) * push;
    }

    // Collide against live traffic vehicles on road
    for (let i = 0; i < this.activeTrafficCount; i++) {
      const tc = this.trafficCars[i];
      const tp = tc.group.position;
      const isHoriz = Math.abs(tc.direction.x) > 0.5;
      const rx = (isHoriz ? tc.halfLen : tc.halfWid) + pedRadius;
      const rz = (isHoriz ? tc.halfWid : tc.halfLen) + pedRadius;
      const dX = wrapDelta(_nextPos.x - tp.x);
      const dZ = wrapDelta(_nextPos.z - tp.z);
      if (Math.abs(dX) < rx && Math.abs(dZ) < rz) {
        const penX = rx - Math.abs(dX);
        const penZ = rz - Math.abs(dZ);
        if (penX < penZ) {
          _nextPos.x += (dX >= 0 ? 1 : -1) * (penX + 0.15);
        } else {
          _nextPos.z += (dZ >= 0 ? 1 : -1) * (penZ + 0.15);
        }
        tc.hitStun = Math.max(tc.hitStun, 0.5);
        this.cameraShake = Math.max(this.cameraShake, 0.25);
        if (performance.now() - this.lastCollisionSoundAt > 420) {
          this.lastCollisionSoundAt = performance.now();
          soundManager.playCollision();
          soundManager.playHorn();
        }
      }
    }

    this.odometerMeters += Math.hypot(_nextPos.x - this.onFootPosition.x, _nextPos.z - this.onFootPosition.z);

    // 4. Seamless infinite world wrap for courier & camera
    const wx = wrapCoord(_nextPos.x);
    if (wx.shift !== 0) {
      _nextPos.x = wx.value;
      this.sectorX += wx.sectorDelta;
      this.camera.position.x += wx.shift;
    }
    const wz = wrapCoord(_nextPos.z);
    if (wz.shift !== 0) {
      _nextPos.z = wz.value;
      this.sectorZ += wz.sectorDelta;
      this.camera.position.z += wz.shift;
    }

    this.onFootPosition.copy(_nextPos);

    if (this.playerCharRig) {
      this.playerCharRig.group.position.set(this.onFootPosition.x, 0.08, this.onFootPosition.z);
      this.playerCharRig.group.rotation.y = this.onFootRotation;
      animateCharacter(
        this.playerCharRig,
        elapsed * (sprinting ? 1.45 : 1.0),
        Math.abs(this.onFootSpeed) > 0.35 ? 'walking' : 'idle'
      );
    }

    if (this.parkedCarBeacon) {
      this.parkedCarBeacon.position.set(
        this.carPosition.x,
        3.6 + Math.sin(elapsed * 4) * 0.28,
        this.carPosition.z
      );
      this.parkedCarBeacon.rotation.y += 2.2 * dt;
    }

    // Footstep SFX rhythm
    if (Math.abs(this.onFootSpeed) > 0.5) {
      this.footstepTimer -= dt * (sprinting ? 1.55 : 1.0);
      if (this.footstepTimer <= 0) {
        this.footstepTimer = 0.34;
        soundManager.playFootstep();
      }
    } else {
      this.footstepTimer = 0.05;
    }
  }

  private updatePhysics(dt: number) {
    const tireFactor = Math.max(0.45, this.tireHealth / 100);
    const canAccelerate = (this.inputs.accelerate || this.inputs.boost) && this.currentFuel > 0;

    // Nitro boost activation & drain/recharge
    this.isBoosting =
      this.inputs.boost && this.nitroPercent > 1 && this.currentFuel > 0 && this.currentSpeed >= -0.5;
    if (this.isBoosting) {
      if (!this.wasBoosting) {
        soundManager.playNitroBoost();
      }
      const drainRate = 24 / this.nitroCapacityMultiplier;
      this.nitroPercent = Math.max(0, this.nitroPercent - drainRate * dt);
    } else {
      this.nitroPercent = Math.min(100, this.nitroPercent + 6.5 * dt);
    }
    this.wasBoosting = this.isBoosting;

    // 1. Longitudinal Acceleration, Braking & Smooth Stop-to-Reverse
    if (canAccelerate) {
      this.brakeStopCooldown = 0;
      const launchBoost = this.currentSpeed < 6 ? 1.25 : 1.0;
      const nitroMult = this.isBoosting ? 1.65 : 1.0;
      this.currentSpeed +=
        this.accelerationUnits * this.speedCheatMult * launchBoost * nitroMult * tireFactor * dt;
      this.currentFuel = Math.max(0, this.currentFuel - (this.isBoosting ? 0.24 : 0.16) * dt);
    } else if (this.inputs.brake) {
      if (this.currentSpeed > 0.35) {
        this.currentSpeed = Math.max(0, this.currentSpeed - this.brakeDecelUnits * dt);
        if (this.currentSpeed === 0) {
          this.brakeStopCooldown = 0.14;
        }
      } else if (this.brakeStopCooldown > 0) {
        this.brakeStopCooldown = Math.max(0, this.brakeStopCooldown - dt);
        this.currentSpeed = 0;
      } else {
        this.currentSpeed -= this.accelerationUnits * 0.72 * dt;
      }
    } else {
      this.brakeStopCooldown = 0;
      this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, 0, 2.2, dt);
      if (Math.abs(this.currentSpeed) < 0.08) this.currentSpeed = 0;
    }

    if (this.inputs.handbrake) {
      this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, 0, 2.8, dt);
    }

    const boostTopMult = this.isBoosting ? 1.28 : 1.0;
    const topFwd = this.maxSpeedUnits * this.speedCheatMult * boostTopMult * tireFactor;
    const topRev = -this.maxSpeedUnits * 0.42;
    this.currentSpeed = THREE.MathUtils.clamp(this.currentSpeed, topRev, topFwd);

    // 2. Smooth Progressive Steering Angle (Buttons + Analog Wheel / Joystick / Slider / Gyro)
    let targetSteer = this.inputs.analogSteer;
    if (this.inputs.steerLeft) targetSteer += 1;
    if (this.inputs.steerRight) targetSteer -= 1;
    targetSteer = THREE.MathUtils.clamp(targetSteer, -1, 1);
    if (this.invertSteer) targetSteer = -targetSteer;
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, targetSteer * this.steeringSensitivity, 13, dt);
    this.steerAngle = THREE.MathUtils.clamp(this.steerAngle, -1.25, 1.25);

    const speedNorm = Math.min(1, Math.abs(this.currentSpeed) / Math.max(1, this.maxSpeedUnits));
    const lowSpeedAuthority = Math.min(1, 0.32 + Math.abs(this.currentSpeed) / 6.0);
    const highSpeedStability = 1 - speedNorm * 0.24;
    const driftMultiplier = this.inputs.handbrake ? 1.42 : 1.0;

    if (Math.abs(this.currentSpeed) > 0.18) {
      const dir = this.currentSpeed >= 0 ? 1 : -1;
      this.carRotation +=
        this.steerAngle *
        this.turnRateRad *
        lowSpeedAuthority *
        highSpeedStability *
        dir *
        tireFactor *
        driftMultiplier *
        dt;

      if (Math.abs(this.steerAngle) > 0.2) {
        this.tireHealth = Math.max(
          0,
          this.tireHealth - 0.024 * Math.abs(this.currentSpeed) * 0.05 * this.tireWearMultiplier * dt
        );
      }
    }

    // 3. Detailed Collision Resolution against Map Buildings/Props & Traffic Cars
    const fwdX = Math.sin(this.carRotation);
    const fwdZ = Math.cos(this.carRotation);
    const dx = fwdX * this.currentSpeed * dt;
    const dz = fwdZ * this.currentSpeed * dt;
    const carRadius = this.activeVehicle?.type === 'scooter' ? 1.25 : 2.05;

    _nextPos.copy(this.carPosition);
    _testPosX.set(this.carPosition.x + dx, 0, this.carPosition.z);
    let hitX = false;
    for (let i = 0; i < this.buildings.length; i++) {
      if (this.buildings[i].distanceToPoint(_testPosX) < carRadius) {
        hitX = true;
        break;
      }
    }
    if (!hitX) _nextPos.x += dx;

    _testPosZ.set(_nextPos.x, 0, this.carPosition.z + dz);
    let hitZ = false;
    for (let i = 0; i < this.buildings.length; i++) {
      if (this.buildings[i].distanceToPoint(_testPosZ) < carRadius) {
        hitZ = true;
        break;
      }
    }
    if (!hitZ) _nextPos.z += dz;

    // Realistic Car-to-Car Oriented Box / Impulse Collision Physics
    let heaviestTrafficImpact = 0;
    const playerMass =
      this.activeVehicle?.type === 'scooter'
        ? 0.55
        : this.activeVehicle?.type === 'van' || this.activeVehicle?.type === 'suv' || this.activeVehicle?.type === 'pickup'
        ? 1.75
        : this.activeVehicle?.type === 'limo'
        ? 2.0
        : 1.2;

    for (let i = 0; i < this.activeTrafficCount; i++) {
      const tc = this.trafficCars[i];
      const tp = tc.group.position;
      const isHoriz = Math.abs(tc.direction.x) > 0.5;
      const rx = (isHoriz ? tc.halfLen : tc.halfWid) + carRadius * 0.85;
      const rz = (isHoriz ? tc.halfWid : tc.halfLen) + carRadius * 0.85;

      const diffX = wrapDelta(_nextPos.x - tp.x);
      const diffZ = wrapDelta(_nextPos.z - tp.z);

      if (Math.abs(diffX) < rx && Math.abs(diffZ) < rz) {
        const penX = rx - Math.abs(diffX);
        const penZ = rz - Math.abs(diffZ);
        let nx = 0;
        let nz = 0;
        let overlap = 0;
        if (penX < penZ) {
          nx = diffX >= 0 ? 1 : -1;
          overlap = penX;
        } else {
          nz = diffZ >= 0 ? 1 : -1;
          overlap = penZ;
        }

        const totalMass = playerMass + tc.mass;
        const playerShare = tc.mass / totalMass;
        const trafficShare = playerMass / totalMass;

        // Separate overlapping vehicles cleanly
        _nextPos.x += nx * (overlap * playerShare + 0.04);
        _nextPos.z += nz * (overlap * playerShare + 0.04);
        tp.x -= nx * (overlap * trafficShare + 0.04);
        tp.z -= nz * (overlap * trafficShare + 0.04);

        // Relative velocity along collision normal
        const pVx = fwdX * this.currentSpeed;
        const pVz = fwdZ * this.currentSpeed;
        const tVx = tc.direction.x * tc.speed + tc.knockVx;
        const tVz = tc.direction.z * tc.speed + tc.knockVz;
        const relVn = (pVx - tVx) * nx + (pVz - tVz) * nz;
        const impact = Math.max(Math.abs(this.currentSpeed) * 0.35, -relVn);

        if (relVn < 0 || impact > 3) {
          const restitution = 0.45;
          const j = (1 + restitution) * Math.max(2, impact);
          const pImpulse = j * (tc.mass / totalMass);
          const tImpulse = j * (playerMass / totalMass);

          // Knock the traffic car visibly along impact vector & stun its AI throttle briefly
          tc.knockVx = THREE.MathUtils.clamp(tc.knockVx - nx * tImpulse * 0.85, -18, 18);
          tc.knockVz = THREE.MathUtils.clamp(tc.knockVz - nz * tImpulse * 0.85, -18, 18);
          tc.hitStun = Math.max(tc.hitStun, 0.75);

          // Deflect player speed & apply glancing yaw spin based on cross-product
          const alignedDot = fwdX * nx + fwdZ * nz;
          const newSpeed = this.currentSpeed + alignedDot * pImpulse * 0.72;
          this.currentSpeed = THREE.MathUtils.clamp(
            newSpeed * (Math.abs(alignedDot) > 0.65 ? 0.58 : 0.84),
            topRev,
            topFwd
          );
          const crossYaw = fwdX * nz - fwdZ * nx;
          this.carRotation += crossYaw * Math.min(0.28, impact * 0.015);

          heaviestTrafficImpact = Math.max(heaviestTrafficImpact, impact);
        }
      }
    }

    this.odometerMeters += Math.hypot(_nextPos.x - this.carPosition.x, _nextPos.z - this.carPosition.z);

    // Seamless Infinite Toroidal City Wrap across +-336m
    const wx = wrapCoord(_nextPos.x);
    if (wx.shift !== 0) {
      _nextPos.x = wx.value;
      this.sectorX += wx.sectorDelta;
      this.camera.position.x += wx.shift;
    }
    const wz = wrapCoord(_nextPos.z);
    if (wz.shift !== 0) {
      _nextPos.z = wz.value;
      this.sectorZ += wz.sectorDelta;
      this.camera.position.z += wz.shift;
    }

    if (hitX || hitZ) {
      const impactSpeed = Math.abs(this.currentSpeed);
      if (impactSpeed > 4.5) {
        this.cameraShake = Math.min(0.55, Math.max(this.cameraShake, impactSpeed * 0.014));
        if (performance.now() - this.lastCollisionSoundAt > 340) {
          this.lastCollisionSoundAt = performance.now();
          soundManager.playCollision();
        }
      }
      // Glancing wall scrape vs head-on crash deflection
      if (hitX && !hitZ) {
        this.carRotation += (fwdZ >= 0 ? -1 : 1) * (fwdX >= 0 ? 1 : -1) * 0.04;
        this.currentSpeed *= 0.65;
      } else if (hitZ && !hitX) {
        this.carRotation += (fwdX >= 0 ? 1 : -1) * (fwdZ >= 0 ? 1 : -1) * 0.04;
        this.currentSpeed *= 0.65;
      } else {
        this.currentSpeed *= -0.25;
      }
      if (impactSpeed > 8) {
        this.tireHealth = Math.max(0, this.tireHealth - Math.min(2.2, impactSpeed * 0.045));
      }
    } else if (heaviestTrafficImpact > 3.5) {
      this.cameraShake = Math.min(0.65, Math.max(this.cameraShake, heaviestTrafficImpact * 0.018));
      if (heaviestTrafficImpact > 9) {
        this.tireHealth = Math.max(0, this.tireHealth - Math.min(2.8, heaviestTrafficImpact * 0.06));
      }
      if (performance.now() - this.lastCollisionSoundAt > 320) {
        this.lastCollisionSoundAt = performance.now();
        soundManager.playCollision();
        if (heaviestTrafficImpact > 10) {
          soundManager.playHorn();
        }
      }
    }

    this.carPosition.copy(_nextPos);

    // 4. Visual Vehicle Rig Updates
    if (this.vehicleRig) {
      this.vehicleRig.rootGroup.position.copy(this.carPosition);
      this.vehicleRig.rootGroup.rotation.y = this.carRotation;

      const visualWheelSteer = this.steerAngle * 0.48;
      this.vehicleRig.frontWheelPivots.forEach((pivot) => {
        pivot.rotation.y = visualWheelSteer;
      });

      const wheelSpinDelta = (this.currentSpeed * dt) / 0.42;
      this.vehicleRig.wheelSpinGroups.forEach((spinGrp) => {
        spinGrp.rotation.x += wheelSpinDelta;
      });

      const targetRoll = -this.steerAngle * (this.currentSpeed / Math.max(1, this.maxSpeedUnits)) * 0.065;
      const targetPitch = this.inputs.brake ? 0.035 : canAccelerate ? -0.025 : 0;
      this.vehicleRig.bodyTiltGroup.rotation.z = THREE.MathUtils.damp(
        this.vehicleRig.bodyTiltGroup.rotation.z,
        targetRoll,
        9,
        dt
      );
      this.vehicleRig.bodyTiltGroup.rotation.x = THREE.MathUtils.damp(
        this.vehicleRig.bodyTiltGroup.rotation.x,
        targetPitch,
        9,
        dt
      );

      const isBraking = this.inputs.brake || this.inputs.handbrake;
      this.vehicleRig.brakeLightMat.emissiveIntensity = isBraking ? 2.0 : 0.55;
      this.vehicleRig.nitroFlames.visible = this.isBoosting;
      if (this.isBoosting) {
        const pulse = 0.85 + Math.random() * 0.4;
        this.vehicleRig.nitroFlames.scale.set(1, 1, pulse);
      }
    }
  }

  private updateTraffic(dt: number, elapsed: number) {
    const flashBlue = Math.floor(elapsed * 8) % 2 === 0;
    for (let i = 0; i < this.activeTrafficCount; i++) {
      const tc = this.trafficCars[i];

      // Recover from collision hit-stun & check ahead in same lane
      if (tc.hitStun > 0) {
        tc.hitStun = Math.max(0, tc.hitStun - dt);
        tc.speed = THREE.MathUtils.damp(tc.speed, tc.baseSpeed * 0.2, 6, dt);
      } else {
        let targetLaneSpeed = tc.baseSpeed;
        for (let j = 0; j < this.activeTrafficCount; j++) {
          if (i === j) continue;
          const other = this.trafficCars[j];
          if (tc.direction.dot(other.direction) < 0.7) continue;
          const dX = wrapDelta(other.group.position.x - tc.group.position.x);
          const dZ = wrapDelta(other.group.position.z - tc.group.position.z);
          const forwardGap = dX * tc.direction.x + dZ * tc.direction.z;
          const lateralDist = Math.abs(dX * tc.direction.z - dZ * tc.direction.x);
          const safeGap = tc.halfLen + other.halfLen + 4.5;
          if (lateralDist < 2.2 && forwardGap > 0 && forwardGap < safeGap) {
            targetLaneSpeed = Math.min(targetLaneSpeed, other.speed * 0.7);
          }
        }
        tc.speed = THREE.MathUtils.damp(tc.speed, targetLaneSpeed, 3.5, dt);
      }

      tc.group.position.addScaledVector(tc.direction, tc.speed * dt);
      if (Math.abs(tc.knockVx) > 0.05 || Math.abs(tc.knockVz) > 0.05) {
        tc.group.position.x += tc.knockVx * dt;
        tc.group.position.z += tc.knockVz * dt;
        tc.knockVx = THREE.MathUtils.damp(tc.knockVx, 0, 5.5, dt);
        tc.knockVz = THREE.MathUtils.damp(tc.knockVz, 0, 5.5, dt);
      }

      const wheelSpin = (tc.speed * dt) / 0.4;
      for (let w = 0; w < tc.wheels.length; w++) {
        tc.wheels[w].rotation.x += wheelSpin;
      }

      if (tc.beacons) {
        (tc.beacons[0].material as THREE.MeshBasicMaterial).color.setHex(flashBlue ? 0xef4444 : 0x1e293b);
        (tc.beacons[1].material as THREE.MeshBasicMaterial).color.setHex(flashBlue ? 0x1e293b : 0x38bdf8);
      }

      if (tc.group.position.x >= HALF_PERIOD) tc.group.position.x -= WORLD_PERIOD;
      else if (tc.group.position.x < -HALF_PERIOD) tc.group.position.x += WORLD_PERIOD;
      if (tc.group.position.z >= HALF_PERIOD) tc.group.position.z -= WORLD_PERIOD;
      else if (tc.group.position.z < -HALF_PERIOD) tc.group.position.z += WORLD_PERIOD;
    }
  }

  private updateCharacters(elapsed: number) {
    for (let i = 0; i < this.pizzaShops.length; i++) {
      const shop = this.pizzaShops[i];
      animateCharacter(shop.chefRig, elapsed, 'chef');
      const s = 1 + Math.sin(elapsed * 3.5 + i) * 0.05;
      shop.pickupRingMesh.scale.set(s, s, 1);
    }

    for (let i = 0; i < this.helicopterRotors.length; i++) {
      this.helicopterRotors[i].rotation.y += 0.24;
    }

    for (let i = 0; i < this.walkingPedestrians.length; i++) {
      const wp = this.walkingPedestrians[i];
      const wave = Math.sin(elapsed * (wp.speed / wp.range) * 2.4 + wp.rig.phaseOffset);
      const slope = Math.cos(elapsed * (wp.speed / wp.range) * 2.4 + wp.rig.phaseOffset);
      if (wp.axis === 'x') {
        wp.rig.group.position.x = wp.baseX + wave * wp.range;
        wp.rig.group.rotation.y = slope >= 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        wp.rig.group.position.z = wp.baseZ + wave * wp.range;
        wp.rig.group.rotation.y = slope >= 0 ? 0 : Math.PI;
      }
      animateCharacter(wp.rig, elapsed, 'walking');
    }

    for (let i = 0; i < this.ambientCitizens.length; i++) {
      animateCharacter(this.ambientCitizens[i], elapsed, 'idle');
    }

    this.customerRigs.forEach((rig, orderId) => {
      const isActiveCustomer = orderId === this.activeOrderId;
      animateCharacter(rig, elapsed, isActiveCustomer ? 'waving' : 'idle');
    });

    if (this.destinationBeam && this.destinationMarkerGroup?.visible) {
      this.destinationBeam.rotation.y += 0.02;
    }
  }

  private updateCollectiblesAndTraps(dt: number, elapsed: number) {
    const activePos = this.isOnFoot ? this.onFootPosition : this.carPosition;

    // 1. Floating & spinning street pickups
    for (let i = 0; i < this.collectibles.length; i++) {
      const item = this.collectibles[i];
      if (item.cooldown > 0) {
        item.cooldown = Math.max(0, item.cooldown - dt);
        if (item.cooldown === 0) {
          item.mesh.visible = true;
        }
        continue;
      }

      item.mesh.rotation.y += 2.2 * dt;
      item.mesh.position.y = 1.25 + Math.sin(elapsed * 3.2 + i) * 0.2;

      if (wrapDist(activePos.x, activePos.z, item.position.x, item.position.z) < 3.4) {
        item.cooldown = 18;
        item.mesh.visible = false;

        let bonusCash = 0;
        if (item.kind === 'coin') {
          bonusCash = 15;
          soundManager.playCoinPickup();
        } else if (item.kind === 'nitro') {
          this.nitroPercent = Math.min(100, this.nitroPercent + 40);
          soundManager.playPowerupPickup();
        } else if (item.kind === 'repair') {
          this.tireHealth = Math.min(100, this.tireHealth + 25);
          soundManager.playRepair();
        } else if (item.kind === 'fuel') {
          this.currentFuel = Math.min(this.maxFuel, this.currentFuel + 15);
          soundManager.playRefuel();
        }

        this.onCollectItem?.(item.kind, bonusCash);
      }
    }

    // 2. Boulevard Speed Camera Radar Traps
    if (!this.isOnFoot) {
      const speedKmh = Math.round((Math.abs(this.currentSpeed) / 34) * 115);
      for (let i = 0; i < this.speedTraps.length; i++) {
        const trap = this.speedTraps[i];
        if (trap.cooldown > 0) {
          trap.cooldown = Math.max(0, trap.cooldown - dt);
          const flashColor = trap.cooldown > 13.7 ? 0xfef08a : 0x38bdf8;
          (trap.flashMesh.material as THREE.MeshBasicMaterial).color.setHex(flashColor);
          continue;
        }

        if (speedKmh >= 95 && wrapDist(this.carPosition.x, this.carPosition.z, trap.position.x, trap.position.z) < 9.5) {
          trap.cooldown = 14;
          (trap.flashMesh.material as THREE.MeshBasicMaterial).color.setHex(0xfef08a);
          soundManager.playSpeedTrapFlash();
          this.onSpeedTrapHit?.(10);
        }
      }
    }
  }

  private updateCamera(dt: number) {
    const activePos = this.isOnFoot ? this.onFootPosition : this.carPosition;
    const activeRot = this.isOnFoot ? this.onFootRotation : this.carRotation;

    let dist = this.isOnFoot ? 8.2 : 16.5;
    let height = this.isOnFoot ? 4.2 : 7.2;
    let lookAhead = this.isOnFoot ? 2.5 : 4.5;

    if (this.cameraMode === 'wide') {
      dist = this.isOnFoot ? 13 : 24;
      height = this.isOnFoot ? 6.5 : 12;
      lookAhead = this.isOnFoot ? 4 : 7;
    } else if (this.cameraMode === 'overhead') {
      dist = this.isOnFoot ? 8 : 14;
      height = this.isOnFoot ? 20 : 28;
      lookAhead = this.isOnFoot ? 3 : 6;
    }

    const targetCamX = activePos.x - Math.sin(this.autoCenterCamera ? activeRot : Math.PI / 2) * dist;
    const targetCamZ = activePos.z - Math.cos(this.autoCenterCamera ? activeRot : Math.PI / 2) * dist;
    const targetCamY = activePos.y + height;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 6.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 6.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 6.5, dt);

    const speedNorm = this.isOnFoot
      ? 0
      : Math.min(1, Math.abs(this.currentSpeed) / Math.max(1, this.maxSpeedUnits));
    const baseFov = this.cameraMode === 'overhead' ? 58 : 60 + this.cameraFovOffset;
    const targetFov = baseFov + speedNorm * 8 + (this.isBoosting ? 4 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.cameraShake > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.5;
      this.camera.position.z += (Math.random() - 0.5) * this.cameraShake;
      this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 12, dt);
    } else {
      this.cameraShake = 0;
    }

    _lookTarget.set(
      activePos.x + Math.sin(activeRot) * lookAhead,
      this.isOnFoot ? 1.5 : 2.1,
      activePos.z + Math.cos(activeRot) * lookAhead
    );
    this.camera.lookAt(_lookTarget);
  }

  private checkInteractions(dt: number) {
    const activePos = this.isOnFoot ? this.onFootPosition : this.carPosition;
    const activeRot = this.isOnFoot ? this.onFootRotation : this.carRotation;

    // Find nearest Pizza Shop Branch (using wrapped toroidal distance)
    let nearestShop: PizzaShopInstance | null = null;
    let distToNearestShop = 9999;
    for (let i = 0; i < this.pizzaShops.length; i++) {
      const sp = this.pizzaShops[i].pickupPos;
      const d = wrapDist(activePos.x, activePos.z, sp.x, sp.z);
      if (d < distToNearestShop) {
        distToNearestShop = d;
        nearestShop = this.pizzaShops[i];
      }
    }

    // Find nearest Gas Station
    let distToNearestGas = 9999;
    for (let i = 0; i < this.gasStationPositions.length; i++) {
      const gp = this.gasStationPositions[i];
      const d = wrapDist(activePos.x, activePos.z, gp.x, gp.z);
      if (d < distToNearestGas) {
        distToNearestGas = d;
      }
    }

    const distToDest = this.destinationPos
      ? wrapDist(activePos.x, activePos.z, this.destinationPos.x, this.destinationPos.z)
      : 999;

    const distToCounter = this.pickupCounterPos
      ? wrapDist(activePos.x, activePos.z, this.pickupCounterPos.x, this.pickupCounterPos.z)
      : 999;

    const distToCar = this.isOnFoot
      ? wrapDist(this.onFootPosition.x, this.onFootPosition.z, this.carPosition.x, this.carPosition.z)
      : 0;

    const isNearPizzaShop = distToNearestShop < 15;
    const isNearGasStation = distToNearestGas < 16;
    const isNearDestination = distToDest < 13.5;
    const isNearPickupCounter = this.orderCarryStage === 'at_shop' && distToCounter <= 5.5;
    const isNearCustomerDrop = this.isOnFoot && this.orderCarryStage === 'in_hands' && distToDest <= 5.5;

    // On-foot automatic pickup when walking directly onto shop counter
    if (this.isOnFoot && this.orderCarryStage === 'at_shop' && distToCounter < 2.6) {
      this.orderCarryStage = 'in_hands';
      this.syncPizzaBoxVisibility();
      soundManager.playOvenReady();
    }

    // On-foot automatic drop & handoff when walking onto customer mat with boxes
    if (this.isOnFoot && this.orderCarryStage === 'in_hands' && distToDest < 2.8) {
      this.completeDeliveryDrop();
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer < 0.05) return;
    this.hudEmitTimer = 0;

    const speedKmh = this.isOnFoot
      ? Math.round(Math.abs(this.onFootSpeed) * 3.6)
      : Math.round((Math.abs(this.currentSpeed) / 34) * 115);
    const rpm = this.isOnFoot
      ? 0
      : Math.round(900 + (speedKmh / (this.activeVehicle?.topSpeed || 115)) * 6200);
    const currentGear = this.isOnFoot
      ? Math.abs(this.onFootSpeed) > 8.5
        ? 'RUN'
        : Math.abs(this.onFootSpeed) > 0.4
        ? 'WLK'
        : 'STN'
      : this.currentSpeed < -0.5
      ? 'R'
      : speedKmh < 3
      ? 'N'
      : 'D';

    if (!this.isOnFoot && currentGear !== this.prevGear) {
      this.prevGear = currentGear;
      soundManager.playGearShift();
    }

    if (this.isOnFoot) {
      soundManager.stopDrivingLoops();
    } else {
      soundManager.updateDrivingTelemetry(
        true,
        speedKmh,
        this.inputs.accelerate || this.isBoosting,
        this.inputs.brake || this.inputs.handbrake,
        this.activeVehicle?.type || 'sedan'
      );
    }

    const navTarget =
      this.customWaypoint ??
      (this.orderCarryStage === 'at_shop' && this.pickupCounterPos
        ? this.pickupCounterPos
        : this.destinationPos) ??
      nearestShop?.pickupPos ??
      { x: -42, z: -9 };
    const dx = wrapDelta(navTarget.x - activePos.x);
    const dz = wrapDelta(navTarget.z - activePos.z);
    const worldAngleToTarget = Math.atan2(dx, dz);
    const relRad = worldAngleToTarget - activeRot;
    const targetRelativeBearingDeg = Math.round((-relRad * 180) / Math.PI);

    if (this.onStateUpdate) {
      this.onStateUpdate({
        speedKmh,
        rpm,
        fuel: Math.round(this.currentFuel),
        maxFuel: this.maxFuel,
        tireHealth: Math.round(this.tireHealth),
        nitroPercent: Math.round(this.nitroPercent),
        isBoosting: this.isBoosting,
        headlightsOn: this.headlightsOn,
        isOnFoot: this.isOnFoot,
        canEnterVehicle: this.isOnFoot && distToCar <= 6.5,
        distanceToCar: Math.round(distToCar),
        orderCarryStage: this.orderCarryStage,
        isNearPickupCounter,
        isNearCustomerDrop,
        pickupCounterPosition: this.pickupCounterPos
          ? { x: this.pickupCounterPos.x, z: this.pickupCounterPos.z }
          : null,
        fps: this.currentFps,
        sectorX: this.sectorX,
        sectorZ: this.sectorZ,
        odometerKm: Math.round(this.odometerMeters / 10) / 100,
        distanceToDestination: Math.round(distToDest),
        distanceToShop: Math.round(distToNearestShop),
        nearestShopId: nearestShop?.id || 'shop_central',
        nearestShopName: nearestShop?.name || 'Pizza Express',
        targetRelativeBearingDeg,
        isNearPizzaShop,
        isNearGasStation,
        isNearDestination,
        currentGear,
        compassAngle: Math.round(((activeRot * 180) / Math.PI) % 360),
        cameraMode: this.cameraMode,
        playerPosition: { x: activePos.x, z: activePos.z },
        parkedCarPosition: { x: this.carPosition.x, z: this.carPosition.z },
        pizzaShopPositions: this.pizzaShops.map((s) => ({
          id: s.id,
          name: s.name,
          x: s.pickupPos.x,
          z: s.pickupPos.z
        })),
        gasStationPositions: this.gasStationPositions.map((g) => ({ x: g.x, z: g.z })),
        destinationPosition: this.destinationPos
          ? { x: this.destinationPos.x, z: this.destinationPos.z }
          : null,
        customWaypoint: this.customWaypoint,
        trafficPositions: this.trafficCars.slice(0, this.activeTrafficCount).map((tc) => ({
          x: tc.group.position.x,
          z: tc.group.position.z,
          kind: tc.kind
        })),
        pedestrianPositions: this.walkingPedestrians.map((wp) => ({
          x: wp.rig.group.position.x,
          z: wp.rig.group.position.z
        }))
      });
    }
  }

  public dispose() {
    this.isDisposed = true;
    soundManager.stopDrivingLoops();
    if (this.animFrameId !== null) cancelAnimationFrame(this.animFrameId);
    if (this.timeoutId !== null) clearTimeout(this.timeoutId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
    window.removeEventListener('blur', this.blurHandler);
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.renderer.domElement && this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
