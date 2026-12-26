import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { InfrastructureConfig, SystemSnapshot, UnitSettings } from '../../types/heatloop';
import { formatVolume } from '../../engine/systemModel';
import {
  ChartTooltipBox,
  FlowDiagram,
  MetricCard,
  NumberField,
  PageHeader,
  Panel,
  SliderField,
  StatusText,
} from '../ui/Primitives';

export function WaterView({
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
  const { water } = snapshot;
  const f = (l: number) => formatVolume(l, units);

  const flowSteps = [
    { stage: '1. Freshwater Supply Intake (Top-Up)', value: `${f(water.freshwaterTopUpLPerDay).value} ${f(water.freshwaterTopUpLPerDay).unit}`, note: water.waterShortageActive ? `Shortage: ${Math.round(water.freshwaterShortageLPerDay)} L/d` : 'Within municipal supply limit' },
    { stage: '2. Total Cooling System Demand', value: `${f(water.totalCoolingDemandLPerDay).value} ${f(water.totalCoolingDemandLPerDay).unit}`, note: 'Freshwater top-up + reused water' },
    { stage: '3. Water Collection Return', value: `${f(water.collectedReturnLPerDay).value} ${f(water.collectedReturnLPerDay).unit}`, note: `After ${Math.round(water.evaporationLossLPerDay)} L evap & ${Math.round(water.leakageLossLPerDay)} L leak` },
    { stage: '4. Treatment Loop Input', value: `${f(water.treatedInputLPerDay).value} ${f(water.treatedInputLPerDay).unit}`, note: `Treatment loss ${Math.round(water.treatmentLossLPerDay)} L/d` },
    { stage: '5. Recycled Water Available', value: `${f(water.recycledAvailableLPerDay).value} ${f(water.recycledAvailableLPerDay).unit}`, note: `Recycling eff. ${config.recyclingEfficiencyPct}%` },
    { stage: '6. Reused in Cooling Loop', value: `${f(water.reusedWaterLPerDay).value} ${f(water.reusedWaterLPerDay).unit}`, note: `${water.waterReusePct.toFixed(1)}% of total demand` },
  ];

  const lossData = [
    { name: 'Evaporation', value: Number(water.evaporationLossLPerDay.toFixed(0)), color: '#0284C7' },
    { name: 'Leakage / Blowdown', value: Number(water.leakageLossLPerDay.toFixed(0)), color: '#F59E0B' },
    { name: 'Treatment Loss', value: Number(water.treatmentLossLPerDay.toFixed(0)), color: '#E11D48' },
  ];

  const balanceData = [
    { name: 'Total Demand', value: Number(water.totalCoolingDemandLPerDay.toFixed(0)), color: '#0F766E' },
    { name: 'Reused Water', value: Number(water.reusedWaterLPerDay.toFixed(0)), color: '#10B981' },
    { name: 'Fresh Top-Up', value: Number(water.freshwaterTopUpLPerDay.toFixed(0)), color: '#0284C7' },
    { name: 'Supply Limit', value: config.initialFreshwaterSupplyLPerDay, color: '#84CC16' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 5 · Closed-Loop Hydrology"
        title="Circular Water Management"
        description="Simulate cooling water collection, treatment, evaporation, leakage, and reuse with strict mass-balance enforcement so recycled water is never double-counted as new freshwater savings."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard label="Cooling Water Demand" value={f(water.totalCoolingDemandLPerDay).value} unit={`${f(water.totalCoolingDemandLPerDay).unit}/d`} />
        <MetricCard label="Net Freshwater Top-Up" value={f(water.netFreshwaterConsumptionLPerDay).value} unit={`${f(water.netFreshwaterConsumptionLPerDay).unit}/d`} tone={water.waterShortageActive ? 'rose' : 'default'} detail={water.waterShortageActive ? `Shortage ${Math.round(water.freshwaterShortageLPerDay)} L` : `Supply ${config.initialFreshwaterSupplyLPerDay} L`} />
        <MetricCard label="Reused Water" value={f(water.reusedWaterLPerDay).value} unit={`${f(water.reusedWaterLPerDay).unit}/d`} detail={`${water.waterReusePct.toFixed(1)}% reuse ratio`} tone="teal" />
        <MetricCard label="Water Efficiency Score" value={water.waterEfficiencyScore.toFixed(0)} unit="/ 100" detail={`WUE ${water.annualWUE.toFixed(2)} L/kWh`} tone="lime" />
      </div>

      {/* Mass Balance Verification Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#101B18] border border-[#D6E2DD] dark:border-[#1F332D] text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <StatusText
            status={water.massBalanceResidualL < 0.5 ? 'nominal' : 'critical'}
            label={`Mass Balance Residual: ${water.massBalanceResidualL.toFixed(4)} L/d`}
          />
          <span className="text-[#9AB0A8] dark:text-[#354E46]">·</span>
          <span className="font-mono tabular-nums text-[#4A615B] dark:text-[#96AEA6]">
            Top-Up ({Math.round(water.freshwaterTopUpLPerDay)}) + Reused ({Math.round(water.reusedWaterLPerDay)}) = Demand ({Math.round(water.totalCoolingDemandLPerDay)}) L
          </span>
        </div>
        <span className="font-mono tabular-nums text-emerald-700 dark:text-lime-400">
          Cost: ${water.freshwaterCostPerDayUSD.toFixed(2)}/day
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Water Loop Controls
          </h2>
          <NumberField label="Initial Freshwater Supply" value={config.initialFreshwaterSupplyLPerDay} min={0} max={50000} step={100} unit="L/d" onChange={(v) => onChange({ initialFreshwaterSupplyLPerDay: v })} />
          <SliderField label="Water Circulation Rate" value={config.waterCirculationRatePct} min={0} max={100} unit="%" onChange={(v) => onChange({ waterCirculationRatePct: v })} />
          <SliderField label="Treatment Efficiency" value={config.treatmentEfficiencyPct} min={40} max={99} unit="%" onChange={(v) => onChange({ treatmentEfficiencyPct: v })} />
          <SliderField label="Recycling Efficiency" value={config.recyclingEfficiencyPct} min={10} max={98} unit="%" onChange={(v) => onChange({ recyclingEfficiencyPct: v })} />
          <SliderField label="Evaporation Loss" value={config.evaporationLossPct} min={1} max={45} step={0.5} unit="%" onChange={(v) => onChange({ evaporationLossPct: v })} />
          <SliderField label="Leakage / Blowdown Loss" value={config.leakageLossPct} min={0.5} max={25} step={0.5} unit="%" onChange={(v) => onChange({ leakageLossPct: v })} />
          <NumberField label="Treatment Capacity" value={config.waterTreatmentCapacityLPerDay} min={100} max={50000} step={100} unit="L/d" onChange={(v) => onChange({ waterTreatmentCapacityLPerDay: v })} />
          <NumberField label="Reuse Capacity" value={config.reuseCapacityLPerDay} min={0} max={50000} step={100} unit="L/d" onChange={(v) => onChange({ reuseCapacityLPerDay: v })} />
          <button
            onClick={() => onChange({ initialFreshwaterSupplyLPerDay: Math.max(300, Math.round(water.netFreshwaterConsumptionLPerDay * 0.6)) })}
            className="w-full py-2 rounded-lg border border-amber-500/50 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            Simulate 40% Water Shortage
          </button>
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel>
            <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-4">
              Circular Water Flow &amp; Top-Up Diagram
            </h2>
            <FlowDiagram steps={flowSteps} accent="sky" />
          </Panel>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Panel>
              <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
                Demand vs. Reused vs. Supply Limit (L/d)
              </h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={balanceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#7B948C' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                    <Tooltip content={<ChartTooltipBox unit="L/d" />} />
                    <Bar dataKey="value" name="Litres / day" radius={[5, 5, 0, 0]}>
                      {balanceData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel>
              <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
                Water Loss Analysis (L/d)
              </h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={lossData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                      {lossData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltipBox unit="L/d" />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
