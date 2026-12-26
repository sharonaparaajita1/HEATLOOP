import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookmarkPlus, CopyCheck } from 'lucide-react';
import { COOLING_TECH_SPECS, SCENARIO_PRESETS } from '../../data/demoData';
import { evaluateSystem } from '../../engine/systemModel';
import type {
  AlertThresholds,
  CoolingTechnology,
  InfrastructureConfig,
  OptimizationWeights,
  SystemSnapshot,
} from '../../types/heatloop';
import {
  ChartTooltipBox,
  PageHeader,
  Panel,
  SliderField,
  StatusText,
} from '../ui/Primitives';

export function ScenariosView({
  baselineConfig,
  baselineSnapshot,
  weights,
  thresholds,
  onPromoteToBaseline,
  onSaveScenarioToHistory,
}: {
  baselineConfig: InfrastructureConfig;
  baselineSnapshot: SystemSnapshot;
  weights: OptimizationWeights;
  thresholds: AlertThresholds;
  onPromoteToBaseline: (cfg: InfrastructureConfig) => void;
  onSaveScenarioToHistory: (name: string, cfg: InfrastructureConfig) => void;
}) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('high_compute');
  const [sandbox, setSandbox] = useState<InfrastructureConfig>(() => ({
    ...baselineConfig,
    ...(SCENARIO_PRESETS.find((p) => p.id === 'high_compute')?.overrides ?? {}),
  }));

  const sandboxSnap = useMemo(
    () => evaluateSystem(sandbox, weights, thresholds),
    [sandbox, weights, thresholds]
  );

  const selectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
    setSandbox({
      ...baselineConfig,
      ...(preset?.overrides ?? {}),
    });
  };

  const multiCompare = useMemo(
    () =>
      SCENARIO_PRESETS.slice(0, 6).map((preset) => {
        const s = evaluateSystem({ ...baselineConfig, ...preset.overrides }, weights, thresholds);
        return {
          name: preset.name.split(' ').slice(0, 2).join(' '),
          kWh: Number((s.energy.totalKWhDay / 100).toFixed(1)),
          waterM3: Number((s.water.netFreshwaterConsumptionLPerDay / 100).toFixed(1)),
          carbonKg: Number((s.carbon.netOperationalEmissionsKgDay / 100).toFixed(1)),
        };
      }),
    [baselineConfig, weights, thresholds]
  );

  const deltaPct = (cur: number, base: number) => {
    if (base === 0) return '0.0%';
    const d = ((cur - base) / base) * 100;
    return `${d >= 0 ? '+' : ''}${d.toFixed(1)}%`;
  };

  const activePreset = SCENARIO_PRESETS.find((p) => p.id === selectedPresetId);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 9 · Interactive Laboratory"
        title="What-If Scenario Simulator"
        description="Stress-test compute surges, heatwaves, water shortages, and retrofits inside an isolated sandbox without altering your saved baseline configuration."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onSaveScenarioToHistory(activePreset?.name ?? 'Custom Scenario', sandbox)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-xs font-medium text-[#2A403A] dark:text-[#C8DBD4] hover:bg-[#ECF2F0] dark:hover:bg-[#162621] cursor-pointer whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save to History
            </button>
            <button
              onClick={() => onPromoteToBaseline(sandbox)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-lime-500 dark:hover:bg-lime-400 text-white dark:text-[#09110F] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <CopyCheck className="w-3.5 h-3.5" />
              Apply as Baseline
            </button>
          </div>
        }
      />

      {/* 8 Ready-Made Presets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SCENARIO_PRESETS.map((p) => {
          const active = selectedPresetId === p.id;
          return (
            <button
              key={p.id}
              onClick={() => selectPreset(p.id)}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-600/10 dark:bg-emerald-500/15 border-emerald-600 dark:border-lime-400'
                  : 'bg-white dark:bg-[#101B18] border-[#D6E2DD] dark:border-[#1F332D] hover:border-emerald-500/50'
              }`}
            >
              <p className="text-[11px] font-medium text-teal-700 dark:text-teal-400">{p.category}</p>
              <p className="text-xs font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mt-0.5">{p.name}</p>
              <p className="text-[11px] text-[#5C756E] dark:text-[#86A097] mt-1 line-clamp-2">{p.description}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Sandbox Overrides (Baseline Safe)
          </h2>
          <div>
            <label className="text-xs font-medium text-[#2A403A] dark:text-[#C8DBD4] block mb-1">
              Cooling Technology
            </label>
            <select
              value={sandbox.coolingTech}
              onChange={(e) => setSandbox({ ...sandbox, coolingTech: e.target.value as CoolingTechnology })}
              className="w-full px-3 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-[#F7FAF9] dark:bg-[#0B1412] text-xs font-medium"
            >
              {Object.values(COOLING_TECH_SPECS).map((s) => (
                <option key={s.tech} value={s.tech}>{s.label}</option>
              ))}
            </select>
          </div>
          <SliderField label="Server Count" value={sandbox.serverCount} min={20} max={500} step={10} onChange={(v) => setSandbox({ ...sandbox, serverCount: v })} />
          <SliderField label="GPU Utilization" value={sandbox.gpuUtilizationPct} min={10} max={100} unit="%" onChange={(v) => setSandbox({ ...sandbox, gpuUtilizationPct: v })} />
          <SliderField label="Ambient Temp" value={sandbox.ambientTempC} min={5} max={48} step={0.5} unit="°C" onChange={(v) => setSandbox({ ...sandbox, ambientTempC: v })} />
          <SliderField label="Heat Recovery Eff." value={sandbox.heatRecoveryEfficiencyPct} min={10} max={95} unit="%" onChange={(v) => setSandbox({ ...sandbox, heatRecoveryEfficiencyPct: v })} />
          <SliderField label="Water Recycling Eff." value={sandbox.recyclingEfficiencyPct} min={10} max={98} unit="%" onChange={(v) => setSandbox({ ...sandbox, recyclingEfficiencyPct: v })} />
          <SliderField label="Freshwater Supply" value={sandbox.initialFreshwaterSupplyLPerDay} min={200} max={8000} step={100} unit="L/d" onChange={(v) => setSandbox({ ...sandbox, initialFreshwaterSupplyLPerDay: v })} />
          <SliderField label="Solar Delivered" value={sandbox.solarContributionKW} min={0} max={300} step={5} unit="kW" onChange={(v) => setSandbox({ ...sandbox, solarContributionKW: v })} />
          <SliderField label="Electricity Tariff" value={sandbox.electricityTariffPerKWh} min={0.04} max={0.5} step={0.005} unit="$/kWh" onChange={(v) => setSandbox({ ...sandbox, electricityTariffPerKWh: v })} />
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          {/* Baseline vs Sandbox Comparison Table */}
          <Panel>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
                Baseline vs. Sandbox Scenario
              </h3>
              <StatusText
                status={sandboxSnap.alerts.some((a) => a.severity === 'critical') ? 'critical' : 'nominal'}
                label={sandboxSnap.alerts.some((a) => a.severity === 'critical') ? 'Constraint violation' : 'Feasible'}
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D6E2DD] dark:border-[#1F332D] text-[#5C756E] dark:text-[#86A097]">
                    <th className="py-2 text-left font-medium">Metric (Daily)</th>
                    <th className="py-2 text-right font-medium">Baseline</th>
                    <th className="py-2 text-right font-medium">Scenario</th>
                    <th className="py-2 text-right font-medium">Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28] font-mono tabular-nums">
                  {[
                    { m: 'Total Electricity (kWh)', b: baselineSnapshot.energy.totalKWhDay, s: sandboxSnap.energy.totalKWhDay, fmt: (v: number) => v.toFixed(1) },
                    { m: 'PUE (ratio)', b: baselineSnapshot.energy.pue, s: sandboxSnap.energy.pue, fmt: (v: number) => v.toFixed(3) },
                    { m: 'Net Freshwater (L)', b: baselineSnapshot.water.netFreshwaterConsumptionLPerDay, s: sandboxSnap.water.netFreshwaterConsumptionLPerDay, fmt: (v: number) => Math.round(v).toLocaleString() },
                    { m: 'Water Reuse (%)', b: baselineSnapshot.water.waterReusePct, s: sandboxSnap.water.waterReusePct, fmt: (v: number) => `${v.toFixed(1)}%` },
                    { m: 'Heat Reused (kWh_th)', b: baselineSnapshot.heatRecovery.reusedKWhDay, s: sandboxSnap.heatRecovery.reusedKWhDay, fmt: (v: number) => Math.round(v).toLocaleString() },
                    { m: 'Net Carbon (kg CO2e)', b: baselineSnapshot.carbon.netOperationalEmissionsKgDay, s: sandboxSnap.carbon.netOperationalEmissionsKgDay, fmt: (v: number) => v.toFixed(1) },
                    { m: 'Operating Cost ($)', b: baselineSnapshot.energy.totalOpExDayUSD, s: sandboxSnap.energy.totalOpExDayUSD, fmt: (v: number) => `$${v.toFixed(2)}` },
                    { m: 'Peak Rack Temp (°C)', b: baselineSnapshot.thermal.estimatedPeakJunctionTempC, s: sandboxSnap.thermal.estimatedPeakJunctionTempC, fmt: (v: number) => `${v.toFixed(1)}°C` },
                  ].map((row) => (
                    <tr key={row.m}>
                      <td className="py-2.5 font-sans font-medium text-[#0F1F1B] dark:text-[#E7EFEA]">{row.m}</td>
                      <td className="py-2.5 text-right">{row.fmt(row.b)}</td>
                      <td className="py-2.5 text-right font-semibold">{row.fmt(row.s)}</td>
                      <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">{deltaPct(row.s, row.b)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Multi-Scenario Overview */}
          <Panel>
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              Multi-Scenario Comparison (Indexed ×100 daily units)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={multiCompare}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#7B948C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                  <Tooltip content={<ChartTooltipBox />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="kWh" name="Electricity (×100 kWh)" fill="#059669" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="waterM3" name="Freshwater (×100 L)" fill="#0284C7" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="carbonKg" name="CO2e (×100 kg)" fill="#F59E0B" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
