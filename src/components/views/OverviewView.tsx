import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Cpu } from 'lucide-react';
import type {
  NavSectionId,
  OptimizationResult,
  ReportingPeriod,
  SavedSimulation,
  SystemSnapshot,
  UnitSettings,
} from '../../types/heatloop';
import { formatVolume, getPeriodLabel, getPeriodMultiplier } from '../../engine/systemModel';
import { ChartTooltipBox, MetricCard, PageHeader, Panel, StatusText } from '../ui/Primitives';

const PIE_COLORS = ['#059669', '#0D9488', '#84CC16', '#38BDF8', '#F59E0B'];

export function OverviewView({
  snapshot,
  optimization,
  history,
  units,
  onNavigate,
  onRunOptimize,
}: {
  snapshot: SystemSnapshot;
  optimization: OptimizationResult | null;
  history: SavedSimulation[];
  units: UnitSettings;
  onNavigate: (id: NavSectionId) => void;
  onRunOptimize: () => void;
}) {
  const [period, setPeriod] = useState<ReportingPeriod>('daily');
  const mult = getPeriodMultiplier(period);
  const { thermal, heatRecovery, cooling, water, energy, carbon, alerts } = snapshot;

  const freshFormatted = formatVolume(water.netFreshwaterConsumptionLPerDay * mult, units);

  // Trend dataset scaled appropriately to period
  const trendData = (() => {
    if (period === 'daily') {
      return energy.hourlyProfile.map((h) => ({
        label: h.hour,
        total: h.totalKW,
        grid: h.gridKW,
        solar: h.solarKW,
        heatGen: h.heatGeneratedKW,
        heatReused: h.heatRecoveredKW,
      }));
    }
    const count = period === 'weekly' ? 7 : period === 'monthly' ? 12 : 12;
    const labels =
      period === 'weekly'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : period === 'monthly'
          ? Array.from({ length: 12 }, (_, i) => `D${i * 2 + 1}`)
          : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayScale = period === 'weekly' ? 1 : period === 'monthly' ? 2.5 : 30.4;
    return Array.from({ length: count }, (_, i) => {
      // Deterministic seasonal/weekly variation wave
      const wave = period === 'yearly'
        ? 0.9 + 0.14 * Math.sin(((i - 2) / 12) * 2 * Math.PI)
        : 0.93 + 0.08 * Math.sin((i / count) * 2 * Math.PI);
      const total = energy.totalKWhDay * dayScale * wave;
      const solar = energy.renewableKWhDay * dayScale * (period === 'yearly' ? 0.8 + 0.35 * Math.sin(((i - 2) / 12) * Math.PI) : 1);
      const grid = Math.max(0, total - solar);
      return {
        label: labels[i],
        total: Number(total.toFixed(0)),
        grid: Number(grid.toFixed(0)),
        solar: Number(solar.toFixed(0)),
        heatGen: Number((thermal.heatGeneratedKWhDay * dayScale * wave).toFixed(0)),
        heatReused: Number((heatRecovery.reusedKWhDay * dayScale * wave).toFixed(0)),
      };
    });
  })();

  const heatBars = [
    { name: 'Generated', value: Number((thermal.heatGeneratedKWhDay * mult).toFixed(0)) },
    { name: 'Recoverable', value: Number((heatRecovery.recoverableHeatKW * snapshot.config.operatingHoursPerDay * mult).toFixed(0)) },
    { name: 'Recovered', value: Number((heatRecovery.recoveredKWhDay * mult).toFixed(0)) },
    { name: 'Reused', value: Number((heatRecovery.reusedKWhDay * mult).toFixed(0)) },
    { name: 'Unrecovered', value: Number((heatRecovery.unrecoveredKWhDay * mult).toFixed(0)) },
  ];

  const waterBars = [
    { name: 'Cooling Demand', value: Number((water.totalCoolingDemandLPerDay * mult).toFixed(0)) },
    { name: 'Reused Water', value: Number((water.reusedWaterLPerDay * mult).toFixed(0)) },
    { name: 'Fresh Top-Up', value: Number((water.netFreshwaterConsumptionLPerDay * mult).toFixed(0)) },
    { name: 'Total Losses', value: Number((water.totalLossesLPerDay * mult).toFixed(0)) },
  ];

  const carbonPie = [
    { name: 'Grid Electricity', value: Number((carbon.gridEmissionsKgDay * mult).toFixed(1)) },
    { name: 'Water Treatment', value: Number((carbon.waterTreatmentEmbeddedKgDay * mult).toFixed(1)) },
    ...(carbon.avoidedHeatingCreditKgDay > 0
      ? [{ name: 'Avoided Heat Credit', value: Number((carbon.avoidedHeatingCreditKgDay * mult).toFixed(1)) }]
      : []),
  ];

  const opexBreakdown = [
    { name: 'Grid Electricity', value: Number((energy.electricityCostDayUSD * mult).toFixed(2)) },
    { name: 'Freshwater Supply', value: Number((energy.waterCostDayUSD * mult).toFixed(2)) },
    {
      name: 'Displaced Heat Value',
      value: Number(((heatRecovery.annualFinancialBenefitUSD / 365) * mult).toFixed(2)),
    },
  ];

  const coolingCompareData = cooling.comparisons.map((c) => ({
    name: c.tech === 'direct_liquid' ? 'Liquid' : c.tech === 'immersion' ? 'Immersion' : c.tech === 'hybrid' ? 'Hybrid' : 'Air',
    powerKW: c.totalCoolingPowerKW,
    cop: c.cop,
    pue: c.estimatedPUE,
  }));

  const resourceUtilization = [
    { name: 'Cooling Cap.', used: Number(((thermal.requiredCoolingCapacityKW / Math.max(1, snapshot.config.coolingSystemCapacityKW)) * 100).toFixed(1)) },
    { name: 'Recovery Cap.', used: Number(((heatRecovery.recoveredThermalPowerKW / Math.max(1, snapshot.config.recoveryCapacityKW)) * 100).toFixed(1)) },
    { name: 'Water Treat.', used: Number(((water.treatedInputLPerDay / Math.max(1, snapshot.config.waterTreatmentCapacityLPerDay)) * 100).toFixed(1)) },
    { name: 'Water Reuse', used: Number(water.waterReusePct.toFixed(1)) },
    { name: 'Renewable Mix', used: Number(energy.renewableContributionPct.toFixed(1)) },
  ];

  const criticalAlerts = alerts.filter((a) => a.severity === 'critical').length;
  const warningAlerts = alerts.filter((a) => a.severity === 'warning').length;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Central Command Center"
        title="Overview Dashboard"
        description={`Live deterministic snapshot for ${snapshot.config.facilityName}. All metrics cascade directly from the thermal, heat recovery, cooling, water, energy, and carbon engines.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-lg bg-[#E6EFEA] dark:bg-[#13211D] border border-[#D0DDD8] dark:border-[#1F332D]">
              {(['daily', 'weekly', 'monthly', 'yearly'] as ReportingPeriod[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    period === p
                      ? 'bg-white dark:bg-[#09110F] text-emerald-800 dark:text-lime-400 shadow-xs'
                      : 'text-[#4A615B] dark:text-[#8CA49C] hover:text-[#0F1F1B] dark:hover:text-[#E7EFEA]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              onClick={onRunOptimize}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-lime-500 dark:hover:bg-lime-400 text-white dark:text-[#09110F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Cpu className="w-3.5 h-3.5" />
              Optimize System
            </button>
          </div>
        }
      />

      {/* Infrastructure Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white dark:bg-[#101B18] border border-[#D6E2DD] dark:border-[#1F332D]">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <StatusText
            status={criticalAlerts > 0 ? 'critical' : warningAlerts > 0 ? 'warning' : 'nominal'}
            label={
              criticalAlerts > 0
                ? `${criticalAlerts} Critical Constraint(s)`
                : warningAlerts > 0
                  ? `${warningAlerts} Active Warning(s)`
                  : 'All Subsystems Nominal'
            }
          />
          <span className="text-[#B8CBC3] dark:text-[#2A423A]">|</span>
          <span className="text-[#4A615B] dark:text-[#96AEA6]">
            Window: <strong className="text-[#0F1F1B] dark:text-[#E7EFEA]">{getPeriodLabel(period)}</strong>
          </span>
          <span className="text-[#B8CBC3] dark:text-[#2A423A]">|</span>
          <span className="text-[#4A615B] dark:text-[#96AEA6]">
            Cooling: <strong className="text-[#0F1F1B] dark:text-[#E7EFEA]">{cooling.selected.label}</strong>
          </span>
          <span className="text-[#B8CBC3] dark:text-[#2A423A]">|</span>
          <span className="font-mono tabular-nums text-[#4A615B] dark:text-[#96AEA6]">
            Mass Balance Residual: {water.massBalanceResidualL.toFixed(3)} L
          </span>
        </div>
        <button
          onClick={() => onNavigate('digital_twin')}
          className="text-xs font-semibold text-emerald-700 dark:text-lime-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          Open Digital Twin <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 12 Required KPI Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
        <MetricCard
          label="Total Electricity"
          value={Math.round(energy.totalKWhDay * mult).toLocaleString()}
          unit="kWh"
          detail={`Renewables ${energy.renewableContributionPct.toFixed(1)}%`}
        />
        <MetricCard
          label="Thermal Heat Generated"
          value={Math.round(thermal.heatGeneratedKWhDay * mult).toLocaleString()}
          unit="kWh_th"
          detail={`ΔT ${thermal.tempDeltaC.toFixed(1)} °C`}
        />
        <MetricCard
          label="Recoverable Waste Heat"
          value={Math.round(heatRecovery.recoverableHeatKW * snapshot.config.operatingHoursPerDay * mult).toLocaleString()}
          unit="kWh_th"
          detail={`Grade ${(heatRecovery.temperatureGradeFactor * 100).toFixed(0)}%`}
          tone="teal"
        />
        <MetricCard
          label="Recovered / Reused Heat"
          value={Math.round(heatRecovery.reusedKWhDay * mult).toLocaleString()}
          unit="kWh_th"
          detail={`${heatRecovery.usefulReusePct.toFixed(1)}% useful share`}
          tone="emerald"
        />
        <MetricCard
          label="Cooling Electricity"
          value={Math.round((energy.coolingKWhDay + energy.pumpKWhDay) * mult).toLocaleString()}
          unit="kWh"
          detail={`COP ${cooling.selected.cop.toFixed(2)}`}
        />
        <MetricCard
          label="Freshwater Consumption"
          value={freshFormatted.value}
          unit={freshFormatted.unit}
          detail={water.waterShortageActive ? 'Shortage active' : 'Supply sufficient'}
          tone={water.waterShortageActive ? 'rose' : 'default'}
        />
        <MetricCard
          label="Recycled Water Ratio"
          value={water.waterReusePct.toFixed(1)}
          unit="%"
          detail={`Efficiency ${water.waterEfficiencyScore.toFixed(0)}/100`}
          tone="teal"
        />
        <MetricCard
          label="Net Carbon Emissions"
          value={Math.round(carbon.netOperationalEmissionsKgDay * mult).toLocaleString()}
          unit="kg CO2e"
          detail={`${carbon.carbonIntensityKgPerITKWh.toFixed(3)} kg/kWh IT`}
          tone="amber"
        />
        <MetricCard
          label="Estimated OpEx"
          value={`${units.currency}${Math.round(energy.totalOpExDayUSD * mult).toLocaleString()}`}
          detail="Power + freshwater"
        />
        <MetricCard
          label="PUE"
          value={energy.pue.toFixed(2)}
          unit="ratio"
          detail="EU target ≤ 1.25"
          tone={energy.pue <= 1.25 ? 'emerald' : energy.pue <= 1.5 ? 'default' : 'amber'}
        />
        <MetricCard
          label="WUE"
          value={water.annualWUE.toFixed(2)}
          unit="L/kWh"
          detail="Target ≤ 0.45 L/kWh"
          tone={water.annualWUE <= 0.45 ? 'emerald' : 'default'}
        />
        <MetricCard
          label="Sustainability Score"
          value={carbon.sustainabilityScore.toFixed(1)}
          unit="/ 100"
          detail={`Env ${carbon.environmentalScore.toFixed(0)} · Eff ${carbon.resourceEfficiencyScore.toFixed(0)}`}
          tone="lime"
        />
      </div>

      {/* Before & After Optimization Banner when available */}
      {optimization && (
        <Panel className="bg-[#ECF4F0] dark:bg-[#0D1A16]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-emerald-800 dark:text-lime-400">
                Latest Optimization Comparison · {optimization.status.toUpperCase()}
              </p>
              <p className="mt-1 text-sm text-[#1E342E] dark:text-[#CBE0D8]">
                {optimization.summary}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 shrink-0 font-mono tabular-nums">
              <div>
                <p className="text-[11px] text-[#526B64] dark:text-[#86A097]">Electricity</p>
                <p className="text-base font-bold text-emerald-700 dark:text-lime-400">
                  {-optimization.savings.electricityPct >= 0 ? '+' : ''}
                  {(-optimization.savings.electricityPct).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#526B64] dark:text-[#86A097]">Freshwater</p>
                <p className="text-base font-bold text-teal-700 dark:text-teal-300">
                  {(-optimization.savings.freshwaterPct).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#526B64] dark:text-[#86A097]">Carbon</p>
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">
                  {(-optimization.savings.carbonPct).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#526B64] dark:text-[#86A097]">OpEx</p>
                <p className="text-base font-bold text-[#0F1F1B] dark:text-[#E7EFEA]">
                  {(-optimization.savings.opExPct).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>
        </Panel>
      )}

      {/* 8 Interactive Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Electricity consumption trend */}
        <Panel>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              1. Electricity Consumption Trend
            </h3>
            <span className="text-[11px] font-mono text-[#647D75] dark:text-[#7F9890]">
              {period === 'daily' ? 'kW (24h deterministic)' : 'kWh / interval'}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7B948C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                <Tooltip content={<ChartTooltipBox unit={period === 'daily' ? 'kW' : 'kWh'} />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="grid" name="Grid Draw" stackId="1" stroke="#0D9488" fill="#0D9488" fillOpacity={0.35} />
                <Area type="monotone" dataKey="solar" name="Renewables" stackId="1" stroke="#84CC16" fill="#84CC16" fillOpacity={0.35} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* 2. Heat generation vs recovery */}
        <Panel>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              2. Heat Generation vs. Recovery
            </h3>
            <span className="text-[11px] font-mono text-[#647D75] dark:text-[#7F9890]">kWh_th</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={heatBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7B948C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                <Tooltip content={<ChartTooltipBox unit="kWh_th" />} />
                <Bar dataKey="value" name="Thermal Energy" radius={[6, 6, 0, 0]}>
                  {heatBars.map((_, i) => (
                    <Cell key={i} fill={i === 3 ? '#84CC16' : i === 4 ? '#F59E0B' : '#059669'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* 3. Water consumption vs reuse */}
        <Panel>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              3. Water Balance vs. Reuse
            </h3>
            <span className="text-[11px] font-mono text-[#647D75] dark:text-[#7F9890]">Litres</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7B948C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                <Tooltip content={<ChartTooltipBox unit="L" />} />
                <Bar dataKey="value" name="Water Volume" radius={[6, 6, 0, 0]}>
                  {waterBars.map((_, i) => (
                    <Cell key={i} fill={['#0284C7', '#10B981', '#0D9488', '#F59E0B'][i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* 4. Carbon distribution */}
        <Panel>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              4. Carbon Emission Distribution
            </h3>
            <span className="text-[11px] font-mono text-[#647D75] dark:text-[#7F9890]">kg CO2e</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={carbonPie} dataKey="value" nameKey="name" innerRadius={56} outerRadius={88} paddingAngle={3}>
                  {carbonPie.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltipBox unit="kg CO2e" />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* 5. Cooling efficiency comparison */}
        <Panel>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              5. Cooling Efficiency Comparison
            </h3>
            <span className="text-[11px] font-mono text-[#647D75] dark:text-[#7F9890]">Power kW &amp; COP</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={coolingCompareData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7B948C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                <Tooltip content={<ChartTooltipBox />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="powerKW" name="Cooling + Pump (kW)" fill="#0D9488" radius={[5, 5, 0, 0]} />
                <Bar dataKey="cop" name="COP (×1)" fill="#84CC16" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* 6. OpEx Breakdown */}
        <Panel>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              6. OpEx &amp; Displaced Heat Value
            </h3>
            <span className="text-[11px] font-mono text-[#647D75] dark:text-[#7F9890]">{units.currency}</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={opexBreakdown} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#7B948C' }} />
                <YAxis dataKey="name" type="category" width={118} tick={{ fontSize: 11, fill: '#7B948C' }} />
                <Tooltip content={<ChartTooltipBox unit={units.currency} />} />
                <Bar dataKey="value" name="Amount" radius={[0, 6, 6, 0]}>
                  <Cell fill="#059669" />
                  <Cell fill="#0284C7" />
                  <Cell fill="#84CC16" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* 7. Resource Utilization */}
        <Panel>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              7. Capacity &amp; Resource Utilization
            </h3>
            <span className="text-[11px] font-mono text-[#647D75] dark:text-[#7F9890]">%</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resourceUtilization}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7B948C' }} />
                <YAxis domain={[0, 120]} tick={{ fontSize: 11, fill: '#7B948C' }} />
                <Tooltip content={<ChartTooltipBox unit="%" />} />
                <Bar dataKey="used" name="Utilization" fill="#10B981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* 8. Heat Generated vs Reused Trajectory */}
        <Panel>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              8. Thermal Generation vs. Reuse Profile
            </h3>
            <span className="text-[11px] font-mono text-[#647D75] dark:text-[#7F9890]">
              {period === 'daily' ? 'kW_th' : 'kWh_th'}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7B948C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                <Tooltip content={<ChartTooltipBox unit={period === 'daily' ? 'kW_th' : 'kWh_th'} />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="heatGen" name="Heat Generated" stroke="#F59E0B" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="heatReused" name="Heat Reused" stroke="#10B981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Bottom Split: Active Alerts & Recent Simulation Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              Active Alerts &amp; Threshold Warnings
            </h3>
            <button
              onClick={() => onNavigate('alerts')}
              className="text-xs font-medium text-emerald-700 dark:text-lime-400 hover:underline cursor-pointer"
            >
              Manage all ({alerts.length})
            </button>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-[#5C756E] dark:text-[#7F9890] py-6">
              All configured temperature, cooling margin, water balance, and PUE thresholds are currently satisfied.
            </p>
          ) : (
            <div className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28]">
              {alerts.slice(0, 4).map((a) => (
                <div key={a.id} className="py-2.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
                      {a.title}
                    </p>
                    <p className="text-[11px] text-[#5C756E] dark:text-[#86A097] mt-0.5">
                      {a.measurement} · threshold {a.threshold}
                    </p>
                  </div>
                  <StatusText
                    status={a.severity === 'critical' ? 'critical' : a.severity === 'warning' ? 'warning' : 'info'}
                    label={a.severity}
                  />
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              Recent Simulation History
            </h3>
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-emerald-700 dark:text-lime-400 hover:underline cursor-pointer"
            >
              Open archive ({history.length})
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[#5C756E] dark:text-[#7F9890] py-6">
              No saved simulation snapshots yet. Click “Save Run” in the top bar to archive your current baseline or optimization result.
            </p>
          ) : (
            <div className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28]">
              {history.slice(0, 4).map((h) => (
                <div key={h.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] truncate">{h.name}</p>
                    <p className="text-[11px] text-[#5C756E] dark:text-[#86A097]">
                      {new Date(h.createdAt).toLocaleString()} · {h.scenarioLabel}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="font-semibold text-emerald-700 dark:text-lime-400">
                      PUE {h.pue.toFixed(2)}
                    </p>
                    <p className="text-[11px] text-[#647D75] dark:text-[#7F9890]">
                      Score {h.sustainabilityScore.toFixed(0)}/100
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
