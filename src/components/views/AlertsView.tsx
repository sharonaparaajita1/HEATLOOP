import { DEFAULT_THRESHOLDS } from '../../data/demoData';
import type { AlertThresholds, SystemSnapshot } from '../../types/heatloop';
import { PageHeader, Panel, SliderField, StatusText } from '../ui/Primitives';

export function AlertsView({
  snapshot,
  thresholds,
  onChangeThresholds,
}: {
  snapshot: SystemSnapshot;
  thresholds: AlertThresholds;
  onChangeThresholds: (t: AlertThresholds) => void;
}) {
  const { alerts } = snapshot;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 14 · Rule-Based Monitoring"
        title="Alerts & Warning System"
        description="Deterministic threshold rules continuously evaluate temperature limits, cooling capacity reserve, water balance losses, PUE, and heat recovery efficiency."
        actions={
          <button
            onClick={() => onChangeThresholds(DEFAULT_THRESHOLDS)}
            className="px-3.5 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-xs font-medium hover:bg-[#ECF2F0] dark:hover:bg-[#162621] cursor-pointer"
          >
            Reset Thresholds
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
            Alert Rule Thresholds
          </h2>
          <SliderField label="Warning Rack Temp" value={thresholds.maxServerTempC} min={24} max={44} step={0.5} unit="°C" onChange={(v) => onChangeThresholds({ ...thresholds, maxServerTempC: v })} />
          <SliderField label="Min Cooling Reserve" value={thresholds.minCoolingMarginPct} min={0} max={40} unit="%" onChange={(v) => onChangeThresholds({ ...thresholds, minCoolingMarginPct: v })} />
          <SliderField label="Max Allowable PUE" value={thresholds.maxPUE} min={1.1} max={2.2} step={0.05} onChange={(v) => onChangeThresholds({ ...thresholds, maxPUE: v })} />
          <SliderField label="Max Water Loss Ratio" value={thresholds.maxWaterLossPct} min={5} max={50} unit="%" onChange={(v) => onChangeThresholds({ ...thresholds, maxWaterLossPct: v })} />
          <SliderField label="Min Water Reuse Ratio" value={thresholds.minWaterReusePct} min={10} max={90} unit="%" onChange={(v) => onChangeThresholds({ ...thresholds, minWaterReusePct: v })} />
          <SliderField label="Min Heat Reuse Ratio" value={thresholds.minHeatRecoveryPct} min={5} max={75} unit="%" onChange={(v) => onChangeThresholds({ ...thresholds, minHeatRecoveryPct: v })} />
          <SliderField label="Max Daily Freshwater" value={thresholds.maxDailyFreshwaterL} min={300} max={10000} step={100} unit="L/d" onChange={(v) => onChangeThresholds({ ...thresholds, maxDailyFreshwaterL: v })} />
        </Panel>

        <Panel className="xl:col-span-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              Active Alerts ({alerts.length})
            </h2>
            <StatusText
              status={alerts.some((a) => a.severity === 'critical') ? 'critical' : alerts.length > 0 ? 'warning' : 'nominal'}
              label={alerts.length === 0 ? 'All Clear' : `${alerts.length} triggered`}
            />
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-[#5C756E] dark:text-[#86A097] py-12 text-center">
              Zero active rule violations under the current thresholds and infrastructure configuration.
            </p>
          ) : (
            <div className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28]">
              {alerts.map((a) => (
                <div key={a.id} className="py-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
                      {a.title}
                    </h3>
                    <StatusText
                      status={a.severity === 'critical' ? 'critical' : a.severity === 'warning' ? 'warning' : 'info'}
                      label={a.severity.toUpperCase()}
                    />
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] font-mono tabular-nums text-[#526B64] dark:text-[#86A097]">
                    <span>Measured: {a.measurement}</span>
                    <span>·</span>
                    <span>Threshold: {a.threshold}</span>
                    <span>·</span>
                    <span>{a.timestamp}</span>
                    <span>·</span>
                    <span className="capitalize font-sans">{a.category.replace('_', ' ')}</span>
                  </div>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Corrective action: {a.action}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
