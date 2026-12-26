import { Download, FileSpreadsheet } from 'lucide-react';
import { generateAuditFindings } from '../../engine/systemModel';
import type { OptimizationResult, SystemSnapshot } from '../../types/heatloop';
import { exportSnapshotCSV, generatePDFReport } from '../../utils/exporters';
import { MetricCard, PageHeader, Panel, StatusText } from '../ui/Primitives';

export function AuditView({
  snapshot,
  optimization,
}: {
  snapshot: SystemSnapshot;
  optimization: OptimizationResult | null;
}) {
  const findings = generateAuditFindings(snapshot);
  const weakCount = findings.filter((f) => f.status === 'attention').length;
  const annualSavings = optimization ? optimization.savings.opExUSD * 365 : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 12 · Diagnostic Review"
        title="Infrastructure Sustainability Audit"
        description="Automated engineering audit across thermal, cooling, heat recovery, circular water, energy, and carbon boundaries—quantifying wastage and feasible optimization paths."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportSnapshotCSV(snapshot, 'yearly')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-xs font-medium hover:bg-[#ECF2F0] dark:hover:bg-[#162621] cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export Audit CSV
            </button>
            <button
              onClick={() => generatePDFReport(snapshot, optimization, 'yearly')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-lime-500 dark:hover:bg-lime-400 text-white dark:text-[#09110F] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF Report
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard label="Sustainability Score" value={snapshot.carbon.sustainabilityScore.toFixed(1)} unit="/ 100" tone="lime" />
        <MetricCard label="Resource Efficiency" value={snapshot.carbon.resourceEfficiencyScore.toFixed(1)} unit="/ 100" tone="teal" />
        <MetricCard label="Priority Action Domains" value={String(weakCount)} unit={`/ ${findings.length}`} tone={weakCount > 0 ? 'amber' : 'emerald'} />
        <MetricCard
          label="Optimization Upside"
          value={optimization ? `$${Math.round(annualSavings).toLocaleString()}` : 'Run solver'}
          unit={optimization ? '/yr' : ''}
          detail={optimization ? `${optimization.savings.carbonPct.toFixed(1)}% CO2e cut` : 'Pending run'}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {findings.map((f) => (
          <Panel key={f.domain} className="flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">{f.domain}</h3>
                  <p className="text-xs font-mono tabular-nums text-[#5C756E] dark:text-[#86A097] mt-0.5">
                    Quantified wastage: {f.wastageQuantified}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono tabular-nums text-lg font-bold text-[#0F1F1B] dark:text-[#E7EFEA]">
                    {f.score}
                  </p>
                  <StatusText
                    status={f.status === 'strong' ? 'nominal' : f.status === 'moderate' ? 'warning' : 'critical'}
                    label={f.status}
                  />
                </div>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#E3ECE8] dark:bg-[#1B2D28] overflow-hidden">
                <div
                  className={`h-full ${f.status === 'strong' ? 'bg-emerald-500' : f.status === 'moderate' ? 'bg-amber-500' : 'bg-rose-500'}`}
                  style={{ width: `${Math.min(100, Math.max(4, f.score))}%` }}
                />
              </div>
              <p className="text-xs text-[#3B524C] dark:text-[#A9BFB7] leading-relaxed">{f.opportunity}</p>
            </div>
            <p className="pt-2.5 border-t border-[#E3ECE8] dark:border-[#1B2D28] text-[11px] text-emerald-800 dark:text-emerald-300">
              Recommended action: {f.recommendedAction}
            </p>
          </Panel>
        ))}
      </div>
    </div>
  );
}
