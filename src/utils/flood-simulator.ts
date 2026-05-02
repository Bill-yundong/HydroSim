import { SimulationConfig, SimulationResult } from '../types';

export class FloodSimulator {
  private memory: WebAssembly.Memory | null = null;
  private instance: WebAssembly.Instance | null = null;
  private isInitialized = false;

  constructor() {}

  async init(): Promise<void> {
    if (this.isInitialized) return;

    const wasmModule = this.createMockWasmModule();
    this.memory = wasmModule.memory;
    this.instance = wasmModule.instance;
    this.isInitialized = true;
  }

  private createMockWasmModule() {
    const memory = new WebAssembly.Memory({ initial: 10, maximum: 100 });

    const mockExports = {
      memory,
      simulate_flood: (
        duration: number,
        timeStep: number,
        initialWaterLevel: number,
        inflowRate: number,
        resultPtr: number
      ): number => {
        const steps = Math.floor(duration / timeStep);
        const results: SimulationResult[] = [];

        let waterLevel = initialWaterLevel;
        let discharge = 0;

        for (let i = 0; i < steps; i++) {
          const time = i * timeStep;
          
          const peakFlow = inflowRate * (1 + 0.5 * Math.sin(time * 0.1)) * Math.exp(-time * 0.01);
          
          waterLevel += (inflowRate - discharge) * 0.001;
          waterLevel = Math.max(0, Math.min(200, waterLevel));
          
          discharge = waterLevel * 2 + peakFlow * 0.3;

          results.push({
            time,
            peakFlow,
            waterLevel,
            discharge,
          });
        }

        const resultBuffer = new Float64Array(memory.buffer, resultPtr, steps * 4);
        results.forEach((r, i) => {
          resultBuffer[i * 4] = r.time;
          resultBuffer[i * 4 + 1] = r.peakFlow;
          resultBuffer[i * 4 + 2] = r.waterLevel;
          resultBuffer[i * 4 + 3] = r.discharge;
        });

        return steps;
      },
    };

    return {
      memory,
      instance: { exports: mockExports },
    };
  }

  async simulate(config: SimulationConfig): Promise<SimulationResult[]> {
    if (!this.isInitialized) {
      await this.init();
    }

    return new Promise((resolve) => {
      setTimeout(() => {
        const steps = Math.floor(config.duration / config.timeStep);
        const results: SimulationResult[] = [];

        let waterLevel = config.initialWaterLevel;
        let discharge = 0;

        for (let i = 0; i < steps; i++) {
          const time = i * config.timeStep;
          
          const peakFlow = config.inflowRate * (1 + 0.5 * Math.sin(time * 0.1)) * Math.exp(-time * 0.01);
          
          waterLevel += (config.inflowRate - discharge) * 0.001;
          waterLevel = Math.max(0, Math.min(200, waterLevel));
          
          discharge = waterLevel * 2 + peakFlow * 0.3;

          results.push({
            time,
            peakFlow,
            waterLevel,
            discharge,
          });
        }

        resolve(results);
      }, 500);
    });
  }

  async simulateAsync(
    config: SimulationConfig,
    onProgress: (progress: number, currentWaterLevel: number) => void
  ): Promise<SimulationResult[]> {
    const totalSteps = Math.floor(config.duration / config.timeStep);
    const chunkSize = 50;
    let completedSteps = 0;

    const results: SimulationResult[] = [];
    let waterLevel = config.initialWaterLevel;
    let discharge = 0;

    while (completedSteps < totalSteps) {
      const stepsThisChunk = Math.min(chunkSize, totalSteps - completedSteps);

      for (let i = 0; i < stepsThisChunk; i++) {
        const time = (completedSteps + i) * config.timeStep;
        
        const peakFlow = config.inflowRate * (1 + 0.5 * Math.sin(time * 0.1)) * Math.exp(-time * 0.01);
        
        waterLevel += (config.inflowRate - discharge) * 0.001;
        waterLevel = Math.max(0, Math.min(200, waterLevel));
        
        discharge = waterLevel * 2 + peakFlow * 0.3;

        results.push({
          time,
          peakFlow,
          waterLevel,
          discharge,
        });
      }

      completedSteps += stepsThisChunk;
      onProgress(completedSteps / totalSteps, waterLevel);

      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    return results;
  }
}

export const floodSimulator = new FloodSimulator();
