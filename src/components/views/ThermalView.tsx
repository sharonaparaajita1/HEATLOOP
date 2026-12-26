import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { InfrastructureConfig, SystemSnapshot, UnitSettings } from '../../types/heatloop';
import { formatTemp } from '../../engine/systemModel';
import {
  ChartTooltipBox,
  EquationBlock,
  MetricCard,
  NumberField,
  PageHeader,
  Panel,
  SliderField,
  StatusText,
} from '../ui/Primitives';

export function ThermalView({
  config,
  snapshot,
  units,
  onChange,
}: {
  config: InfrastructureConfig;
  snapshot: SystemSnapshot;
  units: UnitSettings;
  onChange: (patch: Partial<InfrastructureConfig>) => void;
}) {
  const { thermal } = snapshot;
  const peakT = formatTemp(thermal.estimatedPeakJunctionTempC, units);
  const deltaT = formatTemp(thermal.tempDeltaC, units);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 2 · Thermal Physics"
        title="Thermal Intelligence Engine"
        description="Model server and GPU electrical-to-thermal conversion, air/coolant mass flow rates via Q = m·Cp·ΔT, and rack-wise hotspot distribution without double-counting compute power."
      />

      {/* Top KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard label="Total Server Power" value={thermal.serverPowerKW.toFixed(1)} unit="kW" detail={`${config.serverCount} servers`} />
        <MetricCard
          label="Total GPU Power"
          value={thermal.gpuPowerKW.toFixed(1)}
          unit="kW"
          detail={config.separateGpuModel ? `${config.gpuCount} modeled separately` : 'Included in server power'}
        />
        <MetricCard label="Heat Generation Rate" value={thermal.heatGeneratedKW.toFixed(1)} unit="kW_th" detail={`${Math.round(thermal.heatGeneratedKWhDay).toLocaleString()} kWh_th/d`} tone="amber" />
        <MetricCard label="Required Cooling Cap." value={thermal.requiredCoolingCapacityKW.toFixed(1)} unit="kW" detail={`Margin ${thermal.coolingMarginKW >= 0 ? '+' : ''}${thermal.coolingMarginKW.toFixed(1)} kW`} tone={thermal.coolingMarginKW < 0 ? 'rose' : 'emerald'} />
        <MetricCard label="Temperature ΔT" value={deltaT.value} unit={deltaT.unit} detail={`Water ${thermal.massFlowWaterKgPerSec.toFixed(2)} kg/s`} />
        <MetricCard label="Air Mass Flow" value={thermal.massFlowAirKgPerSec.toFixed(2)} unit="kg/s" detail="Cp = 1.005 kJ/kg·K" />
        <MetricCard
          label="Peak Rack Hotspot"
          value={peakT.value}
          unit={peakT.unit}
          detail={`Limit ${config.maxOperatingTempC} °C`}
          tone={thermal.estimatedPeakJunctionTempC >= config.maxOperatingTempC ? 'rose' : thermal.hotspotCount > 0 ? 'amber' : 'emerald'}
        />
        <MetricCard label="Thermal Efficiency" value={thermal.thermalEfficiencyPct.toFixed(1)} unit="%" detail={`${thermal.hotspotCount} flagged rack(s)`} tone="teal" />
      </div>

      {thermal.warnings.length > 0 && (
        <Panel className="bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/60">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-400 mb-1">Active Thermal Warnings</p>
          <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200 list-disc pl-4">
            {thermal.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Panel>
      )}

      {/* Inputs + Rack Heatmap */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Hardware &amp; Thermal Inputs
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Servers" value={config.serverCount} min={10} max={2000} onChange={(v) => onChange({ serverCount: v })} />
            <NumberField label="Racks" value={config.rackCount} min={2} max={64} onChange={(v) => onChange({ rackCount: v })} />
            <NumberField label="Server Power" value={config.avgServerPowerW} min={100} max={3000} step={10} unit="W" onChange={(v) => onChange({ avgServerPowerW: v })} />
            <NumberField label="Cooling Cap." value={config.coolingSystemCapacityKW} min={20} max={5000} step={10} unit="kW" onChange={(v) => onChange({ coolingSystemCapacityKW: v })} />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#2A403A] dark:text-[#C8DBD4] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={config.separateGpuModel}
              onChange={(e) => onChange({ separateGpuModel: e.target.checked })}
              className="accent-emerald-600 rounded"
            />
            Model GPU power separately (prevents double counting)
          </label>

          {config.separateGpuModel && (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="GPU Count" value={config.gpuCount} min={0} max={4000} onChange={(v) => onChange({ gpuCount: v })} />
              <NumberField label="Avg GPU Power" value={config.avgGpuPowerW} min={50} max={1500} step={10} unit="W" onChange={(v) => onChange({ avgGpuPowerW: v })} />
            </div>
          )}

          <SliderField label="CPU Utilization" value={config.cpuUtilizationPct} min={5} max={100} unit="%" onChange={(v) => onChange({ cpuUtilizationPct: v })} />
          {config.separateGpuModel && (
            <SliderField label="GPU Utilization" value={config.gpuUtilizationPct} min={0} max={100} unit="%" onChange={(v) => onChange({ gpuUtilizationPct: v })} />
          )}
          <SliderField label="Ambient Temperature" value={config.ambientTempC} min={5} max={48} step={0.5} unit="°C" onChange={(v) => onChange({ ambientTempC: v })} />
          <SliderField label="Server Inlet Temp" value={config.inletTempC} min={15} max={32} step={0.5} unit="°C" onChange={(v) => onChange({ inletTempC: v })} />
          <SliderField label="Server Outlet Temp" value={config.outletTempC} min={25} max={60} step={0.5} unit="°C" onChange={(v) => onChange({ outletTempC: v })} />
          <SliderField label="Max Allowable Temp" value={config.maxOperatingTempC} min={28} max={45} step={0.5} unit="°C" onChange={(v) => onChange({ maxOperatingTempC: v })} />
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          {/* Rack Heatmap */}
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
                  Rack-Level Thermal Heatmap
                </h2>
                <p className="text-xs text-[#5C756E] dark:text-[#7F9890]">
                  Deterministic spatial load distribution reflecting center-aisle heat recirculation.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <StatusText status="nominal" label="Normal" />
                <StatusText status="warning" label="Warning" />
                <StatusText status="critical" label="Hotspot" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
              {thermal.racks.map((r) => {
                const bg =
                  r.status === 'critical'
                    ? 'bg-rose-500/15 border-rose-500/60 dark:bg-rose-500/20'
                    : r.status === 'warning'
                      ? 'bg-amber-500/15 border-amber-500/50 dark:bg-amber-500/20'
                      : 'bg-emerald-500/10 border-emerald-500/35 dark:bg-emerald-500/15';
                return (
                  <div
                    key={r.rackId}
                    className={`rounded-lg border p-2.5 text-center transition-colors ${bg}`}
                    title={`${r.rackId}: ${r.heatLoadKW} kW_th | Inlet ${r.inletTempC}°C | Hotspot ${r.hotspotTempC}°C`}
                  >
                    <p className="font-mono text-[11px] font-bold text-[#0F1F1B] dark:text-[#E7EFEA]">
                      {r.rackId}
                    </p>
                    <p className="font-mono tabular-nums text-xs font-semibold text-emerald-800 dark:text-lime-300 mt-0.5">
                      {r.hotspotTempC}°C
                    </p>
                    <p className="font-mono tabular-nums text-[10px] text-[#526B64] dark:text-[#8BA39B]">
                      {r.heatLoadKW} kW
                    </p>
                  </div>
                );
              })}
            </div>
          </Panel>

          {/* Rack Thermal Load Chart */}
          <Panel>
            <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              Rack-Wise Hotspot Temperature vs. Safe Limit
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={thermal.racks}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                  <XAxis dataKey="rackId" tick={{ fontSize: 10, fill: '#7B948C' }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#7B948C' }} />
                  <Tooltip content={<ChartTooltipBox unit="°C" />} />
                  <ReferenceLine
                    y={config.maxOperatingTempC}
                    stroke="#E11D48"
                    strokeDasharray="4 4"
                    label={{ value: `Max ${config.maxOperatingTempC}°C`, fill: '#E11D48', fontSize: 10, position: 'insideTopRight' }}
                  />
                  <Bar dataKey="hotspotTempC" name="Hotspot Temp" radius={[4, 4, 0, 0]}>
                    {thermal.racks.map((r) => (
                      <Cell
                        key={r.rackId}
                        fill={r.status === 'critical' ? '#E11D48' : r.status === 'warning' ? '#F59E0B' : '#10B981'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          {/* Engineering Equations */}
          <Panel>
            <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-2">
              Governing Thermal Equations &amp; Assumptions
            </h2>
            <EquationBlock
              title="IT Electrical Power (No Double Counting)"
              formula="P_IT = P_servers(util_CPU) + [if separate: P_GPUs(util_GPU)]"
              note="Linear idle + dynamic scaling: f_idle + (1 - f_idle)·util."
            />
            <EquationBlock
              title="Sensible Heat Load"
              formula="Q_th = 0.985 × P_IT"
              note="Remaining ~1.5% leaves via optical interconnects and low-loss conversion."
            />
            <EquationBlock
              title="Fluid Mass Flow Rate"
              formula="ṁ = Q_th / (C_p × ΔT)"
              note="Uses Cp_air = 1.005 kJ/(kg·K) and Cp_water = 4.186 kJ/(kg·K)."
            />
            <EquationBlock
              title="Required Cooling Plant Capacity"
              formula="C_req = 1.15 × Q_th"
              note="Includes a 15% engineering safety margin for transient peaks and fouling."
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
