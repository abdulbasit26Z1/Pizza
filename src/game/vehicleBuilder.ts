import * as THREE from 'three';
import { VehicleCustomization } from '../types';

export interface VehicleRig {
  rootGroup: THREE.Group;
  bodyTiltGroup: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheelSpinGroups: THREE.Group[];
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightBeams: THREE.Group;
  nitroFlames: THREE.Group;
  pizzaCarrierGroup: THREE.Group;
  pizzaBoxStack: THREE.Group;
}

function createLicensePlateTexture(text: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fefce8';
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 18);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 90);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 42px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 56);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createVanLiveryTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillRect(0, 138, 512, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PIZZA EXPRESS', 256, 66);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 26px sans-serif';
    ctx.fillText('HOT · FRESH · 24H', 256, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPizzaSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 128;
  const sctx = signCanvas.getContext('2d');
  if (sctx) {
    sctx.fillStyle = '#facc15';
    sctx.fillRect(0, 0, 256, 128);
    sctx.fillStyle = '#dc2626';
    sctx.fillRect(0, 0, 256, 26);
    sctx.fillRect(0, 102, 256, 26);
    sctx.fillStyle = '#0f172a';
    sctx.font = '900 38px sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('PIZZA', 128, 64);
  }
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = maxAnisotropy;
  return signTex;
}

/**
 * Generates a curved aerodynamic lower chassis geometry by sweeping a 2D spline silhouette
 * in (Z, Y) and extruding laterally along X with smooth multi-segment bevels.
 */
function createCurvedBodyGeometry(
  length: number,
  width: number,
  height: number,
  bottomY: number,
  type: string
): THREE.BufferGeometry {
  const halfL = length / 2;
  const bevel = Math.min(0.16, width * 0.08);
  const innerW = Math.max(0.4, width - bevel * 2);

  const isSport = type === 'sports' || type === 'supercar';
  const isMuscle = type === 'muscle';
  const isVan = type === 'van';
  const isPickup = type === 'pickup';
  const isSuv = type === 'suv';

  const noseTipY = bottomY + (isSport ? height * 0.24 : height * 0.38);
  const hoodFrontY = bottomY + (isSport ? height * 0.56 : height * 0.78);
  const hoodPeakY = bottomY + height * (isVan ? 0.92 : 1.0);
  const rearDeckY = bottomY + height * (isPickup ? 0.92 : isSport ? 1.04 : 0.96);
  const tailY = bottomY + height * (isSport ? 0.78 : 0.62);

  // Side profile in (x = world Z forward, y = world Y)
  const shape = new THREE.Shape();
  shape.moveTo(-halfL + 0.08, bottomY + 0.05);
  shape.quadraticCurveTo(0, bottomY, halfL - 0.1, bottomY + 0.04);
  // Curved front bumper & sloped aero nose
  shape.quadraticCurveTo(halfL + 0.09, noseTipY, halfL - 0.04, hoodFrontY);
  // Flowing curved hood line toward cowl
  if (isVan) {
    shape.quadraticCurveTo(halfL * 0.84, hoodPeakY + 0.06, halfL * 0.52, hoodPeakY);
  } else if (isSport) {
    shape.bezierCurveTo(halfL * 0.72, hoodFrontY + 0.14, halfL * 0.45, hoodPeakY + 0.04, halfL * 0.24, hoodPeakY);
  } else if (isMuscle) {
    shape.quadraticCurveTo(halfL * 0.68, hoodPeakY + 0.06, halfL * 0.28, hoodPeakY);
  } else {
    shape.quadraticCurveTo(halfL * 0.66, hoodPeakY + 0.03, halfL * 0.3, hoodPeakY);
  }

  // Waistline curve across doors & rear fender haunches
  if (isPickup) {
    shape.lineTo(-0.08, hoodPeakY);
    shape.quadraticCurveTo(-halfL * 0.48, rearDeckY + 0.02, -halfL + 0.04, rearDeckY);
  } else if (isSuv || isVan) {
    shape.lineTo(-halfL + 0.12, hoodPeakY);
  } else {
    shape.quadraticCurveTo(-halfL * 0.25, hoodPeakY + (isSport ? 0.06 : 0.02), -halfL + 0.06, rearDeckY);
  }

  // Curved rear tail & diffuser tuck
  shape.quadraticCurveTo(-halfL - 0.07, tailY, -halfL + 0.08, bottomY + 0.05);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 16
  });

  // Rotate from XY(Z-depth) into world (X-width, Y-up, Z-forward)
  geo.translate(0, 0, -innerW / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a sleek curved glasshouse / canopy silhouette for the passenger cabin
 * so rooftops, windshields, and rear decks are sculpted & smooth instead of blocky cubes.
 */
function createCurvedCabinGeometry(
  cabinLen: number,
  roofWidth: number,
  cabinHeight: number,
  type: string
): THREE.BufferGeometry {
  const halfL = cabinLen / 2;
  const bevel = Math.min(0.13, roofWidth * 0.08);
  const innerW = Math.max(0.35, roofWidth - bevel * 2);

  const isSport = type === 'sports' || type === 'supercar';
  const isVan = type === 'van';
  const isHatch = type === 'hatchback';
  const isSuv = type === 'suv';
  const isPickup = type === 'pickup';

  const shape = new THREE.Shape();
  shape.moveTo(-halfL, 0);
  shape.lineTo(halfL, 0);

  if (isVan) {
    // Bullet-nose curved van cab into arched roof
    shape.quadraticCurveTo(halfL * 0.78, cabinHeight * 0.92, halfL * 0.42, cabinHeight);
    shape.quadraticCurveTo(-halfL * 0.2, cabinHeight * 1.03, -halfL + 0.12, cabinHeight * 0.94);
    shape.quadraticCurveTo(-halfL, cabinHeight * 0.65, -halfL, 0);
  } else if (isSport) {
    // Low swept tear-drop coupe canopy
    shape.quadraticCurveTo(halfL * 0.46, cabinHeight * 0.94, halfL * 0.14, cabinHeight);
    shape.bezierCurveTo(-halfL * 0.18, cabinHeight * 1.04, -halfL * 0.62, cabinHeight * 0.72, -halfL, 0);
  } else if (isHatch || isSuv) {
    // Raked curved windshield + arched wagon roof + sporty curved tailgate
    shape.quadraticCurveTo(halfL * 0.66, cabinHeight * 0.9, halfL * 0.36, cabinHeight);
    shape.quadraticCurveTo(-halfL * 0.2, cabinHeight * 1.03, -halfL * 0.72, cabinHeight * 0.94);
    shape.quadraticCurveTo(-halfL * 0.94, cabinHeight * 0.55, -halfL, 0);
  } else if (isPickup) {
    shape.quadraticCurveTo(halfL * 0.68, cabinHeight * 0.92, halfL * 0.38, cabinHeight);
    shape.quadraticCurveTo(-halfL * 0.25, cabinHeight * 1.02, -halfL * 0.82, cabinHeight * 0.96);
    shape.quadraticCurveTo(-halfL * 0.98, cabinHeight * 0.5, -halfL, 0);
  } else {
    // Sleek curved fastback sedan / muscle canopy
    shape.quadraticCurveTo(halfL * 0.58, cabinHeight * 0.92, halfL * 0.28, cabinHeight);
    shape.quadraticCurveTo(-halfL * 0.08, cabinHeight * 1.04, -halfL * 0.46, cabinHeight * 0.95);
    shape.quadraticCurveTo(-halfL * 0.84, cabinHeight * 0.55, -halfL, 0);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 16
  });
  geo.translate(0, 0, -innerW / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createDetailedVehicle(
  colorHex: string,
  type: string = 'sedan',
  maxAnisotropy: number = 4,
  customization?: VehicleCustomization
): VehicleRig {
  const rootGroup = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  rootGroup.add(bodyTiltGroup);

  const effectivePaint = customization?.paintColor || colorHex;
  const effectiveSeat = customization?.seatColor || '#1e293b';
  const bonnetStyle = customization?.bonnetStyle || 'stock';
  const trunkStyle = customization?.trunkStyle || 'stock';
  const bumperStyle = customization?.bumperStyle || 'stock';
  const roofStyle = customization?.roofStyle || 'stock';

  const carColor = new THREE.Color(effectivePaint);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: carColor,
    roughness: 0.18,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.22 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.42 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.12, metalness: 0.95 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    roughness: 0.04,
    metalness: 0.22,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.34
  });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const seatMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(effectiveSeat), roughness: 0.78 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.92, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 1.15,
    roughness: 0.08
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
    roughness: 0.18
  });

  const signTex = createPizzaSignTexture(maxAnisotropy);
  const carrierMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.3,
    roughness: 0.32
  });
  const cardboardMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.7 });

  const frontWheelPivots: THREE.Group[] = [];
  const wheelSpinGroups: THREE.Group[] = [];
  const pizzaCarrierGroup = new THREE.Group();
  const pizzaBoxStack = new THREE.Group();
  const headlightBeams = new THREE.Group();
  const nitroFlames = new THREE.Group();

  const attachLightsAndFlames = (
    frontZ: number,
    rearZ: number,
    lightSpreadX: number,
    exhaustSpreadX: number,
    lightY: number
  ) => {
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    [-lightSpreadX, lightSpreadX].forEach((lx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9.5, 12, 1, true), beamMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(lx, lightY * 0.65, frontZ + 4.8);
      headlightBeams.add(cone);
    });
    headlightBeams.visible = false;
    bodyTiltGroup.add(headlightBeams);

    const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    [-exhaustSpreadX, exhaustSpreadX].forEach((ex) => {
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 10), flameOuterMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(ex, 0.48, rearZ - 0.52);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 8), flameCoreMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.set(ex, 0.48, rearZ - 0.38);
      nitroFlames.add(outer, inner);
    });
    nitroFlames.visible = false;
    bodyTiltGroup.add(nitroFlames);
  };

  // --- SPECIALIZED BUILD A: CURVED VESPA EXPRESS TRIKE ---
  if (type === 'scooter') {
    const floor = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.35, 6, 12), trimMat);
    floor.rotation.x = Math.PI / 2;
    floor.scale.set(1.15, 0.35, 1);
    floor.position.set(0, 0.34, 0.05);
    floor.castShadow = true;

    const frontShield = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.55, 8, 16), bodyMat);
    frontShield.position.set(0, 0.88, 0.92);
    frontShield.rotation.x = -0.22;
    frontShield.scale.set(1.05, 1, 0.58);
    frontShield.castShadow = true;

    const windscreen = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.45, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.7), glassMat);
    windscreen.position.set(0, 1.46, 0.82);
    windscreen.rotation.x = -0.22;

    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), headlightMat);
    headlight.position.set(0, 1.15, 1.18);

    const handlebars = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 10), chromeMat);
    handlebars.rotation.z = Math.PI / 2;
    handlebars.position.set(0, 1.26, 0.85);

    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 6, 12), seatMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.15, 0.55, 1);
    seat.position.set(0, 0.88, -0.05);

    const engineDeck = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.45, 8, 16), bodyMat);
    engineDeck.rotation.x = Math.PI / 2;
    engineDeck.scale.set(1.25, 0.52, 1);
    engineDeck.position.set(0, 0.62, -0.58);
    engineDeck.castShadow = true;

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.36, 6, 10), brakeLightMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(0, 0.72, -1.16);

    bodyTiltGroup.add(floor, frontShield, windscreen, headlight, handlebars, seat, engineDeck, tail);

    pizzaCarrierGroup.position.set(0, 0.86, -0.78);
    bodyTiltGroup.add(pizzaCarrierGroup);
    const carrierBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.9), carrierMat);
    carrierBox.position.y = 0.28;
    carrierBox.castShadow = true;
    pizzaCarrierGroup.add(carrierBox);

    for (let b = 0; b < 3; b++) {
      const pBox = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.72), cardboardMat);
      pBox.position.set(0, 0.62 + b * 0.09, 0);
      const label = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.085, 0.16), stripeMat);
      label.position.copy(pBox.position);
      pizzaBoxStack.add(pBox, label);
    }
    pizzaCarrierGroup.add(pizzaBoxStack);

    const wheelR = 0.34;
    const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 20);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(wheelR * 0.55, wheelR * 0.55, 0.26, 14);
    rimGeo.rotateZ(Math.PI / 2);

    [
      { x: 0, z: 1.05, isFront: true },
      { x: -0.66, z: -0.78, isFront: false },
      { x: 0.66, z: -0.78, isFront: false }
    ].forEach((wp) => {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, wheelR, wp.z);
      const spin = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      spin.add(tire, rim);
      pivot.add(spin);
      rootGroup.add(pivot);
      wheelSpinGroups.push(spin);
      if (wp.isFront) frontWheelPivots.push(pivot);
    });

    attachLightsAndFlames(1.2, -1.2, 0.18, 0.24, 1.05);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 3.0),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.22, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.03;
    rootGroup.add(shadowPlane);

    return {
      rootGroup,
      bodyTiltGroup,
      frontWheelPivots,
      wheelSpinGroups,
      brakeLightMat,
      headlightBeams,
      nitroFlames,
      pizzaCarrierGroup,
      pizzaBoxStack
    };
  }

  // --- CURVED & SCULPTED 4-WHEEL VEHICLES ---
  let bodyLength = 4.65;
  let bodyWidth = 2.1;
  let bodyHeight = 0.72;
  let cabinHeight = 0.62;
  let cabinLength = 2.15;
  let cabinOffsetZ = -0.22;
  let wheelRadius = 0.42;

  if (type === 'sports' || type === 'supercar') {
    bodyLength = 4.82;
    bodyWidth = 2.24;
    bodyHeight = 0.58;
    cabinHeight = 0.48;
    cabinLength = 1.98;
    cabinOffsetZ = -0.26;
    wheelRadius = 0.41;
  } else if (type === 'muscle') {
    bodyLength = 4.92;
    bodyWidth = 2.22;
    bodyHeight = 0.68;
    cabinHeight = 0.52;
    cabinLength = 1.92;
    cabinOffsetZ = -0.45;
    wheelRadius = 0.44;
  } else if (type === 'hatchback') {
    bodyLength = 4.28;
    bodyWidth = 2.12;
    bodyHeight = 0.72;
    cabinHeight = 0.64;
    cabinLength = 2.4;
    cabinOffsetZ = -0.35;
    wheelRadius = 0.42;
  } else if (type === 'pickup') {
    bodyLength = 5.12;
    bodyWidth = 2.26;
    bodyHeight = 0.82;
    cabinHeight = 0.7;
    cabinLength = 1.7;
    cabinOffsetZ = 0.35;
    wheelRadius = 0.47;
  } else if (type === 'van') {
    bodyLength = 5.02;
    bodyWidth = 2.22;
    bodyHeight = 0.88;
    cabinHeight = 0.8;
    cabinLength = 3.35;
    cabinOffsetZ = -0.45;
    wheelRadius = 0.44;
  } else if (type === 'suv') {
    bodyLength = 4.84;
    bodyWidth = 2.24;
    bodyHeight = 0.82;
    cabinHeight = 0.68;
    cabinLength = 2.7;
    cabinOffsetZ = -0.34;
    wheelRadius = 0.46;
  } else if (type === 'convertible') {
    bodyLength = 4.72;
    bodyWidth = 2.18;
    bodyHeight = 0.62;
    cabinHeight = 0.44;
    cabinLength = 1.75;
    cabinOffsetZ = -0.15;
    wheelRadius = 0.42;
  } else if (type === 'limo') {
    bodyLength = 6.9;
    bodyWidth = 2.14;
    bodyHeight = 0.72;
    cabinHeight = 0.62;
    cabinLength = 4.25;
    cabinOffsetZ = -0.3;
    wheelRadius = 0.42;
  } else if (type === 'buggy') {
    bodyLength = 4.15;
    bodyWidth = 2.34;
    bodyHeight = 0.64;
    cabinHeight = 0.66;
    cabinLength = 1.9;
    cabinOffsetZ = -0.15;
    wheelRadius = 0.52;
  } else if (type === 'classic') {
    bodyLength = 4.68;
    bodyWidth = 2.08;
    bodyHeight = 0.74;
    cabinHeight = 0.62;
    cabinLength = 2.0;
    cabinOffsetZ = -0.25;
    wheelRadius = 0.43;
  } else if (type === 'formula') {
    bodyLength = 5.05;
    bodyWidth = 2.26;
    bodyHeight = 0.46;
    cabinHeight = 0.4;
    cabinLength = 1.45;
    cabinOffsetZ = -0.25;
    wheelRadius = 0.44;
  }

  const chassisBottomY =
    type === 'pickup' || type === 'suv' || type === 'buggy'
      ? 0.44
      : type === 'formula'
      ? 0.24
      : 0.38;
  const bodyTopY = chassisBottomY + bodyHeight + 0.04;

  // 1. Sleek Rounded Rocker Skirts & Mudflaps
  const underbody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.18, bodyLength * 0.82, 4, 10),
    trimMat
  );
  underbody.rotation.x = Math.PI / 2;
  underbody.scale.set(bodyWidth * 2.2, 0.45, 1);
  underbody.position.y = chassisBottomY + 0.04;
  bodyTiltGroup.add(underbody);

  [-1, 1].forEach((side) => {
    const skirtWidth = type === 'suv' || type === 'pickup' ? 0.14 : 0.1;
    const skirt = new THREE.Mesh(
      new THREE.CapsuleGeometry(skirtWidth * 0.5, bodyLength * 0.48, 4, 8),
      carbonMat
    );
    skirt.rotation.x = Math.PI / 2;
    skirt.position.set(side * (bodyWidth / 2 + 0.02), chassisBottomY + 0.07, 0);
    bodyTiltGroup.add(skirt);
  });

  // 2. Curved Aerodynamic Lower Body Shell (Extruded Spline Silhouette with Rounded Bevels)
  const curvedChassisGeo = createCurvedBodyGeometry(bodyLength, bodyWidth, bodyHeight, chassisBottomY, type);
  const chassis = new THREE.Mesh(curvedChassisGeo, bodyMat);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyTiltGroup.add(chassis);

  // Subtle curved hood bulge + Custom Bonnet Mods (Stock / Vented / Supercharger Blower / Carbon)
  const hoodBulgeMat = bonnetStyle === 'carbon' ? carbonMat : bodyMat;
  const hoodBulge = new THREE.Mesh(
    new THREE.SphereGeometry(bodyWidth * 0.34, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    hoodBulgeMat
  );
  hoodBulge.scale.set(bonnetStyle === 'carbon' ? 1.18 : 1, bonnetStyle === 'carbon' ? 0.18 : 0.14, 1.9);
  hoodBulge.position.set(0, bodyTopY - 0.05, bodyLength * 0.28);
  bodyTiltGroup.add(hoodBulge);

  if (type === 'muscle' || bonnetStyle === 'blower') {
    const blower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.58, 12), chromeMat);
    blower.rotation.x = Math.PI / 2;
    blower.position.set(0, bodyTopY + 0.15, bodyLength * 0.28);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.12), trimMat);
    intake.position.set(0, bodyTopY + 0.24, bodyLength * 0.28 + 0.26);
    bodyTiltGroup.add(blower, intake);
  }

  if (type === 'muscle') {
    [-0.22, 0.22].forEach((sx) => {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.03, bodyLength * 0.86),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
      );
      stripe.position.set(sx, bodyTopY + 0.02, 0.1);
      bodyTiltGroup.add(stripe);
    });
  }

  if (type === 'sports' || type === 'supercar' || bonnetStyle === 'vented') {
    [-0.3, 0.3].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.42), carbonMat);
      vent.position.set(vx, bodyTopY - 0.01, bodyLength * 0.29);
      bodyTiltGroup.add(vent);
    });
  }

  if (type === 'sports' || type === 'supercar') {
    [-1, 1].forEach((side) => {
      const scoop = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.45, 6, 10), carbonMat);
      scoop.rotation.x = Math.PI / 2;
      scoop.position.set(side * (bodyWidth / 2 + 0.02), chassisBottomY + bodyHeight * 0.46, -0.35);
      bodyTiltGroup.add(scoop);
    });
  }

  if (type === 'hatchback') {
    for (let f = -1.5; f <= 1.5; f += 1) {
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), headlightMat);
      pod.position.set(f * 0.32, chassisBottomY + bodyHeight * 0.82, bodyLength / 2 + 0.04);
      bodyTiltGroup.add(pod);
    }
  }

  // Curved Front Lip Splitter & Contoured Custom Bumpers (Stock / Sport / Offroad Bullbar / Chrome)
  const bumperMat = bumperStyle === 'chrome' ? chromeMat : trimMat;
  const frontSplitter = new THREE.Mesh(
    new THREE.CapsuleGeometry(bumperStyle === 'sport' ? 0.09 : 0.06, bodyWidth * (bumperStyle === 'sport' ? 0.94 : 0.82), 4, 10),
    carbonMat
  );
  frontSplitter.rotation.z = Math.PI / 2;
  frontSplitter.position.set(0, chassisBottomY + 0.05, bodyLength / 2 + (bumperStyle === 'sport' ? 0.14 : 0.06));

  const frontBumper = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.12, bodyWidth * 0.86, 6, 12),
    bumperMat
  );
  frontBumper.rotation.z = Math.PI / 2;
  frontBumper.position.set(0, chassisBottomY + 0.18, bodyLength / 2 + 0.04);

  const rearBumper = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.13, bodyWidth * 0.86, 6, 12),
    bumperMat
  );
  rearBumper.rotation.z = Math.PI / 2;
  rearBumper.position.set(0, chassisBottomY + 0.19, -bodyLength / 2 - 0.04);
  bodyTiltGroup.add(frontSplitter, frontBumper, rearBumper);

  if (bumperStyle === 'offroad') {
    const bullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, bodyWidth * 0.72, 10), carbonMat);
    bullBar.rotation.z = Math.PI / 2;
    bullBar.position.set(0, chassisBottomY + 0.44, bodyLength / 2 + 0.18);
    const fogMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    [-0.36, 0.36].forEach((fx) => {
      const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), fogMat);
      fog.rotation.x = Math.PI / 2;
      fog.position.set(fx, chassisBottomY + 0.44, bodyLength / 2 + 0.21);
      bodyTiltGroup.add(fog);
    });
    bodyTiltGroup.add(bullBar);
  } else if (bumperStyle === 'sport') {
    [-0.55, 0, 0.55].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.22), carbonMat);
      fin.position.set(fx, chassisBottomY + 0.08, -bodyLength / 2 - 0.12);
      bodyTiltGroup.add(fin);
    });
  }

  // Slatted Chrome Grille
  const grilleFrame = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.12, bodyWidth * 0.42, 4, 10),
    trimMat
  );
  grilleFrame.rotation.z = Math.PI / 2;
  grilleFrame.position.set(0, chassisBottomY + bodyHeight * 0.5, bodyLength / 2 + 0.01);
  bodyTiltGroup.add(grilleFrame);

  for (let g = -1; g <= 1; g++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.44, 0.032, 0.09), chromeMat);
    slat.position.set(0, chassisBottomY + bodyHeight * 0.5 + g * 0.065, bodyLength / 2 + 0.03);
    bodyTiltGroup.add(slat);
  }

  // License Plates
  const plateTex = createLicensePlateTexture('PIZZA-1', maxAnisotropy);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4 });
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.04), plateMat);
  frontPlate.position.set(0, chassisBottomY + 0.19, bodyLength / 2 + 0.15);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.04), plateMat);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(0, chassisBottomY + 0.21, -bodyLength / 2 - 0.15);
  bodyTiltGroup.add(frontPlate, rearPlate);

  // Curved Wheel-Arch Flares (Half Torus Fenders framing each wheel!)
  const archGeo = new THREE.TorusGeometry(wheelRadius + 0.14, 0.08, 8, 16, Math.PI);
  archGeo.rotateY(Math.PI / 2);
  [
    [-bodyWidth / 2 - 0.01, bodyLength * 0.33],
    [bodyWidth / 2 + 0.01, bodyLength * 0.33],
    [-bodyWidth / 2 - 0.01, -bodyLength * 0.33],
    [bodyWidth / 2 + 0.01, -bodyLength * 0.33]
  ].forEach(([ax, az]) => {
    const arch = new THREE.Mesh(archGeo, trimMat);
    arch.position.set(ax, wheelRadius + 0.02, az);
    bodyTiltGroup.add(arch);
  });

  // Side Trim & Chrome Handles
  [-1, 1].forEach((side) => {
    [0.35, -0.55].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.14, 4, 8), chromeMat);
      handle.rotation.x = Math.PI / 2;
      handle.position.set(side * (bodyWidth / 2 + 0.025), bodyTopY - 0.14, hz);
      bodyTiltGroup.add(handle);
    });
  });

  // 3. Curved Glasshouse Canopy & Contoured Painted Roof Dome
  const cabinY = bodyTopY - 0.04;
  const roofWidth = bodyWidth * 0.82;

  const dash = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.8, 0.22, 0.32), interiorMat);
  dash.position.set(0, cabinY + 0.14, cabinOffsetZ + cabinLength * 0.24);
  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 16), carbonMat);
  steeringWheel.position.set(-0.34, cabinY + 0.26, cabinOffsetZ + cabinLength * 0.12);
  steeringWheel.rotation.x = -0.35;
  bodyTiltGroup.add(dash, steeringWheel);

  [-0.36, 0.36].forEach((sx) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.42), seatMat);
    cushion.position.set(sx, cabinY + 0.06, cabinOffsetZ + 0.08);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.12), seatMat);
    seatBack.position.set(sx, cabinY + 0.25, cabinOffsetZ - 0.1);
    seatBack.rotation.x = -0.18;
    bodyTiltGroup.add(cushion, seatBack);
  });

  // Rear bench seat for multi-seat sedans, SUVs, limos, hatchbacks & classics
  if (type !== 'formula' && type !== 'pickup' && type !== 'sports' && type !== 'supercar') {
    const rearCushion = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.72, 0.11, 0.46), seatMat);
    rearCushion.position.set(0, cabinY + 0.06, cabinOffsetZ - 0.58);
    const rearBack = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.72, 0.4, 0.12), seatMat);
    rearBack.position.set(0, cabinY + 0.24, cabinOffsetZ - 0.8);
    rearBack.rotation.x = -0.15;
    bodyTiltGroup.add(rearCushion, rearBack);
  }

  if (type === 'convertible' || type === 'formula') {
    // Open cockpit wind deflector & sleek aerodynamic roll hoop
    const windCurve = new THREE.Mesh(
      new THREE.BoxGeometry(roofWidth * 0.9, cabinHeight * 0.9, 0.08),
      glassMat
    );
    windCurve.position.set(0, cabinY + cabinHeight * 0.38, cabinOffsetZ + cabinLength * 0.42);
    windCurve.rotation.x = -0.52;
    const rollHoop = new THREE.Mesh(
      new THREE.TorusGeometry(type === 'formula' ? 0.38 : 0.62, 0.055, 8, 16, Math.PI),
      type === 'formula' ? carbonMat : chromeMat
    );
    rollHoop.position.set(0, cabinY + 0.14, cabinOffsetZ - cabinLength * 0.38);
    bodyTiltGroup.add(windCurve, rollHoop);
  } else if (type === 'buggy') {
    // Open tubular Baja roll cage
    [-roofWidth * 0.44, roofWidth * 0.44].forEach((rx) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, cabinLength * 0.92, 8), trimMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(rx, cabinY + cabinHeight * 0.85, cabinOffsetZ);
      const pillarF = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, cabinHeight * 0.95, 8), trimMat);
      pillarF.position.set(rx, cabinY + cabinHeight * 0.44, cabinOffsetZ + cabinLength * 0.42);
      pillarF.rotation.x = -0.25;
      const pillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, cabinHeight * 0.95, 8), trimMat);
      pillarR.position.set(rx, cabinY + cabinHeight * 0.44, cabinOffsetZ - cabinLength * 0.42);
      pillarR.rotation.x = 0.25;
      bodyTiltGroup.add(bar, pillarF, pillarR);
    });
  } else {
    const curvedGlassGeo = createCurvedCabinGeometry(cabinLength, roofWidth * 0.96, cabinHeight, type);
    const glassCanopy = new THREE.Mesh(curvedGlassGeo, glassMat);
    glassCanopy.position.set(0, cabinY, cabinOffsetZ);
    bodyTiltGroup.add(glassCanopy);

    // Curved painted roof shell capping the arched greenhouse + Custom Roof Mods
    const curvedRoofGeo = createCurvedCabinGeometry(cabinLength * 0.72, roofWidth * 0.9, cabinHeight * 0.18, type);
    const roofPanel = new THREE.Mesh(curvedRoofGeo, bodyMat);
    roofPanel.position.set(0, cabinY + cabinHeight * 0.86, cabinOffsetZ - 0.04);
    roofPanel.castShadow = true;
    bodyTiltGroup.add(roofPanel);

    const roofTopY = cabinY + cabinHeight * 0.98;
    if (roofStyle === 'sunroof') {
      const sunPane = new THREE.Mesh(
        new THREE.BoxGeometry(roofWidth * 0.56, 0.05, cabinLength * 0.38),
        new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.05, metalness: 0.4, clearcoat: 1.0 })
      );
      sunPane.position.set(0, roofTopY + 0.02, cabinOffsetZ + 0.04);
      bodyTiltGroup.add(sunPane);
    } else if (roofStyle === 'scoop') {
      const rScoop = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 6, 10), carbonMat);
      rScoop.rotation.x = Math.PI / 2;
      rScoop.scale.set(1.3, 0.6, 1);
      rScoop.position.set(0, roofTopY + 0.09, cabinOffsetZ + 0.05);
      bodyTiltGroup.add(rScoop);
    } else if (roofStyle === 'rack') {
      [-0.36, 0.36].forEach((bz) => {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, roofWidth * 0.78, 8), chromeMat);
        bar.rotation.z = Math.PI / 2;
        bar.position.set(0, roofTopY + 0.06, cabinOffsetZ + bz);
        bodyTiltGroup.add(bar);
      });
    }
  }

  // Formula Open-Wheel Aero Front Wing & Rear High Wing
  if (type === 'formula') {
    const fWing = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, bodyWidth * 0.96, 4, 10), carbonMat);
    fWing.rotation.z = Math.PI / 2;
    fWing.scale.set(0.5, 1, 2.5);
    fWing.position.set(0, chassisBottomY + 0.06, bodyLength / 2 + 0.26);
    const rWing = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, bodyWidth * 0.9, 4, 10), bodyMat);
    rWing.rotation.z = Math.PI / 2;
    rWing.scale.set(0.5, 1, 2.6);
    rWing.position.set(0, bodyTopY + 0.44, -bodyLength / 2 + 0.18);
    [-0.55, 0.55].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.22), carbonMat);
      strut.position.set(sx, bodyTopY + 0.22, -bodyLength / 2 + 0.18);
      bodyTiltGroup.add(strut);
    });
    bodyTiltGroup.add(fWing, rWing);
  }

  // Pickup Flatbed Rollbar & Cargo Bed
  if (type === 'pickup') {
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.84, 0.08, 1.75), carbonMat);
    bedFloor.position.set(0, bodyTopY + 0.02, -1.5);
    const rollBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 10), chromeMat);
    rollBarL.position.set(-0.78, bodyTopY + 0.36, -0.68);
    const rollBarR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 10), chromeMat);
    rollBarR.position.set(0.78, bodyTopY + 0.36, -0.68);
    const rollBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.62, 10), chromeMat);
    rollBarTop.rotation.z = Math.PI / 2;
    rollBarTop.position.set(0, bodyTopY + 0.7, -0.68);
    bodyTiltGroup.add(bedFloor, rollBarL, rollBarR, rollBarTop);
  }

  // Van Livery Side Panels
  if (type === 'van') {
    const liveryTex = createVanLiveryTexture(maxAnisotropy);
    const liveryMat = new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.45 });
    [-1, 1].forEach((side) => {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, cabinHeight * 0.8, cabinLength * 0.52), liveryMat);
      sidePanel.position.set(side * (roofWidth * 0.48), cabinY + cabinHeight * 0.46, cabinOffsetZ - 0.36);
      bodyTiltGroup.add(sidePanel);
    });
  }

  // SUV Spare Tire
  if (type === 'suv') {
    const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 18), tireMat);
    spareTire.rotation.x = Math.PI / 2;
    spareTire.position.set(0, bodyTopY - 0.08, -bodyLength / 2 - 0.12);
    const spareCover = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.24, 18), bodyMat);
    spareCover.rotation.x = Math.PI / 2;
    spareCover.position.copy(spareTire.position);
    bodyTiltGroup.add(spareTire, spareCover);
  }

  // Contoured Side Mirrors
  [-1, 1].forEach((side) => {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), trimMat);
    stalk.position.set(side * (bodyWidth / 2 + 0.04), bodyTopY + 0.04, cabinOffsetZ + cabinLength * 0.32);
    const mirrorCap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), bodyMat);
    mirrorCap.scale.set(1.2, 0.85, 1.3);
    mirrorCap.position.set(side * (bodyWidth / 2 + 0.12), bodyTopY + 0.07, cabinOffsetZ + cabinLength * 0.32);
    bodyTiltGroup.add(stalk, mirrorCap);
  });

  // Curved Trunk Deck & Custom Rear Spoilers (Stock / Ducktail / GT Wing / Touring Luggage Rack)
  const effectiveWingType =
    trunkStyle === 'gt_wing'
      ? 'gt_wing'
      : trunkStyle === 'ducktail'
      ? 'ducktail'
      : trunkStyle === 'luggage'
      ? 'luggage'
      : type === 'sports' || type === 'supercar' || type === 'hatchback'
      ? 'gt_wing'
      : type === 'muscle'
      ? 'ducktail'
      : 'none';

  if (effectiveWingType === 'gt_wing') {
    const wingY = type === 'hatchback' ? cabinY + cabinHeight + 0.06 : bodyTopY + 0.28;
    const wingZ = type === 'hatchback' ? cabinOffsetZ - cabinLength * 0.42 : -bodyLength / 2 + 0.24;
    const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, bodyWidth * 0.82, 4, 10), carbonMat);
    wing.rotation.z = Math.PI / 2;
    wing.scale.set(0.55, 1, 2.2);
    wing.position.set(0, wingY, wingZ);
    wing.castShadow = true;
    bodyTiltGroup.add(wing);
    if (type !== 'hatchback') {
      [-0.64, 0.64].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.16), carbonMat);
        strut.position.set(sx, bodyTopY + 0.14, wingZ);
        bodyTiltGroup.add(strut);
      });
    }
  } else if (effectiveWingType === 'ducktail') {
    const ducktail = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.86, 0.14, 0.18), carbonMat);
    ducktail.position.set(0, bodyTopY + 0.07, -bodyLength / 2 + 0.14);
    ducktail.rotation.x = -0.38;
    bodyTiltGroup.add(ducktail);
  } else if (effectiveWingType === 'luggage') {
    const trunkRack = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.64, 0.04, 0.62), chromeMat);
    trunkRack.position.set(0, bodyTopY + 0.04, -bodyLength / 2 + 0.42);
    const strapCase = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.22, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
    );
    strapCase.position.set(0, bodyTopY + 0.16, -bodyLength / 2 + 0.42);
    bodyTiltGroup.add(trunkRack, strapCase);
  }

  // 4. Curved Wraparound Headlights, LED DRLs & Taillights
  const drlMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), headlightMat);
    hl.scale.set(1.45, 0.75, 0.8);
    hl.position.set(side * bodyWidth * 0.34, chassisBottomY + bodyHeight * 0.56, bodyLength / 2 - 0.04);
    const drl = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.32, 4, 8), drlMat);
    drl.rotation.z = Math.PI / 2;
    drl.position.set(side * bodyWidth * 0.34, chassisBottomY + bodyHeight * 0.44, bodyLength / 2 + 0.02);
    bodyTiltGroup.add(hl, drl);
  });

  [-bodyWidth * 0.33, bodyWidth * 0.33].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), brakeLightMat);
    tl.rotation.z = Math.PI / 2;
    tl.position.set(tx, chassisBottomY + bodyHeight * 0.58, -bodyLength / 2 + 0.01);
    bodyTiltGroup.add(tl);
  });

  const exhaustOffsets =
    type === 'sports' || type === 'supercar' || type === 'muscle'
      ? [-0.66, -0.5, 0.5, 0.66]
      : [-0.58, 0.58];
  exhaustOffsets.forEach((ex) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.28, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, chassisBottomY + 0.09, -bodyLength / 2 - 0.12);
    bodyTiltGroup.add(pipe);
  });

  // 5. Interior & Trunk Pizza Storage (Passenger Seat, Rear Bench, Van Cargo Bay, or Pickup Bed)
  bodyTiltGroup.add(pizzaCarrierGroup);

  if (type === 'pickup') {
    // Secured neatly inside the rear pickup truck bed
    pizzaCarrierGroup.position.set(0, bodyTopY + 0.05, -1.42);
    const bedBag = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.42, 1.05), carrierMat);
    bedBag.position.set(0, 0.21, 0);
    bedBag.castShadow = true;
    pizzaCarrierGroup.add(bedBag);

    for (let b = 0; b < 3; b++) {
      const pBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.085, 0.76), cardboardMat);
      pBox.position.set(0, 0.47 + b * 0.095, 0);
      pBox.rotation.y = b % 2 === 0 ? 0.05 : -0.05;
      pBox.castShadow = true;
      const label = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.16), stripeMat);
      label.position.copy(pBox.position);
      pizzaBoxStack.add(pBox, label);
    }
  } else if (type === 'van') {
    // Stacked inside the rear cargo compartment of the delivery van
    pizzaCarrierGroup.position.set(0, cabinY + 0.04, cabinOffsetZ - 0.62);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(roofWidth * 0.76, 0.06, 1.35), interiorMat);
    shelf.position.set(0, 0.03, 0);
    const cargoBag = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.42, 0.85), carrierMat);
    cargoBag.position.set(0, 0.26, -0.2);
    pizzaCarrierGroup.add(shelf, cargoBag);

    for (let b = 0; b < 3; b++) {
      const pBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.075, 0.66), cardboardMat);
      pBox.position.set(0, 0.1 + b * 0.085, 0.42);
      const label = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.15), stripeMat);
      label.position.copy(pBox.position);
      pizzaBoxStack.add(pBox, label);
    }
  } else if (type === 'buggy') {
    // Strapped into the rear utility rack behind seats inside roll-cage frame
    pizzaCarrierGroup.position.set(0, bodyTopY + 0.04, -bodyLength * 0.31);
    const strapBag = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.74), carrierMat);
    strapBag.position.set(0, 0.18, 0);
    pizzaCarrierGroup.add(strapBag);
    for (let b = 0; b < 3; b++) {
      const pBox = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.075, 0.64), cardboardMat);
      pBox.position.set(0, 0.39 + b * 0.085, 0);
      const label = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.14), stripeMat);
      label.position.copy(pBox.position);
      pizzaBoxStack.add(pBox, label);
    }
  } else {
    // Sedans, Coupes, Supercars, Muscle, Convertibles, SUVs, Limos:
    // Thermal bag & pizza boxes tucked cleanly inside on the front passenger seat & rear cabin/trunk deck
    pizzaCarrierGroup.position.set(0, cabinY + 0.06, cabinOffsetZ);

    const frontBag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.42), carrierMat);
    frontBag.position.set(0.36, 0.18, 0.12);
    pizzaCarrierGroup.add(frontBag);

    for (let b = 0; b < 2; b++) {
      const seatBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.065, 0.42), cardboardMat);
      seatBox.position.set(0.36, 0.34 + b * 0.075, 0.12);
      seatBox.rotation.y = b === 0 ? 0.08 : -0.06;
      const seatLabel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.12), stripeMat);
      seatLabel.position.copy(seatBox.position);
      pizzaBoxStack.add(seatBox, seatLabel);
    }

    if (type !== 'formula') {
      const trunkZ = type === 'sports' || type === 'supercar' ? -0.58 : -0.6;
      const rearBag = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.5), carrierMat);
      rearBag.position.set(0, 0.16, trunkZ);
      pizzaCarrierGroup.add(rearBag);

      for (let b = 0; b < 2; b++) {
        const rearBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.48), cardboardMat);
        rearBox.position.set(0, 0.31 + b * 0.078, trunkZ);
        const rearLabel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.14), stripeMat);
        rearLabel.position.copy(rearBox.position);
        pizzaBoxStack.add(rearBox, rearLabel);
      }
    }
  }
  pizzaCarrierGroup.add(pizzaBoxStack);

  attachLightsAndFlames(bodyLength / 2, -bodyLength / 2, bodyWidth * 0.34, 0.58, chassisBottomY + bodyHeight * 0.64);

  // 6. 4 Detailed Wheels with 5 Lug Bolts, Brake Discs & Red Calipers
  const wheelWidth = type === 'sports' || type === 'supercar' || type === 'muscle' ? 0.36 : 0.32;
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 24);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.6, wheelRadius * 0.6, wheelWidth + 0.02, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const rotorGeo = new THREE.CylinderGeometry(wheelRadius * 0.46, wheelRadius * 0.46, wheelWidth * 0.5, 16);
  rotorGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(wheelRadius * 0.18, wheelRadius * 0.18, wheelWidth + 0.04, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const lugGeo = new THREE.CylinderGeometry(0.018, 0.018, wheelWidth + 0.05, 6);
  lugGeo.rotateZ(Math.PI / 2);

  [
    { x: -bodyWidth / 2 - 0.04, z: bodyLength * 0.33, isFront: true },
    { x: bodyWidth / 2 + 0.04, z: bodyLength * 0.33, isFront: true },
    { x: -bodyWidth / 2 - 0.04, z: -bodyLength * 0.33, isFront: false },
    { x: bodyWidth / 2 + 0.04, z: -bodyLength * 0.33, isFront: false }
  ].forEach((wp) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wp.x, wheelRadius, wp.z);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.16), caliperMat);
    caliper.position.set(0, 0.08, -0.14);
    steerPivot.add(caliper);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    const rotor = new THREE.Mesh(rotorGeo, chromeMat);
    const hub = new THREE.Mesh(hubGeo, trimMat);

    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(wheelWidth + 0.03, wheelRadius * 1.08, 0.055), trimMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      spinGroup.add(spoke);
    }
    for (let l = 0; l < 5; l++) {
      const a = (l * Math.PI * 2) / 5;
      const lug = new THREE.Mesh(lugGeo, chromeMat);
      lug.position.set(0, Math.sin(a) * wheelRadius * 0.24, Math.cos(a) * wheelRadius * 0.24);
      spinGroup.add(lug);
    }

    spinGroup.add(tire, rim, rotor, hub);
    steerPivot.add(spinGroup);
    rootGroup.add(steerPivot);

    wheelSpinGroups.push(spinGroup);
    if (wp.isFront) {
      frontWheelPivots.push(steerPivot);
    }
  });

  // 7. Soft Contact Shadow Plane
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 64;
  shadowCanvas.height = 64;
  const shCtx = shadowCanvas.getContext('2d');
  if (shCtx) {
    const grad = shCtx.createRadialGradient(32, 32, 6, 32, 32, 30);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.58)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
    shCtx.fillStyle = grad;
    shCtx.fillRect(0, 0, 64, 64);
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(bodyWidth * 1.5, bodyLength * 1.25),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  rootGroup.add(shadowPlane);

  return {
    rootGroup,
    bodyTiltGroup,
    frontWheelPivots,
    wheelSpinGroups,
    brakeLightMat,
    headlightBeams,
    nitroFlames,
    pizzaCarrierGroup,
    pizzaBoxStack
  };
}
