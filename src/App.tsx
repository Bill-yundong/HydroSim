import { createSignal, createEffect } from 'solid-js';
import TerrainRenderer from './components/TerrainRenderer';
import { floodSimulator } from './utils/flood-simulator';
import {
  initDB,
  addHydrologyPoints,
  generateMockHydrologyPoints,
  getHydrologyPoints,
} from './utils/database';
import { SimulationResult } from './types';
import './utils/index.css';

export default function App() {
  const [waterLevel, setWaterLevel] = createSignal(60);
  const [damStress, setDamStress] = createSignal(0);
  const [isSimulating, setIsSimulating] = createSignal(false);
  const [simulationProgress, setSimulationProgress] = createSignal(0);
  const [simulationResults, setSimulationResults] = createSignal<SimulationResult[]>([]);
  const [dbInitialized, setDbInitialized] = createSignal(false);
  const [pointCount, setPointCount] = createSignal(0);
  const [config, setConfig] = createSignal({
    duration: 100,
    timeStep: 0.5,
    initialWaterLevel: 60,
    inflowRate: 500,
  });

  createEffect(async () => {
    await initDB();
    setDbInitialized(true);

    const points = generateMockHydrologyPoints(10000);
    await addHydrologyPoints(points);
    setPointCount(points.length);
  });

  const handleStressUpdate = (stress: number) => {
    setDamStress(stress);
  };

  const runSimulation = async () => {
    setIsSimulating(true);
    setSimulationProgress(0);
    setWaterLevel(config().initialWaterLevel);

    try {
      const results = await floodSimulator.simulateAsync(config(), (progress, currentWaterLevel) => {
        setSimulationProgress(progress);
        setWaterLevel(currentWaterLevel);
      });

      setSimulationResults(results);

      if (results.length > 0) {
        const finalResult = results[results.length - 1];
        setWaterLevel(finalResult.waterLevel);
      }
    } catch (error) {
      console.error('Simulation failed:', error);
    } finally {
      setIsSimulating(false);
    }
  };

  const updateConfig = (key: string, value: number) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const safetyFactor = () => {
    const stress = damStress();
    if (stress < 30) return 1.5;
    if (stress < 60) return 1.2;
    if (stress < 80) return 1.0;
    return 0.8;
  };

  const getStressColor = () => {
    const stress = damStress();
    if (stress < 30) return '#22c55e';
    if (stress < 60) return '#eab308';
    if (stress < 80) return '#f97316';
    return '#ef4444';
  };

  const getSafetyLevelText = () => {
    const sf = safetyFactor();
    if (sf >= 1.2) return '安全';
    if (sf >= 1.0) return '注意';
    if (sf >= 0.9) return '警告';
    return '危险';
  };

  return (
    <div class="app-container">
      <TerrainRenderer waterLevel={waterLevel()} onStressUpdate={handleStressUpdate} />
      
      <div class="sidebar">
        <div class="header">
          <h1>HydroSim</h1>
          <p>水电站调峰决策系统</p>
        </div>

        <div class="section">
          <div class="section-title">
            <span class="status-dot status-active" />
            实时状态
          </div>
          
          <div class="grid-stats">
            <div class="stat-card">
              <div class="stat-value">{waterLevel().toFixed(1)}</div>
              <div class="stat-label">
                水位<span class="stat-unit">m</span>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-value" style={{ color: getStressColor() }}>
                {damStress().toFixed(1)}
              </div>
              <div class="stat-label">
                坝体应力<span class="stat-unit">MPa</span>
              </div>
            </div>
          </div>
          
          <div class="stat-card">
            <div class="stat-value">{safetyFactor().toFixed(2)}</div>
            <div class="stat-label">
              安全系数 - {getSafetyLevelText()}
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">
            <span>📊</span>
            数据缓存
          </div>
          <div class="stat-card">
            <div class="stat-value">{pointCount()}</div>
            <div class="stat-label">
              水文观测点 (IndexedDB)
            </div>
            {dbInitialized() && (
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#22c55e' }}>
                ✓ 数据库已初始化
              </div>
            )}
          </div>
        </div>

        <div class="section">
          <div class="section-title">
            <span>⚙️</span>
            模拟参数
          </div>
          
          <div class="control-group">
            <label class="control-label">模拟时长: {config().duration}s</label>
            <input
              type="range"
              class="control-input"
              min="10"
              max="200"
              value={config().duration}
              onInput={(e) => updateConfig('duration', Number(e.currentTarget.value))}
            />
          </div>

          <div class="control-group">
            <label class="control-label">时间步长: {config().timeStep}s</label>
            <input
              type="range"
              class="control-input"
              min="0.1"
              max="2"
              step="0.1"
              value={config().timeStep}
              onInput={(e) => updateConfig('timeStep', Number(e.currentTarget.value))}
            />
          </div>

          <div class="control-group">
            <label class="control-label">初始水位: {config().initialWaterLevel}m</label>
            <input
              type="range"
              class="control-input"
              min="20"
              max="150"
              value={config().initialWaterLevel}
              onInput={(e) => updateConfig('initialWaterLevel', Number(e.currentTarget.value))}
            />
          </div>

          <div class="control-group">
            <label class="control-label">入库流量: {config().inflowRate}m³/s</label>
            <input
              type="range"
              class="control-input"
              min="100"
              max="1000"
              value={config().inflowRate}
              onInput={(e) => updateConfig('inflowRate', Number(e.currentTarget.value))}
            />
          </div>

          <button
            class="btn btn-primary"
            onClick={runSimulation}
            disabled={isSimulating()}
          >
            {isSimulating() ? '模拟中...' : '运行洪峰演进模拟'}
          </button>

          {isSimulating() && (
            <div class="progress-bar">
              <div
                class="progress-fill"
                style={{ width: `${simulationProgress() * 100}%` }}
              />
            </div>
          )}
        </div>

        {simulationResults().length > 0 && (
          <div class="section">
            <div class="section-title">
              <span>📈</span>
              模拟结果
            </div>
            <div class="chart-container">
              <div style={{ fontSize: '13px', marginBottom: '8px' }}>
                洪峰演进曲线 (最后 10 个点)
              </div>
              <div style={{ display: 'flex', gap: '4px', height: '80px', alignItems: 'flex-end' }}>
                {simulationResults()
                  .slice(-10)
                  .map((result, i) => (
                    <div
                      style={{
                        flex: 1,
                        background: `linear-gradient(to top, #3b82f6, #60a5fa)`,
                        height: `${(result.peakFlow / 1000) * 100}%`,
                        borderRadius: '2px',
                      }}
                      title={`时间: ${result.time.toFixed(1)}s, 流量: ${result.peakFlow.toFixed(0)}m³/s`}
                    />
                  ))}
              </div>
            </div>
            <div class="grid-stats">
              <div class="stat-card">
                <div class="stat-value">
                  {Math.max(...simulationResults().map((r) => r.peakFlow)).toFixed(0)}
                </div>
                <div class="stat-label">
                  最大洪峰<span class="stat-unit">m³/s</span>
                </div>
              </div>
              <div class="stat-card">
                <div class="stat-value">
                  {Math.max(...simulationResults().map((r) => r.waterLevel)).toFixed(1)}
                </div>
                <div class="stat-label">
                  最高水位<span class="stat-unit">m</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
