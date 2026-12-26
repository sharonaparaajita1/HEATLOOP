import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import type { OptimizationResult, ReportingPeriod, SystemSnapshot } from '../../types/heatloop';
import {
  exportConfigTemplateCSV,
  exportHourlyCSV,
  exportSnapshotCSV,
  generatePDFReport,
} from '../../utils/exporters';
import { getPeriodLabel, getPeriodMultiplier } from '../../engine/systemModel';
import { PageHeader, Panel } from '../ui/Primitives';

export function ReportsView({
  snapshot,
  optimization,
}: {
  snapshot: SystemSnapshot;
  optimization: OptimizationResult | null;
}) {
  const [period, setPeriod] = useState<ReportingPeriod>('monthly');
  const mult = getPeriodMultiplier(period);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 15 · Documentation & Exports"
        title="Reports & Analytics"
        description="Generate structured engineering PDF reports and reproducible CSV datasets across daily, weekly, monthly, or annual reporting periods."
        actions={
          <div className="inline-flex p-1 rounded-lg bg-[#E6EFEA] dark:bg-[#13211D] border border-[#D0DDD8] dark:border-[#1F332D]">
            {(['daily', 'weekly', 'monthly', 'yearly'] as ReportingPeriod[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                  period === p ? 'bg-white dark:bg-[#09110F] text-emerald-800 dark:text-lime-400 font-semibold' : ''
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Panel className="flex flex-col justify-between gap-4">
          <div>
            <FileText className="w-5 h-5 text-emerald-700 dark:text-lime-400 mb-2" />
            <h3 className="text-sm font-semibold">Full Engineering PDF</h3>
            <p className="text-xs text-[#5C756E] dark:text-[#86A097] mt-1">
              Includes configuration, thermal, heat recovery, cooling, water balance, energy, carbon, optimization deltas, and assumptions.
            </p>
          </div>
          <button
            onClick={() => generatePDFReport(snapshot, optimization, period)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF ({period})
          </button>
        </Panel>

        <Panel className="flex flex-col justify-between gap-4">
          <div>
            <FileSpreadsheet className="w-5 h-5 text-teal-700 dark:text-teal-400 mb-2" />
            <h3 className="text-sm font-semibold">Summary Metrics CSV</h3>
            <p className="text-xs text-[#5C756E] dark:text-[#86A097] mt-1">
              All calculated KPIs scaled cleanly to the selected {getPeriodLabel(period)} reporting window.
            </p>
          </div>
          <button
            onClick={() => exportSnapshotCSV(snapshot, period)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] hover:bg-[#ECF2F0] dark:hover:bg-[#162621] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Metrics CSV
          </button>
        </Panel>

        <Panel className="flex flex-col justify-between gap-4">
          <div>
            <FileSpreadsheet className="w-5 h-5 text-teal-700 dark:text-teal-400 mb-2" />
            <h3 className="text-sm font-semibold">24-Hour Profile CSV</h3>
            <p className="text-xs text-[#5C756E] dark:text-[#86A097] mt-1">
              Hourly deterministic IT, cooling, pump, aux, solar, grid, heat generation, and reused heat series.
            </p>
          </div>
          <button
            onClick={() => exportHourlyCSV(snapshot)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] hover:bg-[#ECF2F0] dark:hover:bg-[#162621] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Hourly CSV
          </button>
        </Panel>

        <Panel className="flex flex-col justify-between gap-4">
          <div>
            <FileSpreadsheet className="w-5 h-5 text-teal-700 dark:text-teal-400 mb-2" />
            <h3 className="text-sm font-semibold">Configuration Template</h3>
            <p className="text-xs text-[#5C756E] dark:text-[#86A097] mt-1">
              Export your active facility parameters as a clean CSV that can be edited externally and re-imported in Settings.
            </p>
          </div>
          <button
            onClick={() => exportConfigTemplateCSV(snapshot.config)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] hover:bg-[#ECF2F0] dark:hover:bg-[#162621] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Config CSV
          </button>
        </Panel>
      </div>

      {/* Preview Table */}
      <Panel>
        <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
          Report Preview ({getPeriodLabel(period)})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D6E2DD] dark:border-[#1F332D] text-[#5C756E] dark:text-[#86A097]">
                <th className="py-2 text-left font-medium">Resource Domain</th>
                <th className="py-2 text-right font-medium">Baseline Value</th>
                <th className="py-2 text-right font-medium">Optimized Value</th>
                <th className="py-2 text-left pl-4 font-medium">Boundary / Assumption</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28] font-mono tabular-nums">
              <tr>
                <td className="py-2.5 font-sans font-medium">Total Electricity (kWh)</td>
                <td className="py-2.5 text-right">{Math.round(snapshot.energy.totalKWhDay * mult).toLocaleString()}</td>
                <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">
                  {optimization ? Math.round(optimization.optimizedSnapshot.energy.totalKWhDay * mult).toLocaleString() : '—'}
                </td>
                <td className="py-2.5 pl-4 font-sans text-[#5C756E] dark:text-[#86A097]">Includes IT + cooling + pump + auxiliary loads</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans font-medium">Reused Waste Heat (kWh_th)</td>
                <td className="py-2.5 text-right">{Math.round(snapshot.heatRecovery.reusedKWhDay * mult).toLocaleString()}</td>
                <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">
                  {optimization ? Math.round(optimization.optimizedSnapshot.heatRecovery.reusedKWhDay * mult).toLocaleString() : '—'}
                </td>
                <td className="py-2.5 pl-4 font-sans text-[#5C756E] dark:text-[#86A097]">Capped by temperature grade, HEX eff., capacity &amp; demand</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans font-medium">Net Freshwater Top-Up (L)</td>
                <td className="py-2.5 text-right">{Math.round(snapshot.water.netFreshwaterConsumptionLPerDay * mult).toLocaleString()}</td>
                <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">
                  {optimization ? Math.round(optimization.optimizedSnapshot.water.netFreshwaterConsumptionLPerDay * mult).toLocaleString() : '—'}
                </td>
                <td className="py-2.5 pl-4 font-sans text-[#5C756E] dark:text-[#86A097]">Strict mass balance residual &lt; 0.01 L/day</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans font-medium">Net Carbon Emissions (kg CO2e)</td>
                <td className="py-2.5 text-right">{(snapshot.carbon.netOperationalEmissionsKgDay * mult).toFixed(1)}</td>
                <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">
                  {optimization ? (optimization.optimizedSnapshot.carbon.netOperationalEmissionsKgDay * mult).toFixed(1) : '—'}
                </td>
                <td className="py-2.5 pl-4 font-sans text-[#5C756E] dark:text-[#86A097]">{snapshot.config.creditAvoidedHeatInNetCarbon ? 'Includes displaced external boiler credit' : 'Conservative Scope 2 only'}</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans font-medium">Estimated OpEx (USD)</td>
                <td className="py-2.5 text-right">${(snapshot.energy.totalOpExDayUSD * mult).toFixed(2)}</td>
                <td className="py-2.5 text-right text-emerald-700 dark:text-lime-400">
                  {optimization ? `$${(optimization.optimizedSnapshot.energy.totalOpExDayUSD * mult).toFixed(2)}` : '—'}
                </td>
                <td className="py-2.5 pl-4 font-sans text-[#5C756E] dark:text-[#86A097]">Grid electricity + freshwater intake tariffs</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
