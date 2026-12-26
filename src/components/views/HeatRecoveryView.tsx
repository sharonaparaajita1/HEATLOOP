import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { InfrastructureConfig, SystemSnapshot } from '../../types/heatloop';
import {
  ChartTooltipBox,
  FlowDiagram,
  MetricCard,
  NumberField,
  PageHeader,
  Panel,
  SliderField,
} from '../ui/Primitives';

export function HeatRecoveryView({
  config,
  snapshot,
  onChange,
}: {
  config: InfrastructureConfig;
  snapshot: SystemSnapshot;
  onChange: (patch: Partial<InfrastructureConfig>) => void;
}) {
  const { heatRecovery } = snapshot;

  const flowSteps = [
    { stage: '1. Server Heat Generation', value: `${heatRecovery.totalWasteHeatKW.toFixed(1)} kW_th`, note: 'Sensible IT heat load exiting racks' },
    { stage: '2. Grade-Adjusted Recoverable Heat', value: `${heatRecovery.recoverableHeatKW.toFixed(1)} kW_th`, note: `Temperature grade factor ${(heatRecovery.temperatureGradeFactor * 100).toFixed(0)}%` },
    { stage: '3. Capture & Heat Exchanger Output', value: `${heatRecovery.recoveredThermalPowerKW.toFixed(1)} kW_th`, note: `Capture ${config.heatRecoveryEfficiencyPct}% · HEX ${config.heatExchangerEffectivenessPct}% · Cap ${config.recoveryCapacityKW} kW` },
    { stage: '4. Storage & External Demand Gate', value: `${heatRecovery.reusableThermalPowerKW.toFixed(1)} kW_th`, note: `Capped by ${config.heatReuseDemandKW} kW demand + storage buffer` },
    { stage: '5. Useful Thermal Energy Output', value: `${Math.round(heatRecovery.reusedKWhDay).toLocaleString()} kWh_th/d`, note: `${heatRecovery.usefulReusePct.toFixed(1)}% of total waste heat utilized` },
  ];

  const balanceBars = [
    { name: 'Total Waste Heat', value: Number(heatRecovery.totalWasteHeatKW.toFixed(1)), color: '#0F766E' },
    { name: 'Recoverable', value: Number(heatRecovery.recoverableHeatKW.toFixed(1)), color: '#059669' },
    { name: 'Recovered (HEX)', value: Number(heatRecovery.recoveredThermalPowerKW.toFixed(1)), color: '#10B981' },
    { name: 'Reused (Useful)', value: Number(heatRecovery.reusableThermalPowerKW.toFixed(1)), color: '#84CC16' },
    { name: 'Capture + HEX Loss', value: Number((heatRecovery.captureLossKW + heatRecovery.hexLossKW).toFixed(1)), color: '#F59E0B' },
    { name: 'Unrecovered', value: Number(heatRecovery.unrecoveredHeatKW.toFixed(1)), color: '#E11D48' },
  ];

  const updateAlloc = (key: keyof InfrastructureConfig['heatReuseAllocations'], val: number) => {
    onChange({
      heatReuseAllocations: {
        ...config.heatReuseAllocations,
        [key]: val,
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 3 · Thermal Circularity"
        title="Waste Heat Recovery Engine"
        description="Quantify realistic recoverable and reusable waste heat accounting for fluid temperature grade, heat exchanger effectiveness, equipment capacity, and actual external demand."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard label="Total Waste Heat" value={heatRecovery.totalWasteHeatKW.toFixed(1)} unit="kW_th" />
        <MetricCard label="Recovered Heat" value={heatRecovery.recoveredThermalPowerKW.toFixed(1)} unit="kW_th" detail={`${heatRecovery.heatRecoveryPct.toFixed(1)}% of total`} tone="teal" />
        <MetricCard label="Reused Useful Heat" value={heatRecovery.reusableThermalPowerKW.toFixed(1)} unit="kW_th" detail={`${heatRecovery.usefulReusePct.toFixed(1)}% useful share`} tone="lime" />
        <MetricCard label="Unrecovered / Losses" value={heatRecovery.unrecoveredHeatKW.toFixed(1)} unit="kW_th" detail={`Loss ${heatRecovery.totalLossesKW.toFixed(1)} kW_th`} tone="amber" />
        <MetricCard label="Daily Reused Energy" value={Math.round(heatRecovery.reusedKWhDay).toLocaleString()} unit="kWh_th" />
        <MetricCard label="Storage Buffered" value={Math.round(heatRecovery.storageBufferedKWhDay).toLocaleString()} unit="kWh_th/d" detail={`Cap ${config.thermalStorageCapacityKWh} kWh`} />
        <MetricCard label="Annual Heat Value" value={`$${Math.round(heatRecovery.annualFinancialBenefitUSD).toLocaleString()}`} unit="/yr" detail={`At $${config.displacedHeatingCostPerKWh}/kWh_th`} tone="emerald" />
        <MetricCard label="Displaced Boiler CO2e" value={heatRecovery.avoidedThermalCarbonKgDay.toFixed(1)} unit="kg/day" detail="External heating credit" tone="teal" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Recovery System Parameters
          </h2>
          <SliderField label="Capture Efficiency" value={config.heatRecoveryEfficiencyPct} min={10} max={95} unit="%" onChange={(v) => onChange({ heatRecoveryEfficiencyPct: v })} />
          <SliderField label="Heat Exchanger Effectiveness" value={config.heatExchangerEffectivenessPct} min={30} max={95} unit="%" onChange={(v) => onChange({ heatExchangerEffectivenessPct: v })} />
          <NumberField label="Recovery Capacity" value={config.recoveryCapacityKW} min={10} max={2000} step={10} unit="kW_th" onChange={(v) => onChange({ recoveryCapacityKW: v })} />
          <NumberField label="Thermal Storage Capacity" value={config.thermalStorageCapacityKWh} min={0} max={5000} step={25} unit="kWh_th" onChange={(v) => onChange({ thermalStorageCapacityKWh: v })} />
          <NumberField label="External Heat Reuse Demand" value={config.heatReuseDemandKW} min={0} max={2000} step={5} unit="kW_th" onChange={(v) => onChange({ heatReuseDemandKW: v })} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Avoided Cost" value={config.displacedHeatingCostPerKWh} min={0.01} max={0.5} step={0.005} unit="$/kWh" onChange={(v) => onChange({ displacedHeatingCostPerKWh: v })} />
            <NumberField label="Operating Hrs" value={config.operatingHoursPerDay} min={1} max={24} step={1} unit="h/d" onChange={(v) => onChange({ operatingHoursPerDay: v })} />
          </div>

          <div className="pt-3 border-t border-[#E3ECE8] dark:border-[#1B2D28] space-y-2.5">
            <p className="text-xs font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              Heat Reuse Allocation Weights (Normalized)
            </p>
            <SliderField label="Building Heating" value={config.heatReuseAllocations.buildingHeating} min={0} max={100} onChange={(v) => updateAlloc('buildingHeating', v)} />
            <SliderField label="Water Preheating" value={config.heatReuseAllocations.waterPreheating} min={0} max={100} onChange={(v) => updateAlloc('waterPreheating', v)} />
            <SliderField label="Industrial Heating" value={config.heatReuseAllocations.industrialHeating} min={0} max={100} onChange={(v) => updateAlloc('industrialHeating', v)} />
            <SliderField label="Domestic Hot Water" value={config.heatReuseAllocations.domesticHotWater} min={0} max={100} onChange={(v) => updateAlloc('domesticHotWater', v)} />
            <SliderField label="Nearby Facility Heating" value={config.heatReuseAllocations.nearbyFacility} min={0} max={100} onChange={(v) => updateAlloc('nearbyFacility', v)} />
            <SliderField label="Thermal Energy Storage" value={config.heatReuseAllocations.thermalStorage} min={0} max={100} onChange={(v) => updateAlloc('thermalStorage', v)} />
          </div>
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel>
            <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-4">
              Thermal Recovery Cascade Diagram
            </h2>
            <FlowDiagram steps={flowSteps} accent="emerald" />
          </Panel>

          <Panel>
            <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              Heat Recovery &amp; Loss Breakdown (kW_th)
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={balanceBars}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#7B948C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                  <Tooltip content={<ChartTooltipBox unit="kW_th" />} />
                  <Bar dataKey="value" name="Thermal Power" radius={[6, 6, 0, 0]}>
                    {balanceBars.map((b) => (
                      <Cell key={b.name} fill={b.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel>
            <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              End-Use Heat Applications
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D6E2DD] dark:border-[#1F332D] text-[#5C756E] dark:text-[#86A097]">
                    <th className="py-2 text-left font-medium">Application</th>
                    <th className="py-2 text-right font-medium">Share</th>
                    <th className="py-2 text-right font-medium">Allocated kW_th</th>
                    <th className="py-2 text-right font-medium">Annual kWh_th</th>
                    <th className="py-2 text-right font-medium">Est. Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28] font-mono tabular-nums">
                  {heatRecovery.applications.map((app) => (
                    <tr key={app.name} className="hover:bg-[#F4F8F6] dark:hover:bg-[#13221D]">
                      <td className="py-2.5 font-sans font-medium text-[#0F1F1B] dark:text-[#E7EFEA]">{app.name}</td>
                      <td className="py-2.5 text-right">{app.sharePct.toFixed(1)}%</td>
                      <td className="py-2.5 text-right">{app.allocatedKW.toFixed(2)}</td>
                      <td className="py-2.5 text-right">{app.annualKWh.toLocaleString()}</td>
                      <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">${app.valueUSD.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
