import { describe, it, expect } from 'vitest';
import type { HydrologyPoint, DamStressData, SimulationResult, TerrainPoint, SimulationConfig } from '../src/types';

describe('TypeScript 类型定义', () => {
  describe('HydrologyPoint', () => {
    it('应该能创建有效的水文观测点对象', () => {
      const point: HydrologyPoint = {
        id: 'test-1',
        timestamp: Date.now(),
        latitude: 30.5,
        longitude: 105.2,
        elevation: 100,
        waterLevel: 65,
        flowRate: 300,
        temperature: 15,
        velocity: 2.5
      };
      
      expect(point.id).toBe('test-1');
      expect(point.waterLevel).toBe(65);
    });
  });

  describe('DamStressData', () => {
    it('应该能创建有效的坝体应力数据对象', () => {
      const stressData: DamStressData = {
        stress: 45.5,
        displacement: 0.8,
        safetyFactor: 1.2
      };
      
      expect(stressData.stress).toBe(45.5);
      expect(stressData.safetyFactor).toBe(1.2);
    });
  });

  describe('SimulationResult', () => {
    it('应该能创建有效的模拟结果对象', () => {
      const result: SimulationResult = {
        time: 10.5,
        peakFlow: 600,
        waterLevel: 75,
        discharge: 180
      };
      
      expect(result.time).toBe(10.5);
      expect(result.waterLevel).toBe(75);
    });
  });

  describe('SimulationConfig', () => {
    it('应该能创建有效的模拟配置对象', () => {
      const config: SimulationConfig = {
        duration: 100,
        timeStep: 0.5,
        initialWaterLevel: 60,
        inflowRate: 500
      };
      
      expect(config.duration).toBe(100);
      expect(config.inflowRate).toBe(500);
    });
  });

  describe('类型兼容性', () => {
    it('模拟结果数组应该能正确存储多个结果', () => {
      const results: SimulationResult[] = [
        { time: 1, peakFlow: 500, waterLevel: 60, discharge: 120 },
        { time: 2, peakFlow: 550, waterLevel: 62, discharge: 125 },
        { time: 3, peakFlow: 600, waterLevel: 65, discharge: 130 }
      ];
      
      expect(results.length).toBe(3);
      expect(results[2].peakFlow).toBe(600);
    });
  });
});
