import {
  Area,
  AreaChart,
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
import type { InfrastructureConfig, SystemSnapshot } from '../../types/heatloop';
import {
  ChartTooltipBox,
  EquationBlock,
  MetricCard,
  NumberField,
  PageHeader,
  Panel,
  SliderField,
} from '../ui/Primitives';

export function EnergyView({
  config,
  snapshot,
  onChange,
}: {
  config: InfrastructureConfig;
  snapshot: SystemSnapshot;
  onChange: (patch: Partial<InfrastructureConfig>) => void;
}) {
  const { energy } = snapshot;

  const mixData = [
    { name: 'IT Equipment', value: Number(energy.itPowerKW.toFixed(1)), color: '#059669' },
    { name: 'Cooling Plant', value: Number(energy.coolingPowerKW.toFixed(1)), color: '#0D9488' },
    { name: 'Pumps & Fans', value: Number(energy.pumpPowerKW.toFixed(1)), color: '#84CC16' },
    { name: 'Auxiliary (UPS/PDU)', value: Number(energy.auxiliaryPowerKW.toFixed(1)), color: '#F59E0B' },
  ];

  const sourceData = [
    { name: 'On-Site Solar', value: Number(energy.solarDeliveredKW.toFixed(1)), color: '#84CC16' },
    { name: 'Renewable Grid PPA', value: Number(energy.renewableGridKW.toFixed(1)), color: '#10B981' },
    { name: 'Non-Renewable Grid', value: Number(energy.nonRenewableGridKW.toFixed(1)), color: '#475569' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 6 · Power & Renewables"
        title="Energy Intelligence Engine"
        description="Analyze facility-wide electricity distribution, PUE, peak demand, on-site solar contribution, renewable grid PPAs, and electricity expenditure."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard label="Total Facility Power" value={energy.totalFacilityPowerKW.toFixed(1)} unit="kW" detail={`Peak ${energy.peakDemandKW.toFixed(1)} kW`} />
        <MetricCard label="PUE" value={energy.pue.toFixed(3)} unit="ratio" detail="E_total / E_IT" tone={energy.pue <= 1.25 ? 'emerald' : 'default'} />
        <MetricCard label="Renewable Share" value={energy.renewableContributionPct.toFixed(1)} unit="%" detail={`Solar ${energy.solarDeliveredKW.toFixed(1)} kW`} tone="lime" />
        <MetricCard label="Daily Electricity Cost" value={`$${energy.electricityCostDayUSD.toFixed(2)}`} unit="/d" detail={`$${Math.round(energy.electricityCostDayUSD * 365).toLocaleString()}/yr`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Supply &amp; Tariff Inputs
          </h2>
          <SliderField label="On-Site Solar Delivered" value={config.solarContributionKW} min={0} max={400} step={5} unit="kW" onChange={(v) => onChange({ solarContributionKW: v })} />
          <SliderField label="Renewable Grid PPA Share" value={config.renewableFractionPct} min={0} max={100} unit="%" onChange={(v) => onChange({ renewableFractionPct: v })} />
          <SliderField label="Auxiliary Load (% of IT)" value={config.auxiliaryPowerFractionPct} min={2} max={25} step={0.5} unit="%" onChange={(v) => onChange({ auxiliaryPowerFractionPct: v })} />
          <NumberField label="Electricity Tariff" value={config.electricityTariffPerKWh} min={0.01} max={1.0} step={0.005} unit="$/kWh" onChange={(v) => onChange({ electricityTariffPerKWh: v })} />
          <NumberField label="Operating Hours / Day" value={config.operatingHoursPerDay} min={1} max={24} step={1} unit="h" onChange={(v) => onChange({ operatingHoursPerDay: v })} />
          <div className="pt-3 border-t border-[#E3ECE8] dark:border-[#1B2D28]">
            <EquationBlock title="PUE" formula="P_total / P_IT" note="Lower approaches ideal 1.00." />
            <EquationBlock title="Energy per Hour" formula="E = P × 1h" note={`${energy.energyPerOperatingHourKWh.toFixed(1)} kWh per operating hour`} />
          </div>
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel>
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              24-Hour Deterministic Load, Solar &amp; Grid Demand Profile (kW)
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={energy.hourlyProfile}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                  <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#7B948C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                  <Tooltip content={<ChartTooltipBox unit="kW" />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="itKW" name="IT Load" stackId="load" stroke="#059669" fill="#059669" fillOpacity={0.28} />
                  <Area type="monotone" dataKey="coolingKW" name="Cooling" stackId="load" stroke="#0D9488" fill="#0D9488" fillOpacity={0.28} />
                  <Area type="monotone" dataKey="auxKW" name="Auxiliary" stackId="load" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.25} />
                  <Area type="monotone" dataKey="solarKW" name="Solar Offset" stroke="#84CC16" fill="#84CC16" fillOpacity={0.2} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Panel>
              <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
                Load Distribution (kW)
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={mixData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                      {mixData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltipBox unit="kW" />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel>
              <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
                Power Supply Mix (kW)
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={sourceData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                      {sourceData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltipBox unit="kW" />} />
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
