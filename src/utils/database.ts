import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { HydrologyPoint } from '../types';

interface HydroSimDB extends DBSchema {
  hydrologyPoints: {
    key: string;
    value: HydrologyPoint;
    indexes: { 'by-timestamp': number; 'by-location': [number, number] };
  };
  snapshots: {
    key: string;
    value: {
      id: string;
      timestamp: number;
      data: HydrologyPoint[];
    };
  };
}

let db: IDBPDatabase<HydroSimDB> | null = null;

export const initDB = async (): Promise<IDBPDatabase<HydroSimDB>> => {
  if (db) return db;

  db = await openDB<HydroSimDB>('HydroSimDB', 1, {
    upgrade(db) {
      const pointStore = db.createObjectStore('hydrologyPoints', { keyPath: 'id' });
      pointStore.createIndex('by-timestamp', 'timestamp');
      pointStore.createIndex('by-location', ['latitude', 'longitude']);

      db.createObjectStore('snapshots', { keyPath: 'id' });
    },
  });

  return db;
};

export const addHydrologyPoint = async (point: HydrologyPoint): Promise<void> => {
  const database = await initDB();
  await database.put('hydrologyPoints', point);
};

export const addHydrologyPoints = async (points: HydrologyPoint[]): Promise<void> => {
  const database = await initDB();
  const tx = database.transaction('hydrologyPoints', 'readwrite');
  for (const point of points) {
    tx.store.put(point);
  }
  await tx.done;
};

export const getHydrologyPoints = async (): Promise<HydrologyPoint[]> => {
  const database = await initDB();
  return await database.getAll('hydrologyPoints');
};

export const getPointsByTimeRange = async (
  startTime: number,
  endTime: number
): Promise<HydrologyPoint[]> => {
  const database = await initDB();
  const index = database.transaction('hydrologyPoints').store.index('by-timestamp');
  return await index.getAll(IDBKeyRange.bound(startTime, endTime));
};

export const saveSnapshot = async (
  id: string,
  data: HydrologyPoint[]
): Promise<void> => {
  const database = await initDB();
  await database.put('snapshots', {
    id,
    timestamp: Date.now(),
    data,
  });
};

export const getSnapshot = async (id: string) => {
  const database = await initDB();
  return await database.get('snapshots', id);
};

export const clearHydrologyPoints = async (): Promise<void> => {
  const database = await initDB();
  await database.clear('hydrologyPoints');
};

export const generateMockHydrologyPoints = (count: number = 10000): HydrologyPoint[] => {
  const points: HydrologyPoint[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    points.push({
      id: `point-${i}`,
      timestamp: now - Math.random() * 86400000 * 7,
      latitude: 30 + Math.random() * 5,
      longitude: 100 + Math.random() * 10,
      elevation: Math.random() * 500,
      waterLevel: 50 + Math.random() * 100,
      flowRate: Math.random() * 1000,
      temperature: 10 + Math.random() * 20,
      velocity: Math.random() * 5,
    });
  }

  return points;
};
