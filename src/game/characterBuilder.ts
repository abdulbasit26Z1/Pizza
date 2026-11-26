import * as THREE from 'three';
import { CustomerAppearance } from '../types';

export interface CharacterRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  torsoGroup: THREE.Group;
  indicatorRing?: THREE.Mesh;
  phaseOffset: number;
}

export interface CharacterOptions extends CustomerAppearance {
  isChef?: boolean;
  scale?: number;
}

export function createDetailedCharacter(options: CharacterOptions): CharacterRig {
  const {
    skinColor,
    shirtColor,
    pantsColor,
    hairColor,
    hairStyle,
    hasBag = false,
    isChef = false,
    scale = 1.05
  } = options;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Materials with realistic roughness/metalness contrast
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: isChef ? 0xffffff : shirtColor,
    roughness: 0.85,
    metalness: 0.04
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: isChef ? 0xdc2626 : new THREE.Color(shirtColor).multiplyScalar(0.72),
    roughness: 0.8
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isChef ? 0x1e293b : pantsColor,
    roughness: 0.88,
    metalness: 0.02
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.1 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.78, metalness: 0.05 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.5, metalness: 0.2 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.9 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });

  // Helper to build one articulated leg (pivot at hip y = 0.90)
  const buildLeg = (xOffset: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.90, 0);

    // Thigh
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.42, 12), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Knee cap
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), pantsMat);
    knee.position.y = -0.42;
    legPivot.add(knee);

    // Shin
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.064, 0.36, 12), pantsMat);
    shin.position.y = -0.60;
    shin.castShadow = true;
    legPivot.add(shin);

    // Shoe upper (centered slightly forward)
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.09, 0.24), shoeMat);
    shoeUpper.position.set(0, -0.81, 0.04);
    shoeUpper.castShadow = true;
    legPivot.add(shoeUpper);

    // Sneaker rubber sole (sits flush at y = -0.90 => world y = 0)
    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.045, 0.255), soleMat);
    shoeSole.position.set(0, -0.877, 0.04);
    shoeSole.receiveShadow = true;
    legPivot.add(shoeSole);

    return legPivot;
  };

  const leftLegPivot = buildLeg(-0.13);
  const rightLegPivot = buildLeg(0.13);
  root.add(leftLegPivot, rightLegPivot);

  // Pelvis + Belt
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), pantsMat);
  pelvis.position.set(0, 0.93, 0);
  pelvis.castShadow = true;
  root.add(pelvis);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.435, 0.05, 0.255), beltMat);
  belt.position.set(0, 0.99, 0);
  root.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.02), metalMat);
  buckle.position.set(0, 0.99, 0.13);
  root.add(buckle);

  // Torso group
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.0, 0);
  root.add(torsoGroup);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.25), shirtMat);
  chest.position.set(0, 0.24, 0);
  chest.castShadow = true;
  chest.receiveShadow = true;
  torsoGroup.add(chest);

  // Collar / scarf accent
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.06, 12), collarMat);
  collar.position.set(0, 0.48, 0);
  torsoGroup.add(collar);

  // Front pocket or buttons
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.015), collarMat);
  pocket.position.set(0.11, 0.31, 0.128);
  torsoGroup.add(pocket);

  // Chef apron
  if (isChef) {
    const apronMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.8 });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.62, 0.02), apronMat);
    apron.position.set(0, 0.06, 0.135);
    apron.castShadow = true;
    torsoGroup.add(apron);
  }

  // Arms (Baazu) with shoulder & elbow articulation
  const buildArm = (side: -1 | 1): { shoulder: THREE.Group; forearm: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.295, 0.44, 0);

    // Shoulder sleeve cap
    const sleeveCap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), shirtMat);
    sleeveCap.castShadow = true;
    shoulder.add(sleeveCap);

    // Upper sleeve + arm
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.16, 10), shirtMat);
    sleeve.position.y = -0.08;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.12, 10), skinMat);
    upperArm.position.y = -0.20;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    // Elbow pivot
    const forearm = new THREE.Group();
    forearm.position.set(0, -0.26, 0);
    shoulder.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    forearm.add(elbow);

    const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.22, 10), skinMat);
    lowerArm.position.y = -0.11;
    lowerArm.castShadow = true;
    forearm.add(lowerArm);

    // Wristwatch on left arm
    if (side === -1) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.025, 10), metalMat);
      watch.position.y = -0.19;
      forearm.add(watch);
    }

    // Hand + Thumb
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), skinMat);
    hand.position.y = -0.24;
    hand.scale.set(0.85, 1.1, 0.65);
    hand.castShadow = true;
    forearm.add(hand);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.03, 4, 6), skinMat);
    thumb.position.set(-side * 0.03, -0.23, 0.025);
    thumb.rotation.z = side * 0.5;
    forearm.add(thumb);

    return { shoulder, forearm };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  torsoGroup.add(leftArm.shoulder, rightArm.shoulder);

  // Optional shopping bag in left hand
  if (hasBag && !isChef) {
    const bagGroup = new THREE.Group();
    bagGroup.position.set(0, -0.26, 0);
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.09), bagMat);
    bagBody.position.y = -0.15;
    bagBody.castShadow = true;
    const bagHandle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 12, Math.PI), handleMat);
    bagHandle.position.y = -0.04;
    bagGroup.add(bagBody, bagHandle);
    leftArm.forearm.add(bagGroup);
  }

  // Chef pizza box stack or wooden pizza peel
  if (isChef) {
    const peelMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    const peelHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.45, 8), peelMat);
    peelHandle.rotation.x = Math.PI / 2;
    peelHandle.position.set(0, -0.24, 0.16);
    const peelBlade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.30), peelMat);
    peelBlade.position.set(0, -0.24, 0.44);
    rightArm.forearm.add(peelHandle, peelBlade);
  }

  // Neck & Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.50, 0);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.10, 10), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 16), skinMat);
  head.position.y = 0.21;
  head.scale.set(0.95, 1.06, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), skinMat);
    ear.position.set(side * 0.155, 0.20, 0);
    ear.scale.set(0.5, 1.0, 0.7);
    headGroup.add(ear);
  });

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.045, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.20, 0.165);
  headGroup.add(nose);

  // Eyes + Eyebrows
  [-0.056, 0.056].forEach((ex) => {
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), eyeWhiteMat);
    eyeWhite.position.set(ex, 0.235, 0.14);
    eyeWhite.scale.set(1.0, 0.85, 0.55);
    headGroup.add(eyeWhite);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), pupilMat);
    pupil.position.set(ex, 0.235, 0.153);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.015), hairMat);
    brow.position.set(ex, 0.27, 0.148);
    headGroup.add(brow);
  });

  // Smile / Mouth
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI), mouthMat);
  mouth.rotation.x = Math.PI;
  mouth.position.set(0, 0.155, 0.15);
  headGroup.add(mouth);

  // Hair / Hat Styles
  if (isChef) {
    const chefHatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.165, 0.10, 16), chefHatMat);
    band.position.y = 0.34;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12), chefHatMat);
    puff.position.y = 0.44;
    puff.scale.set(1.0, 0.85, 1.0);
    puff.castShadow = true;
    headGroup.add(band, puff);
  } else if (hairStyle === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
    dome.position.y = 0.23;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.16), capMat);
    brim.position.set(0, 0.25, 0.16);
    brim.rotation.x = 0.15;
    headGroup.add(dome, brim);
  } else if (hairStyle === 'beanie') {
    const beanieMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), beanieMat);
    dome.position.y = 0.22;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), beanieMat);
    pom.position.y = 0.41;
    headGroup.add(dome, pom);
  } else {
    // Sculpted hair cap
    const hairDome = new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairDome.position.set(0, 0.225, -0.01);
    hairDome.rotation.x = -0.18;
    headGroup.add(hairDome);

    if (hairStyle === 'ponytail') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), hairMat);
      bun.position.set(0, 0.24, -0.18);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 10), hairMat);
      tail.position.set(0, 0.14, -0.21);
      tail.rotation.x = -0.25;
      headGroup.add(bun, tail);
    }
  }

  return {
    group: root,
    headGroup,
    leftArmPivot: leftArm.shoulder,
    rightArmPivot: rightArm.shoulder,
    rightForearmPivot: rightArm.forearm,
    leftForearmPivot: leftArm.forearm,
    leftLegPivot,
    rightLegPivot,
    torsoGroup,
    phaseOffset: Math.random() * Math.PI * 2
  };
}

export function animateCharacter(
  rig: CharacterRig,
  elapsedTime: number,
  mode: 'idle' | 'waving' | 'chef' | 'walking'
) {
  const t = elapsedTime + rig.phaseOffset;

  // Gentle breathing on torso
  rig.torsoGroup.position.y = 1.0 + Math.sin(t * 2.2) * 0.012;

  if (mode === 'waving') {
    // Customer waving eagerly for their pizza!
    rig.rightArmPivot.rotation.z = 2.45 + Math.sin(t * 7.0) * 0.22;
    rig.rightArmPivot.rotation.x = -0.35;
    rig.rightForearmPivot.rotation.z = 0.35 + Math.sin(t * 7.0 + 0.6) * 0.35;

    rig.leftArmPivot.rotation.z = -0.15;
    rig.leftArmPivot.rotation.x = Math.sin(t * 2.5) * 0.06;
    rig.leftForearmPivot.rotation.x = -0.25;

    rig.headGroup.rotation.y = Math.sin(t * 1.8) * 0.18;
    rig.headGroup.rotation.x = -0.05;

    // Slight bounce in knees / weight shift
    rig.leftLegPivot.rotation.x = Math.sin(t * 3.5) * 0.04;
    rig.rightLegPivot.rotation.x = -Math.sin(t * 3.5) * 0.04;
  } else if (mode === 'chef') {
    // Shopkeeper / Chef welcoming driver with paddle & gentle wave
    rig.rightArmPivot.rotation.z = 0.35;
    rig.rightArmPivot.rotation.x = -0.55 + Math.sin(t * 2.5) * 0.08;
    rig.rightForearmPivot.rotation.x = -0.4;

    rig.leftArmPivot.rotation.z = -1.7 + Math.sin(t * 4.5) * 0.25;
    rig.leftArmPivot.rotation.x = -0.25;
    rig.leftForearmPivot.rotation.z = -0.3 + Math.sin(t * 4.5) * 0.2;

    rig.headGroup.rotation.y = Math.sin(t * 1.4) * 0.2;
  } else if (mode === 'walking') {
    const stride = Math.sin(t * 5.2);
    rig.torsoGroup.position.y = 1.0 + Math.abs(Math.sin(t * 5.2)) * 0.028;

    rig.leftLegPivot.rotation.x = stride * 0.42;
    rig.rightLegPivot.rotation.x = -stride * 0.42;

    rig.leftArmPivot.rotation.z = -0.12;
    rig.leftArmPivot.rotation.x = -stride * 0.32;
    rig.leftForearmPivot.rotation.x = -0.28;

    rig.rightArmPivot.rotation.z = 0.12;
    rig.rightArmPivot.rotation.x = stride * 0.32;
    rig.rightForearmPivot.rotation.x = -0.28;

    rig.headGroup.rotation.y = Math.sin(t * 1.2) * 0.12;
    rig.headGroup.rotation.x = 0;
  } else {
    // Natural sidewalk idle stance
    rig.rightArmPivot.rotation.z = 0.12 + Math.sin(t * 1.6) * 0.03;
    rig.rightArmPivot.rotation.x = Math.sin(t * 1.3) * 0.05;
    rig.rightForearmPivot.rotation.z = 0;
    rig.rightForearmPivot.rotation.x = -0.18;

    rig.leftArmPivot.rotation.z = -0.12 - Math.sin(t * 1.6) * 0.03;
    rig.leftArmPivot.rotation.x = -Math.sin(t * 1.3) * 0.05;
    rig.leftForearmPivot.rotation.x = -0.2;

    rig.headGroup.rotation.y = Math.sin(t * 0.9) * 0.22;
    rig.headGroup.rotation.x = Math.sin(t * 0.6) * 0.04;
    rig.leftLegPivot.rotation.x = 0;
    rig.rightLegPivot.rotation.x = 0;
  }
}
