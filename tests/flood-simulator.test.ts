import { describe, it, expect } from 'vitest';
import { floodSimulator } from '../src/utils/flood-simulator';

describe('Wasm 洪峰演进模拟引擎', () => {
  describe('模拟引擎初始化', () => {
    it('应该能初始化模拟引擎', async () => {
      await floodSimulator.init();
    });
  });

  describe('洪峰演进模拟', () => {
    const testConfig = {
      duration: 10,
      timeStep: 1,
      initialWaterLevel: 60,
      inflowRate: 500
    };

    it('应该能执行洪峰演进模拟', async () => {
      const results = await floodSimulator.simulate(testConfig);
      expect(results.length).toBeGreaterThan(0);
    });

    it('模拟结果应该包含必要字段', async () => {
      const results = await floodSimulator.simulate(testConfig);
      const result = results[0];
      expect(result).toHaveProperty('time');
      expect(result).toHaveProperty('peakFlow');
      expect(result).toHaveProperty('waterLevel');
      expect(result).toHaveProperty('discharge');
    });

    it('水位应该在模拟过程中变化', async () => {
      const results = await floodSimulator.simulate(testConfig);
      const firstLevel = results[0].waterLevel;
      const lastLevel = results[results.length - 1].waterLevel;
      expect(firstLevel).not.toBe(lastLevel);
    });

    it('洪峰流量应该呈现合理的变化趋势', async () => {
      const results = await floodSimulator.simulate(testConfig);
      const peakFlows = results.map(r => r.peakFlow);
      const maxFlow = Math.max(...peakFlows);
      expect(maxFlow).toBeGreaterThan(testConfig.inflowRate * 0.5);
    });
  });

  describe('异步模拟与进度回调', () => {
    const testConfig = {
      duration: 100,
      timeStep: 1,
      initialWaterLevel: 60,
      inflowRate: 500
    };

    it('应该能执行异步模拟', async () => {
      const progressUpdates: number[] = [];
      const waterLevelUpdates: number[] = [];

      const results = await floodSimulator.simulateAsync(testConfig, (progress, waterLevel) => {
        progressUpdates.push(progress);
        waterLevelUpdates.push(waterLevel);
      });

      expect(results.length).toBeGreaterThan(0);
      expect(progressUpdates.length).toBeGreaterThan(0);
      expect(waterLevelUpdates.length).toBeGreaterThan(0);
    });

    it('进度应该从0递增到1', async () => {
      const progressUpdates: number[] = [];

      await floodSimulator.simulateAsync(testConfig, (progress) => {
        progressUpdates.push(progress);
      });

      expect(progressUpdates[0]).toBeGreaterThanOrEqual(0);
      expect(progressUpdates[progressUpdates.length - 1]).toBeCloseTo(1, 1);
    });

    it('水位应该在回调中实时更新', async () => {
      const waterLevelUpdates: number[] = [];

      await floodSimulator.simulateAsync(testConfig, (_, waterLevel) => {
        waterLevelUpdates.push(waterLevel);
      });

      if (waterLevelUpdates.length > 1) {
        const firstLevel = waterLevelUpdates[0];
        const lastLevel = waterLevelUpdates[waterLevelUpdates.length - 1];
        expect(firstLevel).not.toBe(lastLevel);
      } else {
        expect(waterLevelUpdates.length).toBeGreaterThan(0);
      }
    });
  });

  describe('模拟参数影响测试', () => {
    it('不同入流率应该产生不同结果', async () => {
      const config1 = { duration: 10, timeStep: 1, initialWaterLevel: 60, inflowRate: 200 };
      const config2 = { duration: 10, timeStep: 1, initialWaterLevel: 60, inflowRate: 800 };
      
      const results1 = await floodSimulator.simulate(config1);
      const results2 = await floodSimulator.simulate(config2);
      
      const maxFlow1 = Math.max(...results1.map(r => r.peakFlow));
      const maxFlow2 = Math.max(...results2.map(r => r.peakFlow));
      
      expect(maxFlow2).toBeGreaterThan(maxFlow1);
    });
  });
});
