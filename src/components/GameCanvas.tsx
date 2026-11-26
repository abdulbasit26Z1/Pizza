import React, { useEffect, useRef } from 'react';
import { ThreeEngine, GameEngineState } from '../game/threeEngine';
import { Vehicle, PizzaOrder, VehicleCustomization, GameSettings } from '../types';

interface GameCanvasProps {
  activeVehicle: Vehicle;
  vehicleCustomization?: VehicleCustomization;
  settings: GameSettings;
  activeOrder: PizzaOrder | null;
  fuel: number;
  tireCondition: number;
  tireWearMultiplier: number;
  nitroCapacityMultiplier: number;
  isDrivingPaused: boolean;
  onStateUpdate: (state: GameEngineState) => void;
  onDeliverComplete: () => void;
  onCollectItem: (kind: 'coin' | 'nitro' | 'repair' | 'fuel', bonusCash: number) => void;
  onSpeedTrapHit: (bonusCash: number) => void;
  engineRef: React.MutableRefObject<ThreeEngine | null>;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  activeVehicle,
  vehicleCustomization,
  settings,
  activeOrder,
  fuel,
  tireCondition,
  tireWearMultiplier,
  nitroCapacityMultiplier,
  isDrivingPaused,
  onStateUpdate,
  onDeliverComplete,
  onCollectItem,
  onSpeedTrapHit,
  engineRef
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateUpdateRef = useRef(onStateUpdate);
  const deliverCompleteRef = useRef(onDeliverComplete);
  const collectItemRef = useRef(onCollectItem);
  const speedTrapHitRef = useRef(onSpeedTrapHit);

  stateUpdateRef.current = onStateUpdate;
  deliverCompleteRef.current = onDeliverComplete;
  collectItemRef.current = onCollectItem;
  speedTrapHitRef.current = onSpeedTrapHit;

  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new ThreeEngine(containerRef.current);
    engineRef.current = engine;

    engine.setVehicle(activeVehicle, vehicleCustomization);
    engine.applySettings(settings);
    engine.setFuelAndTires(fuel, tireCondition);
    engine.setTireWearMultiplier(tireWearMultiplier);
    engine.setNitroCapacityMultiplier(nitroCapacityMultiplier);
    engine.setDestination(activeOrder);
    engine.setCallbacks(
      (state) => stateUpdateRef.current(state),
      () => deliverCompleteRef.current(),
      (kind, bonusCash) => collectItemRef.current(kind, bonusCash),
      (bonusCash) => speedTrapHitRef.current(bonusCash)
    );

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.applySettings(settings);
    }
  }, [settings]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setVehicle(activeVehicle, vehicleCustomization);
      engineRef.current.setFuelAndTires(fuel, tireCondition);
    }
  }, [
    activeVehicle,
    vehicleCustomization?.paintColor,
    vehicleCustomization?.bonnetStyle,
    vehicleCustomization?.trunkStyle,
    vehicleCustomization?.bumperStyle,
    vehicleCustomization?.roofStyle,
    vehicleCustomization?.seatColor
  ]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setDestination(activeOrder);
    }
  }, [activeOrder]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setTireWearMultiplier(tireWearMultiplier);
    }
  }, [tireWearMultiplier]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setNitroCapacityMultiplier(nitroCapacityMultiplier);
    }
  }, [nitroCapacityMultiplier]);

  useEffect(() => {
    if (isDrivingPaused && engineRef.current) {
      engineRef.current.stopAudioOnPause();
    }
  }, [isDrivingPaused]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-100">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};
