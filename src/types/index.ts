export interface HydrologyPoint {
  id: string;
  timestamp: number;
  latitude: number;
  longitude: number;
  elevation: number;
  waterLevel: number;
  flowRate: number;
  temperature: number;
  velocity: number;
}

export interface DamStressData {
  stress: number;
  displacement: number;
  safetyFactor: number;
}

export interface SimulationResult {
  time: number;
  peakFlow: number;
  waterLevel: number;
  discharge: number;
}

export interface TerrainPoint {
  x: number;
  y: number;
  z: number;
}

export interface SimulationConfig {
  duration: number;
  timeStep: number;
  initialWaterLevel: number;
  inflowRate: number;
}
