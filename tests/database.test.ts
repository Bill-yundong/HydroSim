import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { initDB, addHydrologyPoint, addHydrologyPoints, getHydrologyPoints, getPointsByTimeRange, saveSnapshot, getSnapshot, clearHydrologyPoints, generateMockHydrologyPoints } from '../src/utils/database';

describe('IndexedDB 水文数据缓存系统', () => {
  let db: any;

  beforeAll(async () => {
    db = await initDB();
  });

  afterAll(async () => {
    await db.close();
  });

  beforeEach(async () => {
    await clearHydrologyPoints();
  });

  describe('数据生成与存储', () => {
    it('应该能生成指定数量的水文观测点', () => {
      const points = generateMockHydrologyPoints(100);
      expect(points.length).toBe(100);
      expect(points[0]).toHaveProperty('id');
      expect(points[0]).toHaveProperty('timestamp');
      expect(points[0]).toHaveProperty('waterLevel');
    });

    it('应该能生成万级水文观测点', () => {
      const points = generateMockHydrologyPoints(10000);
      expect(points.length).toBe(10000);
    });

    it('应该能添加单个水文观测点', async () => {
      const point = generateMockHydrologyPoints(1)[0];
      await addHydrologyPoint(point);
      const points = await getHydrologyPoints();
      expect(points.length).toBe(1);
      expect(points[0].id).toBe(point.id);
    });

    it('应该能批量添加水文观测点', async () => {
      const points = generateMockHydrologyPoints(100);
      await addHydrologyPoints(points);
      const retrieved = await getHydrologyPoints();
      expect(retrieved.length).toBe(100);
    });
  });

  describe('数据查询与检索', () => {
    it('应该能获取所有水文观测点', async () => {
      const points = generateMockHydrologyPoints(50);
      await addHydrologyPoints(points);
      const retrieved = await getHydrologyPoints();
      expect(retrieved.length).toBe(50);
    });

    it('应该能按时间范围查询水文观测点', async () => {
      const now = Date.now();
      const points = [
        { ...generateMockHydrologyPoints(1)[0], timestamp: now - 86400000, id: 'old' },
        { ...generateMockHydrologyPoints(1)[0], timestamp: now - 3600000, id: 'recent' },
        { ...generateMockHydrologyPoints(1)[0], timestamp: now, id: 'current' }
      ];
      await addHydrologyPoints(points);
      
      const results = await getPointsByTimeRange(now - 7200000, now + 3600000);
      expect(results.length).toBe(2);
      expect(results.some(p => p.id === 'recent')).toBe(true);
      expect(results.some(p => p.id === 'current')).toBe(true);
    });
  });

  describe('快照功能', () => {
    it('应该能保存和获取快照', async () => {
      const snapshotId = 'test-snapshot';
      const data = generateMockHydrologyPoints(10);
      await saveSnapshot(snapshotId, data);
      const snapshot = await getSnapshot(snapshotId);
      
      expect(snapshot).toBeDefined();
      expect(snapshot?.id).toBe(snapshotId);
      expect(snapshot?.data.length).toBe(10);
    });
  });

  describe('数据清理', () => {
    it('应该能清空所有水文观测点', async () => {
      const points = generateMockHydrologyPoints(100);
      await addHydrologyPoints(points);
      let retrieved = await getHydrologyPoints();
      expect(retrieved.length).toBe(100);
      
      await clearHydrologyPoints();
      retrieved = await getHydrologyPoints();
      expect(retrieved.length).toBe(0);
    });
  });
});
