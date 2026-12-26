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
import { COOLING_TECH_SPECS } from '../../data/demoData';
import type { CoolingTechnology, InfrastructureConfig, SystemSnapshot } from '../../types/heatloop';
import {
  ChartTooltipBox,
  MetricCard,
  NumberField,
  PageHeader,
  Panel,
  SliderField,
  StatusText,
} from '../ui/Primitives';

export function CoolingView({
  config,
  snapshot,
  onChange,
}: {
  config: InfrastructureConfig;
  snapshot: SystemSnapshot;
  onChange: (patch: Partial<InfrastructureConfig>) => void;
}) {
  const { cooling, thermal } = snapshot;

  const chartData = cooling.comparisons.map((c) => ({
    name: COOLING_TECH_SPECS[c.tech].shortLabel,
    coolingKW: c.coolingElectricityKW,
    pumpKW: c.pumpElectricityKW,
    waterKL: Number((c.waterDemandLPerDay / 1000).toFixed(2)),
    costUSD: c.operatingCostPerDayUSD,
  }));

  const recommendedEval = cooling.comparisons.find((c) => c.tech === cooling.recommendedTech)!;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 4 · Cooling Comparison"
        title="Adaptive Cooling Optimization"
        description="Compare conventional air, hybrid, direct-to-chip liquid, and single-phase immersion cooling under your thermal load, ambient temperature, and optimization weights. No single technology is universally superior."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard label="Active Cooling Tech" value={COOLING_TECH_SPECS[config.coolingTech].shortLabel} detail={`COP ${cooling.selected.cop.toFixed(2)}`} />
        <MetricCard label="Cooling + Pump Power" value={cooling.selected.totalCoolingPowerKW.toFixed(1)} unit="kW" detail={`Savings vs Air: ${cooling.savingsVsAirPct.toFixed(1)}%`} tone="teal" />
        <MetricCard label="Cooling Water Demand" value={Math.round(cooling.selected.waterDemandLPerDay).toLocaleString()} unit="L/d" detail={`${config.waterConsumptionRateLPerKWh.toFixed(2)} L/kWh base`} />
        <MetricCard
          label="Recommended (Weighted)"
          value={COOLING_TECH_SPECS[cooling.recommendedTech].shortLabel}
          detail={`Score ${recommendedEval.compositeScore.toFixed(1)}/100`}
          tone="lime"
        />
      </div>

      {/* Cooling Selector Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cooling.comparisons.map((c) => {
          const active = c.tech === config.coolingTech;
          const isRec = c.tech === cooling.recommendedTech;
          return (
            <button
              key={c.tech}
              onClick={() => {
                const spec = COOLING_TECH_SPECS[c.tech as CoolingTechnology];
                onChange({
                  coolingTech: c.tech,
                  coolingEfficiencyOverride: null,
                  pumpPowerFractionPct: spec.basePumpFractionPct,
                  waterConsumptionRateLPerKWh: spec.baseWaterRateLPerKWh,
                });
              }}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-600/10 dark:bg-emerald-500/15 border-emerald-600 dark:border-lime-400'
                  : 'bg-white dark:bg-[#101B18] border-[#D6E2DD] dark:border-[#1F332D] hover:border-emerald-500/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
                  {COOLING_TECH_SPECS[c.tech].shortLabel}
                </span>
                {isRec && (
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-lime-400">
                    Top match
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-[#5C756E] dark:text-[#86A097] line-clamp-2">
                {c.description}
              </p>
              <div className="mt-3 pt-2.5 border-t border-[#E3ECE8] dark:border-[#1B2D28] grid grid-cols-2 gap-2 font-mono tabular-nums text-xs">
                <div>
                  <span className="text-[10px] text-[#647D75] dark:text-[#789189] block">Power</span>
                  {c.totalCoolingPowerKW} kW
                </div>
                <div>
                  <span className="text-[10px] text-[#647D75] dark:text-[#789189] block">Water</span>
                  {Math.round(c.waterDemandLPerDay).toLocaleString()} L
                </div>
                <div>
                  <span className="text-[10px] text-[#647D75] dark:text-[#789189] block">PUE</span>
                  {c.estimatedPUE.toFixed(2)}
                </div>
                <div>
                  <span className="text-[10px] text-[#647D75] dark:text-[#789189] block">Cost/day</span>
                  ${c.operatingCostPerDayUSD.toFixed(0)}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Active Cooling Controls
          </h2>
          <SliderField label="Ambient Temperature" value={config.ambientTempC} min={5} max={48} step={0.5} unit="°C" onChange={(v) => onChange({ ambientTempC: v })} />
          <SliderField label="Pump Power (% of IT Load)" value={config.pumpPowerFractionPct} min={1} max={18} step={0.2} unit="%" onChange={(v) => onChange({ pumpPowerFractionPct: v })} />
          <SliderField label="Water Rate (L/kWh_th)" value={config.waterConsumptionRateLPerKWh} min={0.08} max={2.0} step={0.02} unit="L/kWh" onChange={(v) => onChange({ waterConsumptionRateLPerKWh: v })} />
          <NumberField label="Cooling Plant Capacity" value={config.coolingSystemCapacityKW} min={20} max={5000} step={10} unit="kW" onChange={(v) => onChange({ coolingSystemCapacityKW: v })} />
          <SliderField
            label="Manual COP Override (0 = auto)"
            value={config.coolingEfficiencyOverride ?? 0}
            min={0}
            max={10}
            step={0.1}
            unit="COP"
            hint={`Auto-derived COP for ${COOLING_TECH_SPECS[config.coolingTech].shortLabel} at ${config.ambientTempC} °C is ${cooling.selected.cop.toFixed(2)}.`}
            onChange={(v) => onChange({ coolingEfficiencyOverride: v > 0 ? v : null })}
          />
          <p className="text-[11px] text-[#5C756E] dark:text-[#7F9890] pt-2 border-t border-[#E3ECE8] dark:border-[#1B2D28]">
            Required capacity (with 15% safety margin): <strong className="font-mono">{thermal.requiredCoolingCapacityKW.toFixed(1)} kW</strong>
          </p>
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Panel>
              <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
                Cooling &amp; Pump Electricity (kW)
              </h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7B948C' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                    <Tooltip content={<ChartTooltipBox unit="kW" />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="coolingKW" name="Chiller/CRAC" stackId="a" fill="#059669" />
                    <Bar dataKey="pumpKW" name="Pumps/Fans" stackId="a" fill="#84CC16" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel>
              <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
                Daily Water (m³) vs. OpEx ($)
              </h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7B948C' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                    <Tooltip content={<ChartTooltipBox />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="waterKL" name="Water (m³/d)" fill="#0284C7" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="costUSD" name="OpEx ($/d)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <Panel>
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              Engineering Comparison &amp; Compliance Matrix
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D6E2DD] dark:border-[#1F332D] text-[#5C756E] dark:text-[#86A097]">
                    <th className="py-2 text-left font-medium">Technology</th>
                    <th className="py-2 text-right font-medium">COP</th>
                    <th className="py-2 text-right font-medium">Total kW</th>
                    <th className="py-2 text-right font-medium">PUE</th>
                    <th className="py-2 text-right font-medium">Water/d</th>
                    <th className="py-2 text-left pl-4 font-medium">Compliance</th>
                    <th className="py-2 text-right font-medium">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28] font-mono tabular-nums">
                  {cooling.comparisons.map((c) => (
                    <tr key={c.tech} className="hover:bg-[#F4F8F6] dark:hover:bg-[#13221D]">
                      <td className="py-2.5 font-sans font-medium text-[#0F1F1B] dark:text-[#E7EFEA]">
                        {c.label}
                      </td>
                      <td className="py-2.5 text-right">{c.cop.toFixed(2)}</td>
                      <td className="py-2.5 text-right">{c.totalCoolingPowerKW.toFixed(1)}</td>
                      <td className="py-2.5 text-right">{c.estimatedPUE.toFixed(2)}</td>
                      <td className="py-2.5 text-right">{Math.round(c.waterDemandLPerDay).toLocaleString()} L</td>
                      <td className="py-2.5 pl-4 font-sans">
                        <StatusText
                          status={c.tempCompliant && c.capacitySufficient ? 'nominal' : 'warning'}
                          label={c.tempCompliant && c.capacitySufficient ? 'Compliant' : 'Check limit'}
                        />
                      </td>
                      <td className="py-2.5 text-right font-semibold text-emerald-700 dark:text-lime-400">
                        {c.compositeScore.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-[#5C756E] dark:text-[#7F9890]">
              Trade-off note: {COOLING_TECH_SPECS[cooling.recommendedTech].infrastructureNote}
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
