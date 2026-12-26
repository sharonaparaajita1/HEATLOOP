import React, { useState } from 'react';
import { Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import type {
  InfrastructureConfig,
  OptimizationWeights,
  UnitSettings,
} from '../../types/heatloop';
import { exportConfigTemplateCSV, parseConfigCSV } from '../../utils/exporters';
import { NumberField, PageHeader, Panel, SliderField } from '../ui/Primitives';

export function SettingsView({
  theme,
  onToggleTheme,
  units,
  onChangeUnits,
  config,
  onChangeConfig,
  weights,
  onChangeWeights,
  onResetDemo,
}: {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  units: UnitSettings;
  onChangeUnits: (u: UnitSettings) => void;
  config: InfrastructureConfig;
  onChangeConfig: (patch: Partial<InfrastructureConfig>) => void;
  weights: OptimizationWeights;
  onChangeWeights: (w: OptimizationWeights) => void;
  onResetDemo: () => void;
}) {
  const [importMessage, setImportMessage] = useState<string>('');
  const [importError, setImportError] = useState<string>('');

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = parseConfigCSV(content, config);
      if (result.error) {
        setImportError(result.error);
        setImportMessage('');
      } else {
        onChangeConfig(result.config);
        setImportError('');
        setImportMessage(`Imported ${result.appliedKeys.length} parameter(s) from ${file.name}. Data mode switched to User-Entered.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 17 · Platform Configuration"
        title="Settings & Data Import"
        description="Configure visual theme, measurement units, tariffs, carbon emission factor, temperature bounds, optimization priorities, and external CSV imports."
        actions={
          <button
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-xs font-medium hover:bg-[#ECF2F0] dark:hover:bg-[#162621] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Defaults
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="space-y-4">
          <h2 className="text-sm font-semibold">Appearance &amp; Facility Identity</h2>
          <div className="space-y-1">
            <label className="text-xs font-medium block">Facility Name</label>
            <input
              type="text"
              value={config.facilityName}
              onChange={(e) => onChangeConfig({ facilityName: e.target.value, dataSource: 'user' })}
              className="w-full px-3 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-[#F7FAF9] dark:bg-[#0B1412] text-xs"
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <div>
              <p className="text-xs font-medium">Interface Theme</p>
              <p className="text-[11px] text-[#5C756E] dark:text-[#86A097]">Switch between Dark Charcoal Emerald and Clean Light.</p>
            </div>
            <button
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-xs font-semibold cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? 'Use Light Mode' : 'Use Dark Mode'}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div>
              <label className="text-xs font-medium block mb-1">Power Unit</label>
              <select
                value={units.power}
                onChange={(e) => onChangeUnits({ ...units, power: e.target.value as UnitSettings['power'] })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-[#F7FAF9] dark:bg-[#0B1412] text-xs"
              >
                <option value="kW">kW / kWh</option>
                <option value="MW">MW</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Temp Unit</label>
              <select
                value={units.temp}
                onChange={(e) => onChangeUnits({ ...units, temp: e.target.value as UnitSettings['temp'] })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-[#F7FAF9] dark:bg-[#0B1412] text-xs"
              >
                <option value="C">°C (Celsius)</option>
                <option value="F">°F (Fahrenheit)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Volume Unit</label>
              <select
                value={units.volume}
                onChange={(e) => onChangeUnits({ ...units, volume: e.target.value as UnitSettings['volume'] })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-[#F7FAF9] dark:bg-[#0B1412] text-xs"
              >
                <option value="L">Litres (L)</option>
                <option value="m3">Cubic meters (m³)</option>
              </select>
            </div>
          </div>
        </Panel>

        <Panel className="space-y-4">
          <h2 className="text-sm font-semibold">Tariffs, Carbon &amp; Limits</h2>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Electricity Tariff" value={config.electricityTariffPerKWh} min={0.01} max={1.0} step={0.005} unit="$/kWh" onChange={(v) => onChangeConfig({ electricityTariffPerKWh: v, dataSource: 'user' })} />
            <NumberField label="Water Tariff" value={config.waterTariffPerCubicMeter} min={0.1} max={25} step={0.1} unit="$/m³" onChange={(v) => onChangeConfig({ waterTariffPerCubicMeter: v, dataSource: 'user' })} />
            <NumberField label="Grid Emission Factor" value={config.gridCarbonIntensityKgPerKWh} min={0.01} max={1.2} step={0.01} unit="kg/kWh" onChange={(v) => onChangeConfig({ gridCarbonIntensityKgPerKWh: v, dataSource: 'user' })} />
            <NumberField label="Max Operating Temp" value={config.maxOperatingTempC} min={26} max={48} step={0.5} unit="°C" onChange={(v) => onChangeConfig({ maxOperatingTempC: v, dataSource: 'user' })} />
          </div>
        </Panel>

        <Panel className="space-y-3">
          <h2 className="text-sm font-semibold">Default Optimization Priorities</h2>
          <SliderField label="Electricity Weight" value={weights.electricity} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, electricity: v })} />
          <SliderField label="Water Weight" value={weights.water} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, water: v })} />
          <SliderField label="Carbon Weight" value={weights.carbon} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, carbon: v })} />
          <SliderField label="OpEx Cost Weight" value={weights.cost} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, cost: v })} />
          <SliderField label="Heat Recovery Weight" value={weights.unrecoveredHeat} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, unrecoveredHeat: v })} />
        </Panel>

        <Panel className="space-y-4">
          <h2 className="text-sm font-semibold">External CSV Data Import</h2>
          <p className="text-xs text-[#5C756E] dark:text-[#86A097] leading-relaxed">
            Upload a two-column CSV (<code className="font-mono">parameter,value</code>) to load custom facility measurements. Download the active configuration template below to inspect supported parameter names.
          </p>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Upload CSV Dataset
              <input type="file" accept=".csv,text/csv" onChange={handleCSVUpload} className="hidden" />
            </label>
            <button
              onClick={() => exportConfigTemplateCSV(config)}
              className="px-3.5 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-xs font-medium hover:bg-[#ECF2F0] dark:hover:bg-[#162621] cursor-pointer"
            >
              Download Template CSV
            </button>
          </div>
          {importMessage && <p className="text-xs text-emerald-700 dark:text-lime-400">{importMessage}</p>}
          {importError && <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>}
          <p className="text-[11px] text-[#647D75] dark:text-[#789189] pt-2 border-t border-[#E3ECE8] dark:border-[#1B2D28]">
            Implementation Note: All calculations and persistence run locally inside your browser using TypeScript engineering models and localStorage (equivalent to a standalone Python/Streamlit/SQLite stack).
          </p>
        </Panel>
      </div>
    </div>
  );
}
