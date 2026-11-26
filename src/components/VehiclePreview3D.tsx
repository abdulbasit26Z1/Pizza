import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Vehicle, VehicleCustomization } from '../types';
import { createDetailedVehicle } from '../game/vehicleBuilder';

interface VehiclePreview3DProps {
  vehicle: Vehicle;
  customization?: VehicleCustomization;
  className?: string;
  interactive?: boolean;
  showPizzaBoxes?: boolean;
}

export const VehiclePreview3D: React.FC<VehiclePreview3DProps> = ({
  vehicle,
  customization,
  className = 'w-full h-full min-h-[260px]',
  interactive = false,
  showPizzaBoxes = true
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const carGroupRef = useRef<THREE.Group | null>(null);
  const yawOffsetRef = useRef(0.65);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  // Initialize Three.js Studio Turntable Renderer once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const aspect = w / h;
    const baseDist = 6.4;
    const dist = aspect > 1 ? baseDist * Math.max(1, aspect * 0.72) : baseDist;

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.2, 50);
    camera.position.set(0, 2.35, dist);
    camera.lookAt(0, 0.85, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x94a3b8, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.6);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.7);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    // Showroom Turntable Pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.3, 0.18, 40),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.15 })
    );
    pedestal.position.y = -0.09;
    scene.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.92, 3.06, 40),
      new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ring);

    const carMount = new THREE.Group();
    scene.add(carMount);
    carGroupRef.current = carMount;

    // Build initial vehicle
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rig = createDetailedVehicle(vehicle.color, vehicle.type, maxAniso, customization);
    rig.pizzaBoxStack.visible = showPizzaBoxes;
    carMount.add(rig.rootGroup);

    let disposed = false;
    let rafId: number | null = null;
    let timeoutId: number | null = null;
    const clock = new THREE.Clock();

    const onResize = () => {
      if (!container || disposed) return;
      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      camera.aspect = cw / ch;
      const asp = cw / ch;
      camera.position.z = asp > 1 ? 6.4 * Math.max(1, asp * 0.72) : 6.4;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    const renderFrame = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!draggingRef.current) {
        yawOffsetRef.current += dt * 0.55;
      }
      if (carGroupRef.current) {
        carGroupRef.current.rotation.y = yawOffsetRef.current;
      }
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timeoutId = window.setTimeout(renderFrame, 90);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    clock.start();
    renderFrame();

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (timeoutId !== null) clearTimeout(timeoutId);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Swap 3D vehicle mesh cleanly whenever vehicle or customization changes
  useEffect(() => {
    const mount = carGroupRef.current;
    if (!mount) return;
    while (mount.children.length > 0) {
      mount.remove(mount.children[0]);
    }
    const rig = createDetailedVehicle(vehicle.color, vehicle.type, 4, customization);
    rig.pizzaBoxStack.visible = showPizzaBoxes;
    mount.add(rig.rootGroup);
  }, [
    vehicle.color,
    vehicle.type,
    showPizzaBoxes,
    customization?.paintColor,
    customization?.bonnetStyle,
    customization?.trunkStyle,
    customization?.bumperStyle,
    customization?.roofStyle,
    customization?.seatColor
  ]);

  return (
    <div
      ref={containerRef}
      onPointerDown={
        interactive
          ? (e) => {
              draggingRef.current = true;
              lastXRef.current = e.clientX;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
          : undefined
      }
      onPointerMove={
        interactive
          ? (e) => {
              if (!draggingRef.current) return;
              const dx = e.clientX - lastXRef.current;
              lastXRef.current = e.clientX;
              yawOffsetRef.current += dx * 0.014;
            }
          : undefined
      }
      onPointerUp={
        interactive
          ? () => {
              draggingRef.current = false;
            }
          : undefined
      }
      onPointerCancel={
        interactive
          ? () => {
              draggingRef.current = false;
            }
          : undefined
      }
      className={`relative w-full h-full min-h-[260px] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 select-none ${
        interactive ? 'cursor-grab active:cursor-grabbing touch-none' : ''
      } ${className}`}
    >
      {interactive && (
        <span className="pointer-events-none absolute bottom-1.5 right-2 text-[10px] font-semibold text-slate-500 bg-white/85 px-2 py-0.5 rounded-md border border-slate-200">
          Drag to rotate 3D
        </span>
      )}
    </div>
  );
};
