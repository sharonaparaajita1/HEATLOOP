import { useState } from 'react';
import { FolderOpen, Search, Trash2 } from 'lucide-react';
import type { InfrastructureConfig, SavedSimulation } from '../../types/heatloop';
import { PageHeader, Panel, StatusText } from '../ui/Primitives';

export function HistoryView({
  history,
  onLoadConfig,
  onDeleteItem,
  onSaveCurrent,
}: {
  history: SavedSimulation[];
  onLoadConfig: (cfg: InfrastructureConfig, label: string) => void;
  onDeleteItem: (id: string) => void;
  onSaveCurrent: () => void;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'optimal' | 'feasible' | 'infeasible' | 'baseline_only'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const filtered = history.filter((item) => {
    const q = query.trim().toLowerCase();
    const matchText =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.scenarioLabel.toLowerCase().includes(q) ||
      item.notes.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || item.optimizationStatus === statusFilter;
    return matchText && matchStatus;
  });

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  const comparedItems = history.filter((h) => compareIds.includes(h.id));

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 16 · Persistent Archive"
        title="Simulation History"
        description="Search, filter, reopen, compare, or delete archived runs stored persistently in your browser (localStorage repository equivalent to SQLite)."
        actions={
          <button
            onClick={onSaveCurrent}
            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Archive Current Run
          </button>
        }
      />

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#7A948C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved simulations by name or scenario..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-white dark:bg-[#101B18] text-xs outline-none focus:border-emerald-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-white dark:bg-[#101B18] text-xs"
        >
          <option value="all">All statuses</option>
          <option value="optimal">Optimal</option>
          <option value="feasible">Feasible</option>
          <option value="infeasible">Infeasible</option>
          <option value="baseline_only">Baseline only</option>
        </select>
      </div>

      {/* Side-by-side comparison */}
      {comparedItems.length === 2 && (
        <Panel className="bg-[#ECF4F0] dark:bg-[#0D1A16]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Side-by-Side Comparison</h3>
            <button onClick={() => setCompareIds([])} className="text-xs underline cursor-pointer">
              Clear selection
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-[#C6D5CF] dark:border-[#243B34] font-sans text-[#526B64] dark:text-[#86A097]">
                  <th className="py-1.5 text-left">Metric</th>
                  <th className="py-1.5 text-right">{comparedItems[0].name}</th>
                  <th className="py-1.5 text-right">{comparedItems[1].name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE7E2] dark:divide-[#1D312B]">
                <tr><td className="py-1.5 font-sans">Electricity (kWh/d)</td><td className="text-right">{comparedItems[0].baselineKWhDay.toFixed(1)}</td><td className="text-right">{comparedItems[1].baselineKWhDay.toFixed(1)}</td></tr>
                <tr><td className="py-1.5 font-sans">Freshwater (L/d)</td><td className="text-right">{Math.round(comparedItems[0].baselineWaterLDay).toLocaleString()}</td><td className="text-right">{Math.round(comparedItems[1].baselineWaterLDay).toLocaleString()}</td></tr>
                <tr><td className="py-1.5 font-sans">Carbon (kg CO2e/d)</td><td className="text-right">{comparedItems[0].baselineCarbonKgDay.toFixed(1)}</td><td className="text-right">{comparedItems[1].baselineCarbonKgDay.toFixed(1)}</td></tr>
                <tr><td className="py-1.5 font-sans">PUE / WUE</td><td className="text-right">{comparedItems[0].pue.toFixed(2)} / {comparedItems[0].wue.toFixed(2)}</td><td className="text-right">{comparedItems[1].pue.toFixed(2)} / {comparedItems[1].wue.toFixed(2)}</td></tr>
                <tr><td className="py-1.5 font-sans">Sustainability Score</td><td className="text-right">{comparedItems[0].sustainabilityScore.toFixed(1)}</td><td className="text-right">{comparedItems[1].sustainabilityScore.toFixed(1)}</td></tr>
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel>
        {filtered.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold">No saved simulations found</p>
            <p className="text-xs text-[#5C756E] dark:text-[#86A097]">
              Save your current run or scenario from the top bar or Scenario Simulator to build an auditable archive.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28]">
            {filtered.map((item) => {
              const selected = compareIds.includes(item.id);
              return (
                <div key={item.id} className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] truncate">
                        {item.name}
                      </h3>
                      <StatusText
                        status={
                          item.optimizationStatus === 'optimal'
                            ? 'nominal'
                            : item.optimizationStatus === 'infeasible'
                              ? 'critical'
                              : 'info'
                        }
                        label={item.optimizationStatus.replace('_', ' ')}
                      />
                    </div>
                    <p className="text-[11px] text-[#5C756E] dark:text-[#86A097]">
                      {new Date(item.createdAt).toLocaleString()} · {item.scenarioLabel} · {item.notes}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 shrink-0">
                    <div className="font-mono tabular-nums text-xs text-right">
                      <span>{Math.round(item.baselineKWhDay).toLocaleString()} kWh</span>
                      <span className="mx-1.5 text-[#9AB0A8] dark:text-[#354E46]">·</span>
                      <span>PUE {item.pue.toFixed(2)}</span>
                      <span className="mx-1.5 text-[#9AB0A8] dark:text-[#354E46]">·</span>
                      <span className="text-emerald-700 dark:text-lime-400">Score {item.sustainabilityScore.toFixed(0)}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => toggleCompare(item.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer ${
                          selected
                            ? 'bg-emerald-600/15 border-emerald-600 text-emerald-800 dark:text-lime-300'
                            : 'border-[#C6D5CF] dark:border-[#243B34] hover:bg-[#ECF2F0] dark:hover:bg-[#162621]'
                        }`}
                      >
                        {selected ? 'Selected' : 'Compare'}
                      </button>
                      <button
                        onClick={() => onLoadConfig(item.config, item.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-[11px] font-medium hover:bg-[#ECF2F0] dark:hover:bg-[#162621] cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Reopen
                      </button>
                      {confirmDeleteId === item.id ? (
                        <button
                          onClick={() => {
                            onDeleteItem(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-1.5 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-[#5C756E] hover:text-rose-600 hover:border-rose-400 cursor-pointer"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}
