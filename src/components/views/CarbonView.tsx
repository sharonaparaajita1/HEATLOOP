import { useState } from 'react';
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
import type { InfrastructureConfig, ReportingPeriod, SystemSnapshot } from '../../types/heatloop';
import { getPeriodLabel, getPeriodMultiplier } from '../../engine/systemModel';
import {
  ChartTooltipBox,
  MetricCard,
  NumberField,
  PageHeader,
  Panel,
  SliderField,
} from '../ui/Primitives';

export function CarbonView({
  config,
  snapshot,
  onChange,
}: {
  config: InfrastructureConfig;
  snapshot: SystemSnapshot;
  onChange: (patch: Partial<InfrastructureConfig>) => void;
}) {
  const [period, setPeriod] = useState<ReportingPeriod>('yearly');
  const mult = getPeriodMultiplier(period);
  const { carbon, water, heatRecovery, energy } = snapshot;

  const breakdown = [
    { name: 'Grid Electricity', value: Number((carbon.gridEmissionsKgDay * mult).toFixed(1)), color: '#475569' },
    { name: 'Water Treatment', value: Number((carbon.waterTreatmentEmbeddedKgDay * mult).toFixed(1)), color: '#0284C7' },
    {
      name: 'Displaced Heat Credit',
      value: Number(((config.creditAvoidedHeatInNetCarbon ? -carbon.avoidedHeatingCreditKgDay : 0) * mult).toFixed(1)),
      color: '#10B981',
    },
    { name: 'Net Operational CO2e', value: Number((carbon.netOperationalEmissionsKgDay * mult).toFixed(1)), color: '#F59E0B' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 7 · Environmental Boundaries"
        title="Environmental Impact Calculator"
        description="Assess operational carbon footprint, carbon intensity, freshwater savings, and displaced heating emissions with explicit non-double-counting accounting boundaries."
        actions={
          <div className="inline-flex p-1 rounded-lg bg-[#E6EFEA] dark:bg-[#13211D] border border-[#D0DDD8] dark:border-[#1F332D]">
            {(['daily', 'weekly', 'monthly', 'yearly'] as ReportingPeriod[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                  period === p
                    ? 'bg-white dark:bg-[#09110F] text-emerald-800 dark:text-lime-400'
                    : 'text-[#4A615B] dark:text-[#8CA49C]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard
          label={`Gross Emissions (${getPeriodLabel(period)})`}
          value={(carbon.grossOperationalEmissionsKgDay * mult / 1000).toFixed(2)}
          unit="t CO2e"
          detail="Grid + water treatment"
        />
        <MetricCard
          label="Net Operational Emissions"
          value={(carbon.netOperationalEmissionsKgDay * mult / 1000).toFixed(2)}
          unit="t CO2e"
          detail={`${carbon.carbonIntensityKgPerITKWh.toFixed(3)} kg/kWh IT`}
          tone="amber"
        />
        <MetricCard
          label="Avoided Boiler Heat Credit"
          value={(carbon.avoidedHeatingCreditKgDay * mult / 1000).toFixed(2)}
          unit="t CO2e"
          detail={config.creditAvoidedHeatInNetCarbon ? 'Credited in net' : 'Excluded (conservative)'}
          tone="emerald"
        />
        <MetricCard
          label="Water Conserved by Reuse"
          value={((water.reusedWaterLPerDay * mult) / 1000).toFixed(1)}
          unit="m³"
          detail={`${water.waterReusePct.toFixed(1)}% circular reuse`}
          tone="teal"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Emission Factors &amp; Tariffs
          </h2>
          <SliderField label="Grid Carbon Intensity" value={config.gridCarbonIntensityKgPerKWh} min={0.02} max={0.95} step={0.01} unit="kg/kWh" onChange={(v) => onChange({ gridCarbonIntensityKgPerKWh: v })} />
          <SliderField label="Displaced Heat Factor" value={config.displacedHeatingFuelFactorKgPerKWh} min={0} max={0.45} step={0.01} unit="kg/kWh_th" onChange={(v) => onChange({ displacedHeatingFuelFactorKgPerKWh: v })} />
          <NumberField label="Electricity Tariff" value={config.electricityTariffPerKWh} min={0.01} max={1} step={0.005} unit="$/kWh" onChange={(v) => onChange({ electricityTariffPerKWh: v })} />
          <NumberField label="Water Tariff" value={config.waterTariffPerCubicMeter} min={0.1} max={20} step={0.1} unit="$/m³" onChange={(v) => onChange({ waterTariffPerCubicMeter: v })} />

          <label className="flex items-start gap-2.5 pt-2 border-t border-[#E3ECE8] dark:border-[#1B2D28] text-xs text-[#2A403A] dark:text-[#C8DBD4] cursor-pointer">
            <input
              type="checkbox"
              checked={config.creditAvoidedHeatInNetCarbon}
              onChange={(e) => onChange({ creditAvoidedHeatInNetCarbon: e.target.checked })}
              className="accent-emerald-600 mt-0.5"
            />
            <span>
              Credit displaced external heating emissions in net operational CO2e. Uncheck for strict Scope 2-only boundary.
            </span>
          </label>
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel>
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              Emissions Breakdown &amp; Offset Accounting ({getPeriodLabel(period)}, kg CO2e)
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7B948C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                  <Tooltip content={<ChartTooltipBox unit="kg CO2e" />} />
                  <Bar dataKey="value" name="Emissions" radius={[5, 5, 0, 0]}>
                    {breakdown.map((b) => (
                      <Cell key={b.name} fill={b.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel className="space-y-2 text-xs text-[#3B524C] dark:text-[#A9BFB7]">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              Emissions Boundary Integrity Note
            </h3>
            <p>{carbon.doubleCountNote}</p>
            <p className="font-mono tabular-nums text-[#526B64] dark:text-[#86A097]">
              Informational only (already reflected in reduced grid draw, NOT double-subtracted): Renewables avoided {(carbon.avoidedGridSolarKgDay * mult / 1000).toFixed(2)} t CO2e over {getPeriodLabel(period)} · Displaced heat energy: {Math.round(heatRecovery.reusedKWhDay * mult).toLocaleString()} kWh_th · Estimated total OpEx: ${Math.round(energy.totalOpExDayUSD * mult).toLocaleString()}.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
