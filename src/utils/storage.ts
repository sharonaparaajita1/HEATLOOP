import {
  DEFAULT_CONFIG,
  DEFAULT_THRESHOLDS,
  DEFAULT_UNITS,
  DEFAULT_WEIGHTS,
} from '../data/demoData';
import type {
  AlertThresholds,
  InfrastructureConfig,
  OptimizationWeights,
  SavedSimulation,
  SensorReading,
  UnitSettings,
} from '../types/heatloop';

const KEYS = {
  config: 'heatloop.config.v1',
  weights: 'heatloop.weights.v1',
  thresholds: 'heatloop.thresholds.v1',
  units: 'heatloop.units.v1',
  history: 'heatloop.history.v1',
  theme: 'heatloop.theme.v1',
  sensors: 'heatloop.sensors.v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadConfig(): InfrastructureConfig {
  const stored = safeRead<Partial<InfrastructureConfig>>(KEYS.config, {});
  return {
    ...DEFAULT_CONFIG,
    ...stored,
    heatReuseAllocations: {
      ...DEFAULT_CONFIG.heatReuseAllocations,
      ...(stored.heatReuseAllocations ?? {}),
    },
  };
}

export function saveConfig(config: InfrastructureConfig): void {
  safeWrite(KEYS.config, config);
}

export function loadWeights(): OptimizationWeights {
  return { ...DEFAULT_WEIGHTS, ...safeRead<Partial<OptimizationWeights>>(KEYS.weights, {}) };
}

export function saveWeights(weights: OptimizationWeights): void {
  safeWrite(KEYS.weights, weights);
}

export function loadThresholds(): AlertThresholds {
  return { ...DEFAULT_THRESHOLDS, ...safeRead<Partial<AlertThresholds>>(KEYS.thresholds, {}) };
}

export function saveThresholds(t: AlertThresholds): void {
  safeWrite(KEYS.thresholds, t);
}

export function loadUnits(): UnitSettings {
  return { ...DEFAULT_UNITS, ...safeRead<Partial<UnitSettings>>(KEYS.units, {}) };
}

export function saveUnits(u: UnitSettings): void {
  safeWrite(KEYS.units, u);
}

export function loadHistory(): SavedSimulation[] {
  return safeRead<SavedSimulation[]>(KEYS.history, []);
}

export function saveHistory(items: SavedSimulation[]): void {
  safeWrite(KEYS.history, items);
}

export function loadTheme(): 'dark' | 'light' {
  const t = safeRead<string>(KEYS.theme, 'dark');
  return t === 'light' ? 'light' : 'dark';
}

export function saveTheme(theme: 'dark' | 'light'): void {
  safeWrite(KEYS.theme, theme);
}

export function loadSensorHistory(): SensorReading[] {
  return safeRead<SensorReading[]>(KEYS.sensors, []);
}

export function saveSensorHistory(readings: SensorReading[]): void {
  safeWrite(KEYS.sensors, readings.slice(0, 60));
}
