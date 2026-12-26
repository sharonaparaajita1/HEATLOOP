import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { AlertsView } from './components/views/AlertsView';
import { AuditView } from './components/views/AuditView';
import { BenchmarkingView } from './components/views/BenchmarkingView';
import { CarbonView } from './components/views/CarbonView';
import { CoolingView } from './components/views/CoolingView';
import { DigitalTwinView } from './components/views/DigitalTwinView';
import { EnergyView } from './components/views/EnergyView';
import { HeatRecoveryView } from './components/views/HeatRecoveryView';
import { HistoryView } from './components/views/HistoryView';
import { LandingView } from './components/views/LandingView';
import { LiveMonitoringView } from './components/views/LiveMonitoringView';
import { OptimizationView } from './components/views/OptimizationView';
import { OverviewView } from './components/views/OverviewView';
import { ReportsView } from './components/views/ReportsView';
import { ScenariosView } from './components/views/ScenariosView';
import { SettingsView } from './components/views/SettingsView';
import { ThermalView } from './components/views/ThermalView';
import { WaterView } from './components/views/WaterView';
import { DEFAULT_CONFIG, DEFAULT_THRESHOLDS, DEFAULT_UNITS, DEFAULT_WEIGHTS } from './data/demoData';
import { runWholeSystemOptimization } from './engine/optimizer';
import { evaluateSystem } from './engine/systemModel';
import type {
  AlertThresholds,
  InfrastructureConfig,
  NavSectionId,
  OptimizationResult,
  OptimizationWeights,
  SavedSimulation,
  SensorReading,
  UnitSettings,
} from './types/heatloop';
import {
  loadConfig,
  loadHistory,
  loadSensorHistory,
  loadTheme,
  loadThresholds,
  loadUnits,
  loadWeights,
  saveConfig,
  saveHistory,
  saveSensorHistory,
  saveTheme,
  saveThresholds,
  saveUnits,
  saveWeights,
} from './utils/storage';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('landing');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [config, setConfig] = useState<InfrastructureConfig>(() => loadConfig());
  const [weights, setWeights] = useState<OptimizationWeights>(() => loadWeights());
  const [thresholds, setThresholds] = useState<AlertThresholds>(() => loadThresholds());
  const [units, setUnits] = useState<UnitSettings>(() => loadUnits());
  const [history, setHistory] = useState<SavedSimulation[]>(() => loadHistory());
  const [sensorHistory, setSensorHistory] = useState<SensorReading[]>(() => loadSensorHistory());
  const [optimization, setOptimization] = useState<OptimizationResult | null>(null);
  const [toast, setToast] = useState<string>('');

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist user configurations automatically
  useEffect(() => saveConfig(config), [config]);
  useEffect(() => saveWeights(weights), [weights]);
  useEffect(() => saveThresholds(thresholds), [thresholds]);
  useEffect(() => saveUnits(units), [units]);
  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveSensorHistory(sensorHistory), [sensorHistory]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? '' : cur));
    }, 3200);
  }, []);

  // Central interconnected calculation engine
  const snapshot = useMemo(
    () => evaluateSystem(config, weights, thresholds),
    [config, weights, thresholds]
  );

  const handleConfigPatch = useCallback((patch: Partial<InfrastructureConfig>) => {
    setConfig((prev) => ({
      ...prev,
      ...patch,
      dataSource: patch.dataSource ?? (prev.dataSource === 'demo' ? 'user' : prev.dataSource),
    }));
  }, []);

  const handleRunOptimization = useCallback(() => {
    const res = runWholeSystemOptimization(config, weights, thresholds);
    setOptimization(res);
    setActiveSection('optimization');
    showToast(
      res.status === 'infeasible'
        ? 'Optimization finished: constraint limit reached.'
        : `Optimization converged (${res.status.toUpperCase()}).`
    );
  }, [config, weights, thresholds, showToast]);

  const handleApplyOptimized = useCallback(
    (optCfg: InfrastructureConfig) => {
      setConfig({ ...optCfg, dataSource: 'user' });
      showToast('Optimized configuration applied to active baseline.');
    },
    [showToast]
  );

  const handleSaveRun = useCallback(
    (customName?: string, customConfig?: InfrastructureConfig) => {
      const targetCfg = customConfig ?? config;
      const targetSnap = customConfig
        ? evaluateSystem(customConfig, weights, thresholds)
        : snapshot;
      const now = new Date();
      const entry: SavedSimulation = {
        id: `sim-${Date.now()}`,
        name:
          customName ??
          `${targetCfg.facilityName.split('(')[0].trim()} — ${now.toLocaleDateString()}`,
        createdAt: now.toISOString(),
        scenarioLabel: customName ? 'Saved Scenario' : targetCfg.dataSource === 'demo' ? 'Demo Baseline' : 'Active Run',
        config: targetCfg,
        baselineKWhDay: targetSnap.energy.totalKWhDay,
        optimizedKWhDay: optimization && !customConfig ? optimization.optimizedSnapshot.energy.totalKWhDay : null,
        baselineCarbonKgDay: targetSnap.carbon.netOperationalEmissionsKgDay,
        optimizedCarbonKgDay: optimization && !customConfig ? optimization.optimizedSnapshot.carbon.netOperationalEmissionsKgDay : null,
        baselineWaterLDay: targetSnap.water.netFreshwaterConsumptionLPerDay,
        optimizedWaterLDay: optimization && !customConfig ? optimization.optimizedSnapshot.water.netFreshwaterConsumptionLPerDay : null,
        pue: targetSnap.energy.pue,
        wue: targetSnap.water.annualWUE,
        sustainabilityScore: targetSnap.carbon.sustainabilityScore,
        optimizationStatus: optimization && !customConfig ? optimization.status : 'baseline_only',
        notes: `${targetCfg.coolingTech.replace('_', ' ')} · ${targetCfg.serverCount} servers · ${targetCfg.ambientTempC} °C ambient`,
      };
      setHistory((prev) => [entry, ...prev]);
      showToast(`Archived "${entry.name}" to Simulation History.`);
    },
    [config, snapshot, weights, thresholds, optimization, showToast]
  );

  const handleResetDemo = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    setWeights(DEFAULT_WEIGHTS);
    setThresholds(DEFAULT_THRESHOLDS);
    setUnits(DEFAULT_UNITS);
    setOptimization(null);
    showToast('Reset to default HEATLOOP reference demo dataset.');
  }, [showToast]);

  const handleAddSensorReading = useCallback((reading: SensorReading) => {
    setSensorHistory((prev) => [reading, ...prev].slice(0, 60));
  }, []);

  const handleNavigate = useCallback((id: NavSectionId) => {
    setActiveSection(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const renderView = () => {
    switch (activeSection) {
      case 'landing':
        return (
          <LandingView
            snapshot={snapshot}
            onNavigate={handleNavigate}
            onRunQuickOptimize={handleRunOptimization}
          />
        );
      case 'overview':
        return (
          <OverviewView
            snapshot={snapshot}
            optimization={optimization}
            history={history}
            units={units}
            onNavigate={handleNavigate}
            onRunOptimize={handleRunOptimization}
          />
        );
      case 'thermal':
        return (
          <ThermalView
            config={config}
            snapshot={snapshot}
            units={units}
            onChange={handleConfigPatch}
          />
        );
      case 'heat_recovery':
        return (
          <HeatRecoveryView
            config={config}
            snapshot={snapshot}
            onChange={handleConfigPatch}
          />
        );
      case 'cooling':
        return (
          <CoolingView
            config={config}
            snapshot={snapshot}
            onChange={handleConfigPatch}
          />
        );
      case 'water':
        return (
          <WaterView
            config={config}
            snapshot={snapshot}
            units={units}
            onChange={handleConfigPatch}
          />
        );
      case 'energy':
        return (
          <EnergyView
            config={config}
            snapshot={snapshot}
            onChange={handleConfigPatch}
          />
        );
      case 'carbon':
        return (
          <CarbonView
            config={config}
            snapshot={snapshot}
            onChange={handleConfigPatch}
          />
        );
      case 'optimization':
        return (
          <OptimizationView
            weights={weights}
            onChangeWeights={setWeights}
            optimization={optimization}
            onRunOptimization={handleRunOptimization}
            onApplyOptimized={handleApplyOptimized}
          />
        );
      case 'scenarios':
        return (
          <ScenariosView
            baselineConfig={config}
            baselineSnapshot={snapshot}
            weights={weights}
            thresholds={thresholds}
            onPromoteToBaseline={(cfg) => {
              setConfig({ ...cfg, dataSource: 'user' });
              setOptimization(null);
              showToast('Scenario promoted to active baseline.');
            }}
            onSaveScenarioToHistory={(name, cfg) => handleSaveRun(name, cfg)}
          />
        );
      case 'digital_twin':
        return <DigitalTwinView snapshot={snapshot} />;
      case 'benchmarking':
        return <BenchmarkingView snapshot={snapshot} optimization={optimization} />;
      case 'audit':
        return <AuditView snapshot={snapshot} optimization={optimization} />;
      case 'monitoring':
        return (
          <LiveMonitoringView
            snapshot={snapshot}
            sensorHistory={sensorHistory}
            onAddSensorReading={handleAddSensorReading}
            onClearSensorHistory={() => setSensorHistory([])}
          />
        );
      case 'alerts':
        return (
          <AlertsView
            snapshot={snapshot}
            thresholds={thresholds}
            onChangeThresholds={setThresholds}
          />
        );
      case 'reports':
        return <ReportsView snapshot={snapshot} optimization={optimization} />;
      case 'history':
        return (
          <HistoryView
            history={history}
            onLoadConfig={(cfg, label) => {
              setConfig(cfg);
              setOptimization(null);
              setActiveSection('overview');
              showToast(`Loaded "${label}" into active workspace.`);
            }}
            onDeleteItem={(id) => {
              setHistory((prev) => prev.filter((item) => item.id !== id));
              showToast('Simulation removed from archive.');
            }}
            onSaveCurrent={() => handleSaveRun()}
          />
        );
      case 'settings':
        return (
          <SettingsView
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            units={units}
            onChangeUnits={setUnits}
            config={config}
            onChangeConfig={handleConfigPatch}
            weights={weights}
            onChangeWeights={setWeights}
            onResetDemo={handleResetDemo}
          />
        );
    }
  };

  return (
    <AppShell
      activeSection={activeSection}
      onNavigate={handleNavigate}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      dataSource={config.dataSource}
      alertCount={snapshot.alerts.length}
      onSaveSimulation={() => handleSaveRun()}
      onResetDemo={handleResetDemo}
    >
      {renderView()}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#09110F] dark:bg-emerald-600 text-white text-xs font-medium shadow-lg border border-emerald-500/40"
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}
