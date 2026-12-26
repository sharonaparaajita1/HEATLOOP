import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { CheckCircle2, Cpu, Play } from 'lucide-react';
import type {
  InfrastructureConfig,
  OptimizationResult,
  OptimizationWeights,
} from '../../types/heatloop';
import {
  ChartTooltipBox,
  MetricCard,
  PageHeader,
  Panel,
  SliderField,
  StatusText,
} from '../ui/Primitives';

const PRESET_WEIGHTS: Array<{ name: string; w: OptimizationWeights }> = [
  { name: 'Balanced', w: { electricity: 0.25, water: 0.2, carbon: 0.25, cost: 0.15, unrecoveredHeat: 0.15 } },
  { name: 'Min Electricity', w: { electricity: 0.65, water: 0.1, carbon: 0.15, cost: 0.05, unrecoveredHeat: 0.05 } },
  { name: 'Min Freshwater', w: { electricity: 0.08, water: 0.7, carbon: 0.08, cost: 0.04, unrecoveredHeat: 0.1 } },
  { name: 'Min Carbon', w: { electricity: 0.12, water: 0.08, carbon: 0.65, cost: 0.05, unrecoveredHeat: 0.1 } },
  { name: 'Min OpEx', w: { electricity: 0.1, water: 0.05, carbon: 0.05, cost: 0.75, unrecoveredHeat: 0.05 } },
];

export function OptimizationView({
  weights,
  onChangeWeights,
  optimization,
  onRunOptimization,
  onApplyOptimized,
}: {
  weights: OptimizationWeights;
  onChangeWeights: (w: OptimizationWeights) => void;
  optimization: OptimizationResult | null;
  onRunOptimization: () => void;
  onApplyOptimized: (cfg: InfrastructureConfig) => void;
}) {
  const [paretoAxis, setParetoAxis] = useState<'carbon_cost' | 'elec_water'>('carbon_cost');

  const compareBars = optimization
    ? [
        {
          metric: 'Electricity (kWh/d)',
          Baseline: Number(optimization.baselineSnapshot.energy.totalKWhDay.toFixed(0)),
          Optimized: Number(optimization.optimizedSnapshot.energy.totalKWhDay.toFixed(0)),
        },
        {
          metric: 'Freshwater (L/d)',
          Baseline: Number(optimization.baselineSnapshot.water.netFreshwaterConsumptionLPerDay.toFixed(0)),
          Optimized: Number(optimization.optimizedSnapshot.water.netFreshwaterConsumptionLPerDay.toFixed(0)),
        },
        {
          metric: 'Carbon (kg CO2e/d)',
          Baseline: Number(optimization.baselineSnapshot.carbon.netOperationalEmissionsKgDay.toFixed(0)),
          Optimized: Number(optimization.optimizedSnapshot.carbon.netOperationalEmissionsKgDay.toFixed(0)),
        },
        {
          metric: 'OpEx ($/d)',
          Baseline: Number(optimization.baselineSnapshot.energy.totalOpExDayUSD.toFixed(0)),
          Optimized: Number(optimization.optimizedSnapshot.energy.totalOpExDayUSD.toFixed(0)),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 8 · Core Mathematical Engine"
        title="Whole-System Optimization Engine"
        description="Execute a deterministic constrained multi-objective solver across all 4 cooling technologies, thermal setpoints, heat recovery, circular water loops, and renewable mix. Never reports success if constraints fail."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {optimization && optimization.status !== 'infeasible' && (
              <button
                onClick={() => onApplyOptimized(optimization.optimizedConfig)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-600/60 dark:border-lime-400/60 text-xs font-semibold text-emerald-800 dark:text-lime-400 hover:bg-emerald-600/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Apply Optimized Config
              </button>
            )}
            <button
              onClick={onRunOptimization}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-lime-500 dark:hover:bg-lime-400 text-white dark:text-[#09110F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Run Optimization
            </button>
          </div>
        }
      />

      {/* Weight Configuration + Status */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Objective Priorities (Weighted Sum)
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_WEIGHTS.map((p) => (
              <button
                key={p.name}
                onClick={() => onChangeWeights(p.w)}
                className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-[#C6D5CF] dark:border-[#243B34] hover:border-emerald-600 dark:hover:border-lime-400 text-[#2A403A] dark:text-[#C8DBD4] cursor-pointer transition-colors"
              >
                {p.name}
              </button>
            ))}
          </div>
          <SliderField label="Minimize Electricity" value={weights.electricity} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, electricity: v })} />
          <SliderField label="Minimize Freshwater" value={weights.water} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, water: v })} />
          <SliderField label="Minimize Carbon CO2e" value={weights.carbon} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, carbon: v })} />
          <SliderField label="Minimize Operating Cost" value={weights.cost} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, cost: v })} />
          <SliderField label="Minimize Unrecovered Heat" value={weights.unrecoveredHeat} min={0} max={1} step={0.05} onChange={(v) => onChangeWeights({ ...weights, unrecoveredHeat: v })} />
          <p className="text-[11px] text-[#5C756E] dark:text-[#7F9890] pt-2 border-t border-[#E3ECE8] dark:border-[#1B2D28]">
            Solver: Discrete Cooling Sweep + Bounded Adaptive Coordinate Descent with Hard Constraint Penalty Barrier.
          </p>
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          {!optimization ? (
            <Panel className="py-16 text-center space-y-3">
              <Cpu className="w-8 h-8 mx-auto text-emerald-700 dark:text-lime-400 opacity-80" />
              <p className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
                Ready to execute multi-objective optimization
              </p>
              <p className="text-xs text-[#5C756E] dark:text-[#86A097] max-w-md mx-auto">
                Adjust the priority weights on the left and click Run Optimization to evaluate feasible configurations, Pareto trade-offs, and exact savings.
              </p>
              <button
                onClick={onRunOptimization}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Run Solver Now
              </button>
            </Panel>
          ) : (
            <>
              <Panel className={optimization.status === 'infeasible' ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-400/50' : 'bg-[#ECF4F0] dark:bg-[#0D1A16]'}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <StatusText
                    status={optimization.status === 'infeasible' ? 'critical' : 'nominal'}
                    label={`Status: ${optimization.status.toUpperCase()}`}
                  />
                  <span className="font-mono tabular-nums text-[11px] text-[#526B64] dark:text-[#86A097]">
                    {optimization.iterations} evaluations · {optimization.executionMs} ms
                  </span>
                </div>
                <p className="text-xs text-[#1E342E] dark:text-[#CBE0D8] leading-relaxed">
                  {optimization.summary}
                </p>
              </Panel>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                <MetricCard label="Electricity Savings" value={`${optimization.savings.electricityPct.toFixed(1)}%`} detail={`${Math.round(optimization.savings.electricityKWhDay)} kWh/d`} tone={optimization.savings.electricityPct >= 0 ? 'emerald' : 'amber'} />
                <MetricCard label="Freshwater Savings" value={`${optimization.savings.freshwaterPct.toFixed(1)}%`} detail={`${optimization.savings.freshwaterLDay.toLocaleString()} L/d`} tone={optimization.savings.freshwaterPct >= 0 ? 'teal' : 'amber'} />
                <MetricCard label="Carbon Reduction" value={`${optimization.savings.carbonPct.toFixed(1)}%`} detail={`${optimization.savings.carbonKgDay.toFixed(1)} kg/d`} tone={optimization.savings.carbonPct >= 0 ? 'lime' : 'amber'} />
                <MetricCard label="OpEx Savings" value={`${optimization.savings.opExPct.toFixed(1)}%`} detail={`$${optimization.savings.opExUSD.toFixed(2)}/d`} tone={optimization.savings.opExUSD >= 0 ? 'emerald' : 'amber'} />
              </div>

              {/* Pareto Trade-off Plot */}
              <Panel>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
                      Pareto Trade-Off Frontier
                    </h3>
                    <p className="text-[11px] text-[#5C756E] dark:text-[#7F9890]">
                      Bright lime = selected optimal · Emerald = Pareto non-dominated · Gray = dominated/baseline
                    </p>
                  </div>
                  <div className="inline-flex p-1 rounded-lg bg-[#E6EFEA] dark:bg-[#13211D] text-[11px]">
                    <button
                      onClick={() => setParetoAxis('carbon_cost')}
                      className={`px-2 py-1 rounded cursor-pointer ${paretoAxis === 'carbon_cost' ? 'bg-white dark:bg-[#09110F] font-semibold' : ''}`}
                    >
                      Cost vs Carbon
                    </button>
                    <button
                      onClick={() => setParetoAxis('elec_water')}
                      className={`px-2 py-1 rounded cursor-pointer ${paretoAxis === 'elec_water' ? 'bg-white dark:bg-[#09110F] font-semibold' : ''}`}
                    >
                      Electricity vs Water
                    </button>
                  </div>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                      <XAxis
                        type="number"
                        dataKey={paretoAxis === 'carbon_cost' ? 'opExDayUSD' : 'totalKWhDay'}
                        name={paretoAxis === 'carbon_cost' ? 'OpEx ($/d)' : 'Electricity (kWh/d)'}
                        tick={{ fontSize: 11, fill: '#7B948C' }}
                      />
                      <YAxis
                        type="number"
                        dataKey={paretoAxis === 'carbon_cost' ? 'netCarbonKgDay' : 'freshwaterLDay'}
                        name={paretoAxis === 'carbon_cost' ? 'Net CO2e (kg/d)' : 'Freshwater (L/d)'}
                        tick={{ fontSize: 11, fill: '#7B948C' }}
                      />
                      <ZAxis range={[60, 140]} />
                      <Tooltip
                        cursor={{ strokeDasharray: '3 3' }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const pt = payload[0].payload;
                          return (
                            <div className="rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-white/95 dark:bg-[#0C1614]/95 px-3 py-2 text-xs shadow-sm font-mono tabular-nums">
                              <p className="font-sans font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-1">{pt.label}</p>
                              <p>Electricity: {pt.totalKWhDay} kWh/d</p>
                              <p>Freshwater: {pt.freshwaterLDay} L/d</p>
                              <p>Carbon: {pt.netCarbonKgDay} kg/d</p>
                              <p>OpEx: ${pt.opExDayUSD}/d</p>
                              <p className="font-sans mt-1 text-emerald-700 dark:text-lime-400">
                                {pt.isSelected ? 'Selected Optimal' : pt.isParetoOptimal ? 'Pareto Optimal' : pt.isFeasible ? 'Feasible' : 'Infeasible'}
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Scatter name="Candidates" data={optimization.paretoPoints}>
                        {optimization.paretoPoints.map((pt) => (
                          <Cell
                            key={pt.id}
                            fill={
                              pt.isSelected
                                ? '#84CC16'
                                : !pt.isFeasible
                                  ? '#E11D48'
                                  : pt.isParetoOptimal
                                    ? '#10B981'
                                    : '#64748B'
                            }
                          />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              {/* Baseline vs Optimized Bar */}
              <Panel>
                <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
                  Baseline vs. Optimized Daily Performance
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compareBars}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                      <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#7B948C' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                      <Tooltip content={<ChartTooltipBox />} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Baseline" fill="#64748B" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Optimized" fill="#10B981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </>
          )}
        </div>
      </div>

      {optimization && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Hard Constraint Compliance Matrix */}
          <Panel>
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              Hard Constraint Verification
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D6E2DD] dark:border-[#1F332D] text-[#5C756E] dark:text-[#86A097]">
                    <th className="py-2 text-left font-medium">Constraint</th>
                    <th className="py-2 text-right font-medium">Value</th>
                    <th className="py-2 text-right font-medium">Bound</th>
                    <th className="py-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28] font-mono tabular-nums">
                  {optimization.constraints.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 font-sans text-[#0F1F1B] dark:text-[#E7EFEA]">{c.name}</td>
                      <td className="py-2.5 text-right">{c.value}</td>
                      <td className="py-2.5 text-right text-[#647D75] dark:text-[#7F9890]">{c.limit}</td>
                      <td className="py-2.5 text-right font-sans">
                        <StatusText status={c.passed ? 'nominal' : 'critical'} label={c.passed ? 'Pass' : 'Violated'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Variable Deltas */}
          <Panel>
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
              Decision Variable Changes &amp; Rationale
            </h3>
            {optimization.deltas.length === 0 ? (
              <p className="text-xs text-[#5C756E] dark:text-[#7F9890] py-4">
                No variable adjustments required—baseline is already optimal for the selected weights.
              </p>
            ) : (
              <div className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28]">
                {optimization.deltas.map((d) => (
                  <div key={d.variable} className="py-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#0F1F1B] dark:text-[#E7EFEA]">{d.variable}</span>
                      <span className="font-mono tabular-nums text-emerald-700 dark:text-lime-400">
                        {d.baselineValue} → {d.optimizedValue}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C756E] dark:text-[#86A097] mt-0.5">{d.changeNote}</p>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
