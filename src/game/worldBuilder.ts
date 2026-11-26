import * as THREE from 'three';
import { CharacterRig, createDetailedCharacter } from './characterBuilder';

import glassCurtainUrl from '../assets/images/building_glass_curtain_1795587519621.jpg';
import brickLoftUrl from '../assets/images/building_brick_loft_1795587520648.jpg';
import modernConcreteUrl from '../assets/images/building_modern_concrete_1795587520143.jpg';
import stoneClassicUrl from '../assets/images/building_stone_classic_1795587520142.jpg';

export interface WalkingPedestrian {
  rig: CharacterRig;
  baseX: number;
  baseZ: number;
  axis: 'x' | 'z';
  range: number;
  speed: number;
}

export interface StreetCollectible {
  id: string;
  kind: 'coin' | 'nitro' | 'repair' | 'fuel';
  mesh: THREE.Group;
  position: THREE.Vector3;
  cooldown: number;
}

export interface SpeedCameraTrap {
  id: string;
  position: THREE.Vector3;
  flashMesh: THREE.Mesh;
  cooldown: number;
}

export interface PizzaShopInstance {
  id: string;
  name: string;
  pickupPos: THREE.Vector3;
  chefRig: CharacterRig;
  pickupRingMesh: THREE.Mesh;
}

export interface WorldBuildResult {
  buildings: THREE.Box3[];
  pizzaShops: PizzaShopInstance[];
  gasStationPositions: THREE.Vector3[];
  walkingPedestrians: WalkingPedestrian[];
  ambientCitizens: CharacterRig[];
  collectibles: StreetCollectible[];
  speedTraps: SpeedCameraTrap[];
  helicopterRotors: THREE.Group[];
}

function createSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  accentColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, 512, 18);
    ctx.fillRect(0, 142, 512, 18);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 68);

    ctx.fillStyle = '#fef08a';
    ctx.font = '700 22px sans-serif';
    ctx.fillText(subtitle, 256, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 6000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.16)';
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(110, 0, 48, 512);
    ctx.fillRect(185, 0, 48, 512);
    ctx.fillRect(280, 0, 48, 512);
    ctx.fillRect(355, 0, 48, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 36);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSidewalkTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBuildingTextureSet(maxAnisotropy: number): THREE.Texture[] {
  const loader = new THREE.TextureLoader();
  const urls = [glassCurtainUrl, brickLoftUrl, modernConcreteUrl, stoneClassicUrl];
  return urls.map((url) => {
    const tex = loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAnisotropy;
    return tex;
  });
}

export function buildCityWorld(scene: THREE.Scene, maxAnisotropy: number): WorldBuildResult {
  const buildings: THREE.Box3[] = [];
  const pizzaShops: PizzaShopInstance[] = [];
  const gasStationPositions: THREE.Vector3[] = [];
  const walkingPedestrians: WalkingPedestrian[] = [];
  const ambientCitizens: CharacterRig[] = [];
  const collectibles: StreetCollectible[] = [];
  const speedTraps: SpeedCameraTrap[] = [];
  const helicopterRotors: THREE.Group[] = [];

  const baseBuildingTextures = createBuildingTextureSet(maxAnisotropy);
  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  const sidewalkTex = createSidewalkTileTexture(maxAnisotropy);

  // 1. Base Ground Plane (covers periodic wrap + horizon seamlessly)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92, metalness: 0.02 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const gridCount = 8;
  const blockSize = 60;
  const roadWidth = 24;
  const pitch = blockSize + roadWidth; // 84 (672m seamless periodic world)

  const hRoadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.78, metalness: 0.04 });
  const vAsphaltTex = asphaltTex.clone();
  vAsphaltTex.needsUpdate = true;
  const vRoadMat = new THREE.MeshStandardMaterial({ map: vAsphaltTex, roughness: 0.78, metalness: 0.04 });

  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const whitePaintMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.88, metalness: 0.02 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const manholeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.75 });

  // 2. Road Grid + Markings extending seamlessly across buffer rings
  const hCenterGeo = new THREE.PlaneGeometry(18, 0.25);
  const vCenterGeo = new THREE.PlaneGeometry(0.25, 18);
  const hDashGeo = new THREE.PlaneGeometry(6.5, 0.24);
  const vDashGeo = new THREE.PlaneGeometry(0.24, 6.5);

  for (let i = -7; i <= 7; i++) {
    const offset = i * pitch;

    const hRoad = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, 1600), hRoadMat);
    hRoad.rotation.x = -Math.PI / 2;
    hRoad.rotation.z = Math.PI / 2;
    hRoad.position.set(0, 0.04, offset);
    hRoad.receiveShadow = true;
    scene.add(hRoad);

    const vRoad = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, 1600), vRoadMat);
    vRoad.rotation.x = -Math.PI / 2;
    vRoad.position.set(offset, 0.06, 0);
    vRoad.receiveShadow = true;
    scene.add(vRoad);

    if (Math.abs(i) <= 5) {
      for (let d = -520; d < 520; d += 24) {
        if (Math.abs(d % pitch) < 16) continue;

        [-0.35, 0.35].forEach((dy) => {
          const hCenter = new THREE.Mesh(hCenterGeo, yellowLineMat);
          hCenter.rotation.x = -Math.PI / 2;
          hCenter.position.set(d, 0.08, offset + dy);
          scene.add(hCenter);

          const vCenter = new THREE.Mesh(vCenterGeo, yellowLineMat);
          vCenter.rotation.x = -Math.PI / 2;
          vCenter.position.set(offset + dy, 0.08, d);
          scene.add(vCenter);
        });

        [-6.5, 6.5].forEach((laneOff) => {
          const hDash = new THREE.Mesh(hDashGeo, whitePaintMat);
          hDash.rotation.x = -Math.PI / 2;
          hDash.position.set(d, 0.08, offset + laneOff);
          scene.add(hDash);

          const vDash = new THREE.Mesh(vDashGeo, whitePaintMat);
          vDash.rotation.x = -Math.PI / 2;
          vDash.position.set(offset + laneOff, 0.08, d);
          scene.add(vDash);
        });

        if (Math.abs(i) <= 2 && Math.abs(d) < 220 && d % 48 === 0) {
          const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.05, 12), manholeMat);
          mh.position.set(d + 4, 0.06, offset + 4.5);
          scene.add(mh);

          const drain = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.7), manholeMat);
          drain.position.set(d - 5, 0.06, offset - 10.9);
          scene.add(drain);
        }
      }
    }
  }

  // Intersections, Crosswalks & Traffic Signals
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.32 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const amberGlowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const greenGlowMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -2; iz <= 2; iz++) {
      const cx = ix * pitch;
      const cz = iz * pitch;

      for (let s = -9; s <= 9; s += 3) {
        const cwNorth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.6), whitePaintMat);
        cwNorth.rotation.x = -Math.PI / 2;
        cwNorth.position.set(cx + s, 0.08, cz - 14.5);
        const cwSouth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.6), whitePaintMat);
        cwSouth.rotation.x = -Math.PI / 2;
        cwSouth.position.set(cx + s, 0.08, cz + 14.5);
        const cwWest = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.4), whitePaintMat);
        cwWest.rotation.x = -Math.PI / 2;
        cwWest.position.set(cx - 14.5, 0.08, cz + s);
        const cwEast = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.4), whitePaintMat);
        cwEast.rotation.x = -Math.PI / 2;
        cwEast.position.set(cx + 14.5, 0.08, cz + s);
        scene.add(cwNorth, cwSouth, cwWest, cwEast);
      }

      const stopN = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.6), whitePaintMat);
      stopN.rotation.x = -Math.PI / 2;
      stopN.position.set(cx - 5.5, 0.08, cz - 17.5);
      const stopS = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.6), whitePaintMat);
      stopS.rotation.x = -Math.PI / 2;
      stopS.position.set(cx + 5.5, 0.08, cz + 17.5);
      scene.add(stopN, stopS);

      if (Math.abs(ix) <= 1 && Math.abs(iz) <= 1) {
        const tlGroup = new THREE.Group();
        tlGroup.position.set(cx + 13.5, 0.24, cz - 13.5);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 6.4, 8), poleMat);
        post.position.y = 3.2;
        post.castShadow = true;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 0.22), poleMat);
        arm.position.set(-2.4, 6.1, 0);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.55), housingMat);
        head.position.set(-4.2, 5.5, 0);
        const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), redGlowMat);
        rBulb.position.set(-4.2, 6.0, 0.26);
        const aBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), amberGlowMat);
        aBulb.position.set(-4.2, 5.5, 0.26);
        const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), greenGlowMat);
        gBulb.position.set(-4.2, 5.0, 0.26);
        tlGroup.add(post, arm, head, rBulb, aBulb, gBulb);
        scene.add(tlGroup);
      }
    }
  }

  // Shared materials for city props
  const lampGlowMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.8 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 });
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.35 });
  const mailboxMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.3 });
  const binMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const shelterGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.1,
    metalness: 0.25,
    transparent: true,
    opacity: 0.5
  });

  const styleConfigs = [
    {
      texIndex: 0,
      podiumColor: 0x1e293b,
      trimColor: 0x64748b,
      tint: 0xffffff,
      roughness: 0.18,
      metalness: 0.55,
      hasSetback: true,
      hasSpire: true,
      hasWaterTower: false,
      hasHVAC: false,
      hasFins: false,
      hasCornice: false
    },
    {
      texIndex: 1,
      podiumColor: 0x44403c,
      trimColor: 0xd6d3d1,
      tint: 0xffffff,
      roughness: 0.82,
      metalness: 0.05,
      hasSetback: false,
      hasSpire: false,
      hasWaterTower: true,
      hasHVAC: false,
      hasFins: false,
      hasCornice: false
    },
    {
      texIndex: 2,
      podiumColor: 0x334155,
      trimColor: 0xb45309,
      tint: 0xffffff,
      roughness: 0.62,
      metalness: 0.12,
      hasSetback: false,
      hasSpire: false,
      hasWaterTower: false,
      hasHVAC: true,
      hasFins: true,
      hasCornice: false
    },
    {
      texIndex: 3,
      podiumColor: 0x57534e,
      trimColor: 0xd97706,
      tint: 0xffffff,
      roughness: 0.7,
      metalness: 0.08,
      hasSetback: true,
      hasSpire: false,
      hasWaterTower: false,
      hasHVAC: false,
      hasFins: false,
      hasCornice: true
    }
  ];

  const storefrontNames = [
    { title: 'CITY CAFE', sub: 'ESPRESSO · PASTRY', bg: '#0f766e', accent: '#5eead4' },
    { title: 'FRESH MARKET', sub: 'ORGANIC GROCERY', bg: '#15803d', accent: '#fde047' },
    { title: 'METRO BAKERY', sub: 'ARTISAN BREADS', bg: '#b45309', accent: '#fef08a' },
    { title: 'GRAND HOTEL', sub: '24H SUITES & SPA', bg: '#1d4ed8', accent: '#93c5fd' },
    { title: 'APEX FITNESS', sub: 'CLUB & WELLNESS', bg: '#7e22ce', accent: '#e9d5ff' }
  ];
  const storefrontTextures = storefrontNames.map((s) =>
    createSignTexture(s.title, s.sub, s.bg, s.accent, maxAnisotropy)
  );

  const billboardAds = [
    createSignTexture('PIZZA EXPRESS', '4 CITY BRANCHES NOW OPEN!', '#dc2626', '#facc15', maxAnisotropy),
    createSignTexture('TURBO GARAGE', '10 CARS · TEST DRIVE TODAY', '#0284c7', '#38bdf8', maxAnisotropy),
    createSignTexture('NITRO FUEL', 'REFILL & REPAIR AT PITSTOP', '#047857', '#34d399', maxAnisotropy)
  ];

  const addTexturedBuilding = (
    cx: number,
    cz: number,
    width: number,
    depth: number,
    height: number,
    styleIdx: number,
    shadeSeed: number,
    hasHelipad: boolean
  ) => {
    const style = styleConfigs[styleIdx % styleConfigs.length];
    const bGroup = new THREE.Group();
    bGroup.position.set(cx, 0.24, cz);

    const podiumMat = new THREE.MeshStandardMaterial({ color: style.podiumColor, roughness: 0.65, metalness: 0.2 });
    const podiumH = Math.min(5.2, Math.max(3.6, height * 0.14));
    const podium = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, podiumH, depth + 0.8), podiumMat);
    podium.position.y = podiumH / 2;
    podium.castShadow = true;
    podium.receiveShadow = true;
    bGroup.add(podium);

    const lobbyGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.6, clearcoat: 1.0 });
    const lobbyBand = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, podiumH * 0.64, depth + 0.95), lobbyGlassMat);
    lobbyBand.position.y = podiumH * 0.42;
    bGroup.add(lobbyBand);

    const canopyMat = new THREE.MeshStandardMaterial({ color: style.trimColor, roughness: 0.5, metalness: 0.35 });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(Math.min(9.5, width * 0.45), 0.32, 2.6), canopyMat);
    canopy.position.set(0, podiumH * 0.78, depth / 2 + 1.4);
    canopy.castShadow = true;
    bGroup.add(canopy);

    const facadeTex = baseBuildingTextures[style.texIndex].clone();
    facadeTex.needsUpdate = true;
    facadeTex.repeat.set(Math.max(1, Math.round(width / 14)), Math.max(1, Math.round(height / 15)));

    const shadeShift = 0.88 + shadeSeed * 0.16;
    const facadeMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      color: new THREE.Color(style.tint).multiplyScalar(shadeShift),
      roughness: style.roughness,
      metalness: style.metalness
    });
    const roofCapMat = new THREE.MeshStandardMaterial({ color: style.podiumColor, roughness: 0.75 });

    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      [facadeMat, facadeMat, roofCapMat, roofCapMat, facadeMat, facadeMat]
    );
    tower.position.y = podiumH + height / 2;
    tower.castShadow = true;
    tower.receiveShadow = true;
    bGroup.add(tower);

    const towerTopY = podiumH + height;

    if (style.hasSetback && width >= 18 && depth >= 18) {
      const setbackH = 7 + shadeSeed * 9;
      const setbackTex = baseBuildingTextures[style.texIndex].clone();
      setbackTex.needsUpdate = true;
      setbackTex.repeat.set(Math.max(1, Math.round((width * 0.68) / 14)), 1);
      const setbackMat = new THREE.MeshStandardMaterial({ map: setbackTex, roughness: style.roughness, metalness: style.metalness });
      const setback = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.68, setbackH, depth * 0.68),
        [setbackMat, setbackMat, roofCapMat, roofCapMat, setbackMat, setbackMat]
      );
      setback.position.y = towerTopY + setbackH / 2;
      setback.castShadow = true;
      bGroup.add(setback);

      if (style.hasSpire) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.55, 10, 8), poleMat);
        spire.position.y = towerTopY + setbackH + 5;
        bGroup.add(spire);
      }
    }

    if (style.hasCornice) {
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 1.4, 1.2, depth + 1.4), canopyMat);
      cornice.position.y = towerTopY + 0.45;
      bGroup.add(cornice);
    }

    if (style.hasFins && width >= 18) {
      const finMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55 });
      for (let fx = -width * 0.34; fx <= width * 0.34; fx += Math.max(4.5, width * 0.25)) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.75, height, 1.1), finMat);
        fin.position.set(fx, podiumH + height / 2, depth / 2 + 0.25);
        bGroup.add(fin);
      }
    }

    if (style.hasWaterTower && width >= 16) {
      const wtGroup = new THREE.Group();
      wtGroup.position.set(width * 0.2, towerTopY, -depth * 0.2);
      const wtTank = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.6, 12), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }));
      wtTank.position.y = 3.4;
      const wtCap = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.3, 12), poleMat);
      wtCap.position.y = 5.8;
      const wtLegs = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.9, 2.8), poleMat);
      wtLegs.position.y = 0.95;
      wtGroup.add(wtTank, wtCap, wtLegs);
      bGroup.add(wtGroup);
    }

    if (style.hasHVAC) {
      const hvacMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.5 });
      [-Math.min(4, width * 0.2), Math.min(4, width * 0.2)].forEach((hx) => {
        const unit = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 3.4), hvacMat);
        unit.position.set(hx, towerTopY + 0.9, 0);
        bGroup.add(unit);
      });
    }

    if (hasHelipad && width >= 22 && depth >= 22) {
      const padBase = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.2, 0.5, 20), poleMat);
      padBase.position.y = towerTopY + 0.3;
      const padRing = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.1, 20), yellowLineMat);
      padRing.rotation.x = -Math.PI / 2;
      padRing.position.y = towerTopY + 0.58;
      bGroup.add(padBase, padRing);

      // Parked Helicopter on Helipad with spinning rotor!
      if (helicopterRotors.length < 2) {
        const heli = new THREE.Group();
        heli.position.set(0, towerTopY + 1.25, 0);
        const hBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 4.8), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.5 }));
        const hTail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 3.8), poleMat);
        hTail.position.set(0, 0.2, -4.0);
        const hGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 1.4), shelterGlassMat);
        hGlass.position.set(0, 0.1, 2.0);
        const rotorHub = new THREE.Group();
        rotorHub.position.set(0, 1.25, 0);
        const blade1 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, 0.38), housingMat);
        const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 8.5), housingMat);
        rotorHub.add(blade1, blade2);
        heli.add(hBody, hTail, hGlass, rotorHub);
        bGroup.add(heli);
        helicopterRotors.push(rotorHub);
      }
    }

    scene.add(bGroup);
    buildings.push(
      new THREE.Box3(
        new THREE.Vector3(cx - width / 2 - 0.4, 0, cz - depth / 2 - 0.4),
        new THREE.Vector3(cx + width / 2 + 0.4, towerTopY + 10, cz + depth / 2 + 0.4)
      )
    );
  };

  const addCornerStorefront = (cx: number, cz: number, width: number, depth: number, storeIdx: number) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(cx, 0.24, cz);
    const cfg = storefrontNames[storeIdx % storefrontNames.length];
    const signTex = storefrontTextures[storeIdx % storefrontTextures.length];

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: cfg.bg, roughness: 0.55 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.6 });

    const h = 10.5;
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, h, depth), wallMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    sGroup.add(body);

    const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 1.0, depth + 0.6), trimMat);
    roofParapet.position.y = h + 0.5;
    sGroup.add(roofParapet);

    const windowBand = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 3.8, depth + 0.15), glassMat);
    windowBand.position.y = 2.4;
    sGroup.add(windowBand);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.35, 2.4), trimMat);
    awning.position.set(0, 5.2, depth / 2 + 1.1);
    awning.rotation.x = 0.22;
    awning.castShadow = true;
    sGroup.add(awning);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(14, width * 0.82), 3.0, 0.6),
      [trimMat, trimMat, trimMat, trimMat, new THREE.MeshStandardMaterial({ map: signTex, emissive: 0x1e293b, emissiveIntensity: 0.22 }), trimMat]
    );
    signBoard.position.set(0, 8.2, depth / 2 + 0.32);
    sGroup.add(signBoard);

    const tableMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const umbMat = new THREE.MeshStandardMaterial({ color: cfg.bg, roughness: 0.6, side: THREE.DoubleSide });
    [-width * 0.25, width * 0.25].forEach((tx) => {
      const table = new THREE.Group();
      table.position.set(tx, 0, depth / 2 + 2.3);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 12), tableMat);
      top.position.y = 0.85;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.85, 8), poleMat);
      leg.position.y = 0.42;
      const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 8), poleMat);
      umbPole.position.y = 1.9;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.6, 10), umbMat);
      canopy.position.y = 2.95;
      canopy.castShadow = true;
      table.add(top, leg, umbPole, canopy);
      sGroup.add(table);
    });

    scene.add(sGroup);
    buildings.push(
      new THREE.Box3(
        new THREE.Vector3(cx - width / 2 - 0.4, 0, cz - depth / 2 - 0.4),
        new THREE.Vector3(cx + width / 2 + 0.4, h + 2, cz + depth / 2 + 0.4)
      )
    );
  };

  // Pizza Shop Locations across the 4 quadrants
  const shopPlacements: Record<string, { id: string; name: string; sub: string; awningHex: string; stripeColor: number; accent: string }> = {
    '-1,-1': { id: 'shop_central', name: 'PIZZA EXPRESS', sub: 'CENTRAL KITCHEN · ORDER BAY', awningHex: '#dc2626', stripeColor: 0xe11d48, accent: '#facc15' },
    '1,0': { id: 'shop_napoli', name: 'NAPOLI WOOD-FIRED', sub: 'DOWNTOWN EAST · BRICK OVEN', awningHex: '#ea580c', stripeColor: 0xf97316, accent: '#fef08a' },
    '-2,0': { id: 'shop_roma', name: 'ROMA SLICE & GRILL', sub: 'WESTSIDE PLAZA · 24H PICKUP', awningHex: '#15803d', stripeColor: 0x16a34a, accent: '#fef08a' },
    '0,-2': { id: 'shop_metro', name: 'METRO CRUST', sub: 'UPTOWN EXPRESS · FAST HOT BOX', awningHex: '#0284c7', stripeColor: 0x0ea5e9, accent: '#fde047' }
  };

  // Helper to wrap outer buffer indices (-7..6) identically onto core 8x8 tile [-4..3]
  const wrapTileIdx = (n: number) => ((((n + 4) % gridCount) + gridCount) % gridCount) - 4;

  // 3. Build Seamless Periodic City Grid Blocks (Core 8x8 + Periodic Horizon Ring)
  for (let rawI = -7; rawI <= 6; rawI++) {
    for (let rawJ = -7; rawJ <= 6; rawJ++) {
      // Skip distant diagonal corners beyond fog radius to optimize draw calls
      if (Math.abs(rawI) >= 6 && Math.abs(rawJ) >= 6) continue;

      const isCoreBlock = rawI >= -4 && rawI < 4 && rawJ >= -4 && rawJ < 4;
      const isSeamCollider = rawI >= -5 && rawI <= 4 && rawJ >= -5 && rawJ <= 4;
      const i = wrapTileIdx(rawI);
      const j = wrapTileIdx(rawJ);

      const bx = rawI * pitch + pitch / 2;
      const bz = rawJ * pitch + pitch / 2;
      const key = `${i},${j}`;

      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(blockSize, 0.24, blockSize), sidewalkMat);
      sidewalk.position.set(bx, 0.12, bz);
      sidewalk.receiveShadow = true;
      scene.add(sidewalk);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(blockSize + 0.5, 0.18, blockSize + 0.5), curbMat);
      curb.position.set(bx, 0.09, bz);
      curb.receiveShadow = true;
      scene.add(curb);

      const isSpecialBlock =
        Boolean(shopPlacements[key]) ||
        (i === -2 && j === 1) ||
        (i === 1 && j === 1) ||
        (i === -1 && j === 1) ||
        (i === 0 && j === 1) ||
        (i === 1 && j === -2) ||
        (i === -2 && j === -2) ||
        (i === 2 && j === -1);

      const pushPropBox = (px: number, pz: number, rx: number, rz: number, h: number) => {
        if (!isSeamCollider) return;
        buildings.push(
          new THREE.Box3(
            new THREE.Vector3(px - rx, 0, pz - rz),
            new THREE.Vector3(px + rx, h, pz + rz)
          )
        );
      };

      if (Math.abs(bx) < 220 && Math.abs(bz) < 220) {
        if ((i + j) % 2 === 0) {
          const lx = bx - blockSize / 2 + 2.0;
          const lz = bz + blockSize / 2 - 2.0;
          const lampGroup = new THREE.Group();
          lampGroup.position.set(lx, 0.24, lz);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 6.5, 8), poleMat);
          post.position.y = 3.25;
          post.castShadow = true;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.15), poleMat);
          arm.position.set(0.6, 6.4, 0);
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 0.35), lampGlowMat);
          bulb.position.set(1.1, 6.28, 0);
          lampGroup.add(post, arm, bulb);
          scene.add(lampGroup);
          pushPropBox(lx, lz, 0.42, 0.42, 6.5);
        } else if (!isSpecialBlock) {
          const hx = bx - blockSize / 2 + 1.8;
          const hz = bz - blockSize / 2 + 1.8;
          const hyd = new THREE.Group();
          hyd.position.set(hx, 0.24, hz);
          const hBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.85, 8), hydrantMat);
          hBody.position.y = 0.42;
          const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), hydrantMat);
          hCap.position.y = 0.85;
          hyd.add(hBody, hCap);
          scene.add(hyd);
          pushPropBox(hx, hz, 0.4, 0.4, 1.2);

          // Blue Postal Mailbox + Trash Bin next to sidewalk corner
          const mbox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, 0.65), mailboxMat);
          mbox.position.set(bx - blockSize / 2 + 3.4, 0.79, bz - blockSize / 2 + 1.8);
          const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.9, 10), binMat);
          bin.position.set(bx - blockSize / 2 + 4.7, 0.69, bz - blockSize / 2 + 1.8);
          scene.add(mbox, bin);
          pushPropBox(bx - blockSize / 2 + 4.0, bz - blockSize / 2 + 1.8, 1.0, 0.45, 1.3);
        }

        if ((i * 3 + j) % 2 !== 0 && !isSpecialBlock) {
          const tx = bx + blockSize / 2 - 3.2;
          const tz = bz + blockSize / 2 - 3.2;
          const treeGroup = new THREE.Group();
          treeGroup.position.set(tx, 0.24, tz);
          const planter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 2.6), curbMat);
          planter.position.y = 0.25;
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.8, 8), trunkMat);
          trunk.position.y = 1.6;
          trunk.castShadow = true;
          const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), leafMat1);
          crown1.position.set(0, 3.4, 0);
          crown1.castShadow = true;
          const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), leafMat2);
          crown2.position.set(0.7, 2.9, 0.4);
          const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), leafMat2);
          crown3.position.set(-0.65, 3.0, -0.4);
          treeGroup.add(planter, trunk, crown1, crown2, crown3);
          scene.add(treeGroup);
          pushPropBox(tx, tz, 1.35, 1.35, 4.5);
        }

        // Glass Bus Stop Shelter + Waiting Commuter
        if ((i === 0 || i === 1) && (j === -1 || j === 1) && !isSpecialBlock) {
          const sx = bx - 10;
          const sz = bz + blockSize / 2 - 2.2;
          const shelter = new THREE.Group();
          shelter.position.set(sx, 0.24, sz);
          const sRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 2.0), poleMat);
          sRoof.position.y = 2.7;
          const sBack = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.5, 0.1), shelterGlassMat);
          sBack.position.set(0, 1.35, -0.85);
          const sBench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 0.55), benchWoodMat);
          sBench.position.set(0, 0.52, -0.45);
          shelter.add(sRoof, sBack, sBench);

          const commuter = createDetailedCharacter({
            skinColor: 0xd99b72,
            shirtColor: 0x0284c7,
            pantsColor: 0x1e293b,
            hairColor: 0x18181b,
            hairStyle: 'short',
            hasBag: true
          });
          commuter.group.position.set(1.6, 0, 0.1);
          shelter.add(commuter.group);
          scene.add(shelter);
          pushPropBox(sx, sz, 2.6, 1.0, 3.0);
        }

        // Digital Boulevard Billboards on 3 key corners
        if ((i === 0 && j === -1) || (i === 1 && j === -1) || (i === -1 && j === 0)) {
          const bbIdx = Math.abs(i * 2 + j) % billboardAds.length;
          const bbx = bx + 18;
          const bbz = bz - blockSize / 2 + 2.5;
          const bb = new THREE.Group();
          bb.position.set(bbx, 0.24, bbz);
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 7.5, 10), poleMat);
          stand.position.y = 3.75;
          const board = new THREE.Mesh(
            new THREE.BoxGeometry(12.5, 4.4, 0.7),
            [
              poleMat,
              poleMat,
              poleMat,
              poleMat,
              new THREE.MeshStandardMaterial({ map: billboardAds[bbIdx], emissive: 0x1e293b, emissiveIntensity: 0.25 }),
              new THREE.MeshStandardMaterial({ map: billboardAds[bbIdx], emissive: 0x1e293b, emissiveIntensity: 0.25 })
            ]
          );
          board.position.y = 8.6;
          board.castShadow = true;
          bb.add(stand, board);
          scene.add(bb);
          pushPropBox(bbx, bbz, 0.7, 0.7, 10);
        }
      }

      // A. 4 PIZZA SHOP BRANCHES
      const shopCfg = shopPlacements[key];
      if (shopCfg) {
        const shopRes = buildPizzaBranch(scene, bx, bz, maxAnisotropy, shopCfg);
        if (isSeamCollider) buildings.push(shopRes.buildingBox);
        if (isCoreBlock) {
          pizzaShops.push({
            id: shopCfg.id,
            name: shopCfg.name,
            pickupPos: new THREE.Vector3(bx, 0, bz + 33),
            chefRig: shopRes.chefRig,
            pickupRingMesh: shopRes.pickupRingMesh
          });
        }
        continue;
      }

      // B. 2 GAS & SERVICE STATIONS (West & East)
      if ((i === -2 && j === 1) || (i === 1 && j === 1)) {
        const gasBox = buildGasStation(scene, bx, bz, maxAnisotropy);
        if (gasBox && isSeamCollider) buildings.push(gasBox);
        if (isCoreBlock) {
          gasStationPositions.push(new THREE.Vector3(bx, 0, bz - 18));
        }
        continue;
      }

      // C. CITY GENERAL HOSPITAL & AMBULANCE BAY
      if (i === -1 && j === 1) {
        const b = buildHospitalLandmark(scene, bx, bz, maxAnisotropy);
        if (isSeamCollider) buildings.push(b);
        continue;
      }

      // D. METRO FIRE & POLICE PRECINCT
      if (i === 0 && j === 1) {
        const b = buildEmergencyPrecinct(scene, bx, bz, maxAnisotropy);
        if (isSeamCollider) buildings.push(b);
        continue;
      }

      // E. OPEN-AIR STREET FOOD BAZAAR
      if (i === 2 && j === -1) {
        const b = buildStreetMarketBazaar(scene, bx, bz, maxAnisotropy);
        if (isSeamCollider) buildings.push(b);
        continue;
      }

      // F. UPGRADED CITY PARK PLAZAS WITH FOUNTAIN, GAZEBO & BENCHES
      if ((i === 1 && j === -2) || (i === -2 && j === -2)) {
        const parkGroup = new THREE.Group();
        parkGroup.position.set(bx, 0.24, bz);
        const lawn = new THREE.Mesh(
          new THREE.BoxGeometry(blockSize - 8, 0.14, blockSize - 8),
          new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.92 })
        );
        lawn.position.y = 0.07;
        lawn.receiveShadow = true;
        parkGroup.add(lawn);

        const pathMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
        const pathX = new THREE.Mesh(new THREE.BoxGeometry(blockSize - 6, 0.16, 5), pathMat);
        pathX.position.y = 0.08;
        const pathZ = new THREE.Mesh(new THREE.BoxGeometry(5, 0.16, blockSize - 6), pathMat);
        pathZ.position.y = 0.08;
        parkGroup.add(pathX, pathZ);

        // Tiered Fountain
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 1.1, 20), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 }));
        basin.position.y = 0.55;
        const water = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, 0.95, 20), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, metalness: 0.1 }));
        water.position.y = 0.65;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 2.8, 14), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));
        pillar.position.y = 1.6;
        parkGroup.add(basin, water, pillar);

        // Octagonal Park Gazebo in corner
        const gazebo = new THREE.Group();
        gazebo.position.set(16, 0.14, -16);
        const gBase = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.2, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }));
        gBase.position.y = 0.2;
        const gRoof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 }));
        gRoof.position.y = 4.6;
        gRoof.castShadow = true;
        for (let gp = 0; gp < 4; gp++) {
          const ang = (gp * Math.PI) / 2 + Math.PI / 4;
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8), whitePaintMat);
          col.position.set(Math.cos(ang) * 3.1, 2.0, Math.sin(ang) * 3.1);
          gazebo.add(col);
        }
        gazebo.add(gBase, gRoof);
        parkGroup.add(gazebo);

        [[-16, -16], [-16, 16], [16, 16]].forEach(([tx, tz]) => {
          const pTree = new THREE.Group();
          pTree.position.set(tx, 0.14, tz);
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3.2, 8), trunkMat);
          tr.position.y = 1.6;
          const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), leafMat1);
          cr.position.y = 3.8;
          cr.castShadow = true;
          pTree.add(tr, cr);
          parkGroup.add(pTree);
        });

        scene.add(parkGroup);
        pushPropBox(bx, bz, 5.4, 5.4, 3.0); // Fountain collider
        pushPropBox(bx + 16, bz - 16, 4.2, 4.2, 6.0); // Gazebo collider
        [[-16, -16], [-16, 16], [16, 16]].forEach(([tx, tz]) => {
          pushPropBox(bx + tx, bz + tz, 1.4, 1.4, 5.0); // Park trees colliders
        });
        continue;
      }

      // G. Standard Multi-Building City Blocks
      const seed1 = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
      const seed2 = Math.abs(Math.cos(i * 39.346 + j * 11.135) * 24634.6345) % 1;
      const baseStyleIdx = Math.abs(i * 3 + j * 5 + Math.floor(seed1 * 4)) % styleConfigs.length;

      if (seed1 < 0.36) {
        addTexturedBuilding(bx - 12.5, bz, 20 + Math.floor(seed2 * 2), 42, 28 + seed1 * 46, baseStyleIdx, seed2, false);
        addTexturedBuilding(bx + 12.5, bz, 20 + Math.floor(seed1 * 2), 40, 22 + seed2 * 40, (baseStyleIdx + 1) % styleConfigs.length, seed1, false);
      } else if (seed1 < 0.72) {
        addTexturedBuilding(bx, bz - 8.5, 44, 28, 34 + seed2 * 46, baseStyleIdx, seed1, seed2 > 0.6);
        addCornerStorefront(bx - 11.5, bz + 15.0, 20, 15, Math.abs(i + j * 2));
        addTexturedBuilding(bx + 12.5, bz + 14.5, 19, 16, 18 + seed1 * 18, (baseStyleIdx + 2) % styleConfigs.length, seed2, false);
      } else {
        const w = 44 + Math.floor(seed1 * 4);
        const d = 44 + Math.floor(seed2 * 4);
        addTexturedBuilding(bx, bz, w, d, 32 + seed1 * 50, baseStyleIdx, seed2, seed2 > 0.45);

        if (Math.abs(bx) < 220 && Math.abs(bz) < 220) {
          const bench = new THREE.Group();
          bench.position.set(bx + 8, 0.24, bz + d / 2 + 2.6);
          const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.75), benchWoodMat);
          seat.position.y = 0.5;
          const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.12), benchWoodMat);
          back.position.set(0, 0.8, -0.32);
          const legL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.7), poleMat);
          legL.position.set(-1.1, 0.25, 0);
          const legR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.7), poleMat);
          legR.position.set(1.1, 0.25, 0);
          bench.add(seat, back, legL, legR);
          scene.add(bench);
          pushPropBox(bx + 8, bz + d / 2 + 2.6, 1.35, 0.45, 1.1);
        }
      }
    }
  }

  // 4. Roadside Safety Cones & Barricade Zone on South Side Street
  for (let c = 0; c < 5; c++) {
    const cone = new THREE.Group();
    cone.position.set(-8 + c * 4, 0.24, -14.5);
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), housingMat);
    cBase.position.y = 0.04;
    const cBody = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 10), coneMat);
    cBody.position.y = 0.46;
    const cStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.2, 10), whitePaintMat);
    cStripe.position.y = 0.52;
    cone.add(cBase, cBody, cStripe);
    scene.add(cone);
  }

  // 5. High-Density City Population: 72 Animated Walking Sidewalk Pedestrians + 28 Plaza Citizens (100+ People)
  const skinTones = [0xd99b72, 0xf1c29b, 0xc6865c, 0xe6b89c, 0xd4966e, 0x8d5524];
  const shirtPalette = [0x0284c7, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xe11d48, 0xf97316, 0x16a34a, 0x6366f1, 0xec4899, 0x14b8a6, 0xeab308, 0x3b82f6];
  const pantsPalette = [0x1e293b, 0x334155, 0x0f172a, 0x1f2937];
  const hairPalette = [0x18181b, 0x451a03, 0x0f172a, 0x271911, 0x78350f];
  const hairStyles: ('short' | 'cap' | 'ponytail' | 'beanie')[] = ['short', 'cap', 'ponytail', 'beanie'];

  const avenueWalkCoords = [-252, -168, -84, 0, 84, 168, 252];
  let pedIdx = 0;
  for (let a = 0; a < avenueWalkCoords.length; a++) {
    const roadCoord = avenueWalkCoords[a];
    for (let seg = -3; seg <= 3; seg++) {
      if (pedIdx >= 72) break;
      const isX = (a + seg) % 2 === 0;
      const along = seg * 84 + 42;
      const sideOffset = seg % 2 === 0 ? 14.5 : -14.5;
      const sx = isX ? along : roadCoord + sideOffset;
      const sz = isX ? roadCoord + sideOffset : along;

      const ped = createDetailedCharacter({
        skinColor: skinTones[pedIdx % skinTones.length],
        shirtColor: shirtPalette[pedIdx % shirtPalette.length],
        pantsColor: pantsPalette[pedIdx % pantsPalette.length],
        hairColor: hairPalette[pedIdx % hairPalette.length],
        hairStyle: hairStyles[pedIdx % hairStyles.length],
        hasBag: pedIdx % 3 !== 0
      });
      ped.group.position.set(sx, 0.24, sz);
      ped.group.rotation.y = isX ? Math.PI / 2 : 0;
      scene.add(ped.group);
      walkingPedestrians.push({
        rig: ped,
        baseX: sx,
        baseZ: sz,
        axis: isX ? 'x' : 'z',
        range: 16 + (pedIdx % 5) * 2,
        speed: 1.3 + (pedIdx % 4) * 0.14
      });
      pedIdx++;
    }
  }

  // Extra lively pedestrians near Downtown plazas & shops to reach 72 walkers
  while (walkingPedestrians.length < 72) {
    const k = walkingPedestrians.length;
    const bx = ((k * 73) % 520) - 260;
    const roadZ = avenueWalkCoords[k % avenueWalkCoords.length] + (k % 2 === 0 ? 14.5 : -14.5);
    const ped = createDetailedCharacter({
      skinColor: skinTones[k % skinTones.length],
      shirtColor: shirtPalette[(k + 3) % shirtPalette.length],
      pantsColor: pantsPalette[k % pantsPalette.length],
      hairColor: hairPalette[k % hairPalette.length],
      hairStyle: hairStyles[(k + 1) % hairStyles.length],
      hasBag: k % 2 === 0
    });
    ped.group.position.set(bx, 0.24, roadZ);
    ped.group.rotation.y = Math.PI / 2;
    scene.add(ped.group);
    walkingPedestrians.push({
      rig: ped,
      baseX: bx,
      baseZ: roadZ,
      axis: 'x',
      range: 18,
      speed: 1.45
    });
  }

  // 28 Plaza, Bazaar, Park, Hospital, Fuel & Cafe Citizens
  const plazaSpots: [number, number, number][] = [
    [206, -34, 0.4], [214, -34, -0.5], [206, -50, 2.7], [214, -50, -2.5],
    [198, -42, 1.2], [220, -42, -1.3],
    [118, -118, 0.6], [134, -134, -2.1], [-118, -118, 0.8], [-134, -134, -1.9],
    [112, -134, 0.3], [-112, -134, -0.5],
    [-46, 138, 0.2], [-38, 138, -0.3], [38, 138, 0.1], [46, 138, -0.2],
    [-36, 9, 0.5], [132, 93, -0.4], [-120, 93, 0.3], [48, -75, -0.2],
    [-52, 9, -0.8], [116, 93, 0.7], [-136, 93, -0.6], [32, -75, 0.9],
    [-122, 114, 0.2], [-130, 114, -0.4], [122, 114, 0.4], [130, 114, -0.3]
  ];
  plazaSpots.forEach(([px, pz, rotY], idx) => {
    const citizen = createDetailedCharacter({
      skinColor: skinTones[(idx + 2) % skinTones.length],
      shirtColor: shirtPalette[(idx + 5) % shirtPalette.length],
      pantsColor: pantsPalette[idx % pantsPalette.length],
      hairColor: hairPalette[idx % hairPalette.length],
      hairStyle: hairStyles[(idx + 2) % hairStyles.length],
      hasBag: idx % 2 === 1
    });
    citizen.group.position.set(px, 0.24, pz);
    citizen.group.rotation.y = rotY;
    scene.add(citizen.group);
    ambientCitizens.push(citizen);
  });

  // 6. Street Collectibles (14 Gold Pizza Coins, 5 Nitro Boosts, 4 Repair Wrenches, 4 Fuel Cans)
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.2 });
  const nitroMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0284c7, emissiveIntensity: 0.55, metalness: 0.65, roughness: 0.2 });
  const repairMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.25 });
  const fuelMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.4 });

  const coinSpots: [number, number][] = [
    [0, 0], [42, 0], [84, 0], [168, 0],
    [-84, 0], [0, 84], [0, -84], [84, 84],
    [-84, -84], [168, 84], [-168, 0], [84, -84],
    [-84, 84], [126, 0]
  ];
  coinSpots.forEach(([x, z], idx) => {
    const g = new THREE.Group();
    g.position.set(x, 1.35, z);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.22, 16), coinMat);
    disc.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.26, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
    inner.rotation.x = Math.PI / 2;
    g.add(disc, inner);
    scene.add(g);
    collectibles.push({ id: `coin_${idx}`, kind: 'coin', mesh: g, position: new THREE.Vector3(x, 0, z), cooldown: 0 });
  });

  const nitroSpots: [number, number][] = [[42, 84], [-42, 84], [168, -42], [-168, -42], [0, 168]];
  nitroSpots.forEach(([x, z], idx) => {
    const g = new THREE.Group();
    g.position.set(x, 1.3, z);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.45, 12), nitroMat);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 12), whitePaintMat);
    cap.position.y = 0.92;
    g.add(tank, cap);
    scene.add(g);
    collectibles.push({ id: `nitro_${idx}`, kind: 'nitro', mesh: g, position: new THREE.Vector3(x, 0, z), cooldown: 0 });
  });

  const repairSpots: [number, number][] = [[84, 42], [-84, -42], [0, -168], [168, 126]];
  repairSpots.forEach(([x, z], idx) => {
    const g = new THREE.Group();
    g.position.set(x, 1.3, z);
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.36, 0.36), repairMat);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.4, 0.36), repairMat);
    g.add(bar1, bar2);
    scene.add(g);
    collectibles.push({ id: `repair_${idx}`, kind: 'repair', mesh: g, position: new THREE.Vector3(x, 0, z), cooldown: 0 });
  });

  const fuelSpots: [number, number][] = [[-168, 84], [84, -126], [168, 42], [-42, -84]];
  fuelSpots.forEach(([x, z], idx) => {
    const g = new THREE.Group();
    g.position.set(x, 1.25, z);
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.2, 0.65), fuelMat);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 8), yellowLineMat);
    spout.position.set(0.32, 0.72, 0);
    spout.rotation.z = -0.45;
    g.add(can, spout);
    scene.add(g);
    collectibles.push({ id: `fuel_${idx}`, kind: 'fuel', mesh: g, position: new THREE.Vector3(x, 0, z), cooldown: 0 });
  });

  // 7. 4 Boulevard Speed Camera Radar Traps
  const speedCameraSpots: [number, number][] = [
    [42, 0],
    [-42, 84],
    [84, -42],
    [126, 0]
  ];
  speedCameraSpots.forEach(([x, z], idx) => {
    const trap = new THREE.Group();
    trap.position.set(x, 0.24, z + 13.5);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.4, 8), poleMat);
    post.position.y = 2.7;
    const camBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.85), housingMat);
    camBox.position.y = 5.4;
    const flashMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const flashMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 12), flashMat);
    flashMesh.rotation.x = Math.PI / 2;
    flashMesh.position.set(0, 5.4, -0.46);
    trap.add(post, camBox, flashMesh);
    scene.add(trap);
    speedTraps.push({
      id: `trap_${idx}`,
      position: new THREE.Vector3(x, 0, z),
      flashMesh,
      cooldown: 0
    });
  });

  return {
    buildings,
    pizzaShops,
    gasStationPositions,
    walkingPedestrians,
    ambientCitizens,
    collectibles,
    speedTraps,
    helicopterRotors
  };
}

function buildPizzaBranch(
  scene: THREE.Scene,
  bx: number,
  bz: number,
  maxAnisotropy: number,
  cfg: { id: string; name: string; sub: string; awningHex: string; stripeColor: number; accent: string }
): { buildingBox: THREE.Box3; chefRig: CharacterRig; pickupRingMesh: THREE.Mesh } {
  const shopGroup = new THREE.Group();
  shopGroup.position.set(bx, 0.24, bz);

  const brickMat = new THREE.MeshStandardMaterial({ color: cfg.stripeColor, roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.55 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(38, 12, 30), creamMat);
  body.position.set(0, 6, -3);
  body.castShadow = true;
  body.receiveShadow = true;
  shopGroup.add(body);

  const dado = new THREE.Mesh(new THREE.BoxGeometry(38.4, 3.2, 30.4), brickMat);
  dado.position.set(0, 1.6, -3);
  dado.receiveShadow = true;
  shopGroup.add(dado);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(39, 1.5, 31), darkTrimMat);
  parapet.position.set(0, 12.6, -3);
  shopGroup.add(parapet);

  const signTex = createSignTexture(cfg.name, cfg.sub, cfg.awningHex, cfg.accent, maxAnisotropy);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(26, 6.2, 1.4),
    [darkTrimMat, darkTrimMat, darkTrimMat, darkTrimMat, new THREE.MeshStandardMaterial({ map: signTex, emissive: 0x334155, emissiveIntensity: 0.22 }), darkTrimMat]
  );
  signBoard.position.set(0, 15.8, 12.2);
  signBoard.castShadow = true;
  shopGroup.add(signBoard);

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(24, 5.2, 0.3), glassMat);
  frontGlass.position.set(0, 5.6, 12.1);
  shopGroup.add(frontGlass);

  // Striped Awning
  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, 8.6, 14.5);
  awningGroup.rotation.x = 0.25;
  const stripeCount = 9;
  const stripeW = 30 / stripeCount;
  for (let s = 0; s < stripeCount; s++) {
    const sMat = new THREE.MeshStandardMaterial({ color: s % 2 === 0 ? cfg.stripeColor : 0xffffff, roughness: 0.55 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(stripeW, 0.25, 5.5), sMat);
    stripe.position.x = -15 + stripeW / 2 + s * stripeW;
    stripe.castShadow = true;
    awningGroup.add(stripe);
  }
  shopGroup.add(awningGroup);

  // Glowing Brick Oven
  const ovenBody = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 4.5, 14), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }));
  ovenBody.position.set(-7, 2.25, 10.2);
  const ovenFire = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  ovenFire.position.set(-7, 2.4, 11.4);
  shopGroup.add(ovenBody, ovenFire);

  // Outdoor Pickup Counter + Stacked Pizza Boxes
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(10, 2.0, 2.2), brickMat);
  counterBase.position.set(0, 1.0, 16.5);
  counterBase.castShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.25, 2.6), creamMat);
  counterTop.position.set(0, 2.1, 16.5);
  shopGroup.add(counterBase, counterTop);

  const boxMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
  const boxLogoMat = new THREE.MeshStandardMaterial({ color: cfg.stripeColor, roughness: 0.7 });
  for (let p = 0; p < 4; p++) {
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.4), boxMat);
    pBox.position.set(-2.2, 2.3 + p * 0.17, 16.5);
    pBox.rotation.y = p * 0.08;
    const pSeal = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.17, 0.35), boxLogoMat);
    pSeal.position.copy(pBox.position);
    shopGroup.add(pBox, pSeal);
  }

  // Detailed 4-Wheel Electric Pizza Delivery Cart
  const cartGroup = new THREE.Group();
  cartGroup.position.set(8.2, 0, 16.5);
  cartGroup.rotation.y = -0.35;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.3 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

  const cartDeck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 2.8), frameMat);
  cartDeck.position.y = 0.42;
  const cartBumper = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 0.14), chromeMat);
  cartBumper.position.set(0, 0.42, 1.42);
  const cartLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.9 }));
  cartLight.position.set(0, 0.85, 1.25);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 8), chromeMat);
  stem.position.set(0, 0.95, -1.2);
  stem.rotation.x = 0.18;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 8), frameMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.5, -1.32);
  cartGroup.add(cartDeck, cartBumper, cartLight, stem, bar);

  [[-1.02, -1.0], [1.02, -1.0], [-1.02, 1.0], [1.02, 1.0]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14), wheelMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.32, wz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10), chromeMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.copy(tire.position);
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.58), brickMat);
    fender.position.set(wx, 0.68, wz);
    cartGroup.add(tire, rim, fender);
  });

  const thermalCarrier = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.05, 1.75), brickMat);
  thermalCarrier.position.set(0, 1.0, 0.15);
  const carrierLid = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 1.82), creamMat);
  carrierLid.position.set(0, 1.56, 0.15);
  cartGroup.add(thermalCarrier, carrierLid);

  for (let cb = 0; cb < 2; cb++) {
    const cBox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.18, 1.25), boxMat);
    cBox.position.set(0, 1.7 + cb * 0.19, 0.15);
    const cSeal = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.19, 0.32), boxLogoMat);
    cSeal.position.copy(cBox.position);
    cartGroup.add(cBox, cSeal);
  }
  shopGroup.add(cartGroup);

  // Patio Table with Umbrella
  const patioTable = new THREE.Group();
  patioTable.position.set(-9.5, 0, 17.0);
  const pTableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 12), creamMat);
  pTableTop.position.y = 0.9;
  const pTablePost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8), frameMat);
  pTablePost.position.y = 0.45;
  const pUmbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), chromeMat);
  pUmbPole.position.y = 2.0;
  const pUmbCanopy = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.7, 12), brickMat);
  pUmbCanopy.position.y = 3.15;
  patioTable.add(pTableTop, pTablePost, pUmbPole, pUmbCanopy);
  shopGroup.add(patioTable);

  // Animated Chef Standing at Counter
  const chefRig = createDetailedCharacter({
    skinColor: 0xd99b72,
    shirtColor: 0xffffff,
    pantsColor: 0x1e293b,
    hairColor: 0x18181b,
    hairStyle: 'short',
    isChef: true,
    scale: 1.15
  });
  chefRig.group.position.set(2.0, 0, 14.5);
  shopGroup.add(chefRig.group);

  // Drive-up Pickup Ring
  const bayBorder = new THREE.Mesh(new THREE.RingGeometry(6.5, 7.6, 32), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
  bayBorder.rotation.x = -Math.PI / 2;
  bayBorder.position.set(0, -0.14, 33);
  const pickupRingMesh = new THREE.Mesh(
    new THREE.CircleGeometry(6.4, 32),
    new THREE.MeshBasicMaterial({ color: cfg.stripeColor, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  pickupRingMesh.rotation.x = -Math.PI / 2;
  pickupRingMesh.position.set(0, -0.15, 33);
  shopGroup.add(bayBorder, pickupRingMesh);

  scene.add(shopGroup);

  const buildingBox = new THREE.Box3(
    new THREE.Vector3(bx - 19.5, 0, bz - 18),
    new THREE.Vector3(bx + 19.5, 16, bz + 18)
  );
  return { buildingBox, chefRig, pickupRingMesh };
}

function buildHospitalLandmark(scene: THREE.Scene, bx: number, bz: number, maxAnisotropy: number): THREE.Box3 {
  const g = new THREE.Group();
  g.position.set(bx, 0.24, bz);
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
  const redCrossMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35 });

  const main = new THREE.Mesh(new THREE.BoxGeometry(40, 18, 28), whiteMat);
  main.position.set(0, 9, -4);
  main.castShadow = true;
  main.receiveShadow = true;
  const band = new THREE.Mesh(new THREE.BoxGeometry(40.4, 2.2, 28.4), blueTrimMat);
  band.position.set(0, 16.5, -4);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 0.5), redCrossMat);
  crossV.position.set(0, 12.5, 10.3);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 0.5), redCrossMat);
  crossH.position.set(0, 12.5, 10.3);

  const signTex = createSignTexture('CITY HOSPITAL', '24H EMERGENCY CARE', '#0284c7', '#ef4444', maxAnisotropy);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(18, 3.2, 0.6), new THREE.MeshStandardMaterial({ map: signTex }));
  sign.position.set(0, 6.2, 10.3);
  g.add(main, band, crossV, crossH, sign);

  // Parked Ambulance out front
  const amb = new THREE.Group();
  amb.position.set(11, 0, 15.5);
  amb.rotation.y = Math.PI / 2;
  const aBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 4.6), whiteMat);
  aBox.position.y = 1.25;
  const aStripe = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.35, 4.64), redCrossMat);
  aStripe.position.y = 1.1;
  const aBeacon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.35), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  aBeacon.position.set(0, 2.35, 1.2);
  amb.add(aBox, aStripe, aBeacon);
  g.add(amb);

  scene.add(g);
  return new THREE.Box3(new THREE.Vector3(bx - 20.5, 0, bz - 18), new THREE.Vector3(bx + 20.5, 18, bz + 12));
}

function buildEmergencyPrecinct(scene: THREE.Scene, bx: number, bz: number, maxAnisotropy: number): THREE.Box3 {
  const g = new THREE.Group();
  g.position.set(bx, 0.24, bz);
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const bayDoorMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.2 });

  const bldg = new THREE.Mesh(new THREE.BoxGeometry(40, 14, 28), brickMat);
  bldg.position.set(0, 7, -4);
  bldg.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(40.6, 1.6, 28.6), stoneMat);
  trim.position.set(0, 14.2, -4);
  [-8, 8].forEach((dx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.2, 0.5), bayDoorMat);
    door.position.set(dx, 3.1, 10.2);
    g.add(door);
  });

  const signTex = createSignTexture('FIRE & POLICE', 'METRO STATION #1', '#1e293b', '#facc15', maxAnisotropy);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(22, 3.6, 0.6), new THREE.MeshStandardMaterial({ map: signTex }));
  sign.position.set(0, 10.2, 10.3);
  g.add(bldg, trim, sign);

  // Parked Red Fire Engine
  const engine = new THREE.Group();
  engine.position.set(-8, 0, 15.5);
  engine.rotation.y = Math.PI / 2;
  const fBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 6.8), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }));
  fBody.position.y = 1.35;
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 5.2), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 }));
  ladder.position.set(0, 2.58, -0.4);
  engine.add(fBody, ladder);
  g.add(engine);

  scene.add(g);
  return new THREE.Box3(new THREE.Vector3(bx - 20.5, 0, bz - 18), new THREE.Vector3(bx + 20.5, 16, bz + 12));
}

function buildStreetMarketBazaar(scene: THREE.Scene, bx: number, bz: number, maxAnisotropy: number): THREE.Box3 {
  const g = new THREE.Group();
  g.position.set(bx, 0.24, bz);
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(48, 0.14, 48), plazaMat);
  pad.position.y = 0.07;
  g.add(pad);

  const colors = [0xe11d48, 0x0284c7, 0x16a34a, 0xd97706];
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  [[-12, -10], [12, -10], [-12, 10], [12, 10]].forEach(([sx, sz], idx) => {
    const stall = new THREE.Group();
    stall.position.set(sx, 0.14, sz);
    const table = new THREE.Mesh(new THREE.BoxGeometry(8, 1.4, 4), woodMat);
    table.position.y = 0.7;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, 5.5), new THREE.MeshStandardMaterial({ color: colors[idx], roughness: 0.6 }));
    canopy.position.y = 4.0;
    canopy.castShadow = true;
    stall.add(table, canopy);
    g.add(stall);
  });

  const signTex = createSignTexture('FOOD BAZAAR', 'FRESH MARKET STALLS', '#b45309', '#fef08a', maxAnisotropy);
  const arch = new THREE.Mesh(new THREE.BoxGeometry(18, 3.2, 0.8), new THREE.MeshStandardMaterial({ map: signTex }));
  arch.position.set(0, 6.2, 22);
  g.add(arch);

  scene.add(g);
  return new THREE.Box3(new THREE.Vector3(bx - 4, 0, bz - 4), new THREE.Vector3(bx + 4, 4, bz + 4));
}

function buildGasStation(
  scene: THREE.Scene,
  bx: number,
  bz: number,
  maxAnisotropy: number
): THREE.Box3 | null {
  const group = new THREE.Group();
  group.position.set(bx, 0.24, bz);

  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.25 });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(34, 2.2, 26), canopyMat);
  canopy.position.set(0, 10.5, 0);
  canopy.castShadow = true;
  group.add(canopy);

  const signTex = createSignTexture('CITY FUEL & SERVICE', 'GAS · TIRES · PITSTOP', '#047857', '#34d399', maxAnisotropy);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(34.2, 2.6, 0.5), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }));
  fascia.position.set(0, 10.5, -13.1);
  group.add(fascia);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.3 });
  [-13, 13].forEach((px) => {
    [-9, 9].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 10.5, 12), pillarMat);
      pillar.position.set(px, 5.25, pz);
      pillar.castShadow = true;
      group.add(pillar);
    });
  });

  const pumpBodyMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45 });
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  [-6, 6].forEach((px) => {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.4, 1.8), pumpBodyMat);
    pump.position.set(px, 2.2, 2);
    pump.castShadow = true;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), screenMat);
    screen.rotation.y = Math.PI;
    screen.position.set(px, 3.1, 1.08);
    group.add(pump, screen);
  });

  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));
  kiosk.position.set(0, 3, 14);
  kiosk.castShadow = true;
  group.add(kiosk);

  const ring = new THREE.Mesh(new THREE.RingGeometry(6, 7.2, 32), new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, -0.14, -18);
  group.add(ring);

  scene.add(group);
  // Cover both fuel pump islands + kiosk so vehicles collide cleanly with gas station structures
  return new THREE.Box3(new THREE.Vector3(bx - 13.5, 0, bz - 9.5), new THREE.Vector3(bx + 13.5, 10, bz + 18.5));
}
