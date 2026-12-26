import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { INDUSTRY_BENCHMARKS } from '../../data/demoData';
import type { OptimizationResult, SystemSnapshot } from '../../types/heatloop';
import { ChartTooltipBox, PageHeader, Panel } from '../ui/Primitives';

export function BenchmarkingView({
  snapshot,
  optimization,
}: {
  snapshot: SystemSnapshot;
  optimization: OptimizationResult | null;
}) {
  const opt = optimization?.optimizedSnapshot;

  const scorePUE = (pue: number) => Math.max(0, Math.min(100, Math.round(((2.0 - pue) / 0.95) * 100)));
  const scoreWUE = (wue: number) => Math.max(0, Math.min(100, Math.round(((2.0 - wue) / 1.9) * 100)));

  const radarData = [
    { metric: 'PUE', Baseline: scorePUE(snapshot.energy.pue), Optimized: opt ? scorePUE(opt.energy.pue) : 82 },
    { metric: 'WUE', Baseline: scoreWUE(snapshot.water.annualWUE), Optimized: opt ? scoreWUE(opt.water.annualWUE) : 84 },
    { metric: 'Heat Reuse', Baseline: Math.round(snapshot.heatRecovery.usefulReusePct), Optimized: opt ? Math.round(opt.heatRecovery.usefulReusePct) : 62 },
    { metric: 'Water Reuse', Baseline: Math.round(snapshot.water.waterReusePct), Optimized: opt ? Math.round(opt.water.waterReusePct) : 85 },
    { metric: 'Renewables', Baseline: Math.round(snapshot.energy.renewableContributionPct), Optimized: opt ? Math.round(opt.energy.renewableContributionPct) : 68 },
    { metric: 'Overall', Baseline: Math.round(snapshot.carbon.sustainabilityScore), Optimized: opt ? Math.round(opt.carbon.sustainabilityScore) : 80 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 11 · Standards & Comparisons"
        title="Sustainability Benchmarking"
        description="Compare baseline and optimized configurations against cited external industry standards. HEATLOOP-generated scores are explicitly distinguished from published standards."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <Panel className="xl:col-span-5">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-2">
            Performance Radar (0–100 Indexed)
          </h2>
          <p className="text-[11px] text-[#5C756E] dark:text-[#7F9890] mb-3">
            {opt ? 'Comparing active baseline vs. latest optimizer run.' : 'Run the optimizer to replace target profile with solved values.'}
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(120,145,137,0.25)" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#7B948C' }} />
                <Radar name="Baseline" dataKey="Baseline" stroke="#0D9488" fill="#0D9488" fillOpacity={0.25} />
                <Radar name={opt ? 'Optimized' : 'Reference Target'} dataKey="Optimized" stroke="#84CC16" fill="#84CC16" fillOpacity={0.2} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltipBox unit="/100" />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="xl:col-span-7">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
            Baseline vs. Optimized KPI Comparison
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D6E2DD] dark:border-[#1F332D] text-[#5C756E] dark:text-[#86A097]">
                  <th className="py-2 text-left font-medium">KPI</th>
                  <th className="py-2 text-right font-medium">Baseline</th>
                  <th className="py-2 text-right font-medium">Optimized</th>
                  <th className="py-2 text-right font-medium">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28] font-mono tabular-nums">
                <tr>
                  <td className="py-2.5 font-sans font-medium">Power Usage Effectiveness (PUE)</td>
                  <td className="py-2.5 text-right">{snapshot.energy.pue.toFixed(3)}</td>
                  <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">{opt ? opt.energy.pue.toFixed(3) : '—'}</td>
                  <td className="py-2.5 text-right text-[#647D75] dark:text-[#7F9890]">≤ 1.25</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans font-medium">Water Usage Effectiveness (WUE)</td>
                  <td className="py-2.5 text-right">{snapshot.water.annualWUE.toFixed(3)} L/kWh</td>
                  <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">{opt ? `${opt.water.annualWUE.toFixed(3)} L/kWh` : '—'}</td>
                  <td className="py-2.5 text-right text-[#647D75] dark:text-[#7F9890]">≤ 0.45</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans font-medium">Heat Reuse Efficiency</td>
                  <td className="py-2.5 text-right">{snapshot.heatRecovery.usefulReusePct.toFixed(1)}%</td>
                  <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">{opt ? `${opt.heatRecovery.usefulReusePct.toFixed(1)}%` : '—'}</td>
                  <td className="py-2.5 text-right text-[#647D75] dark:text-[#7F9890]">≥ 25%</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans font-medium">Water Reuse Ratio</td>
                  <td className="py-2.5 text-right">{snapshot.water.waterReusePct.toFixed(1)}%</td>
                  <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">{opt ? `${opt.water.waterReusePct.toFixed(1)}%` : '—'}</td>
                  <td className="py-2.5 text-right text-[#647D75] dark:text-[#7F9890]">≥ 60%</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans font-medium">Renewable Contribution</td>
                  <td className="py-2.5 text-right">{snapshot.energy.renewableContributionPct.toFixed(1)}%</td>
                  <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">{opt ? `${opt.energy.renewableContributionPct.toFixed(1)}%` : '—'}</td>
                  <td className="py-2.5 text-right text-[#647D75] dark:text-[#7F9890]">≥ 50%</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans font-medium">Carbon Intensity (IT)</td>
                  <td className="py-2.5 text-right">{snapshot.carbon.carbonIntensityKgPerITKWh.toFixed(3)} kg/kWh</td>
                  <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">{opt ? `${opt.carbon.carbonIntensityKgPerITKWh.toFixed(3)} kg/kWh` : '—'}</td>
                  <td className="py-2.5 text-right text-[#647D75] dark:text-[#7F9890]">≤ 0.20</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel>
        <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
          Cited Reference Benchmarks &amp; Source Attribution
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D6E2DD] dark:border-[#1F332D] text-[#5C756E] dark:text-[#86A097]">
                <th className="py-2 text-left font-medium">Metric</th>
                <th className="py-2 text-left font-medium">Reference</th>
                <th className="py-2 text-left font-medium">Classification</th>
                <th className="py-2 text-left font-medium">Source &amp; Applicability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28]">
              {INDUSTRY_BENCHMARKS.map((b) => (
                <tr key={b.metric}>
                  <td className="py-2.5 font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">{b.metric}</td>
                  <td className="py-2.5 font-mono tabular-nums text-emerald-700 dark:text-lime-400 whitespace-nowrap">{b.referenceValue} {b.unit}</td>
                  <td className="py-2.5 text-[#4A615B] dark:text-[#96AEA6] whitespace-nowrap">{b.classification}</td>
                  <td className="py-2.5 text-[#526B64] dark:text-[#86A097]">
                    <span className="font-medium text-[#0F1F1B] dark:text-[#D5E4DE]">{b.source}</span> — {b.applicability}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
