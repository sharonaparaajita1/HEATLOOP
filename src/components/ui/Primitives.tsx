import React from 'react';
import { ArrowDown } from 'lucide-react';

export function Panel({
  children,
  className = '',
  padding = 'p-5',
}: {
  children: React.ReactNode;
  className?: string;
  padding?: string;
}) {
  return (
    <div
      className={`bg-white dark:bg-[#101B18] border border-[#D6E2DD] dark:border-[#1F332D] rounded-xl ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  kicker,
  actions,
}: {
  title: string;
  description: string;
  kicker?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D6E2DD] dark:border-[#1F332D]">
      <div className="min-w-0">
        {kicker && (
          <p className="text-xs font-medium text-emerald-700 dark:text-lime-400 tracking-wide mb-1">
            {kicker}
          </p>
        )}
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F1B] dark:text-[#E7EFEA]">
          {title}
        </h1>
        <p className="mt-1.5 text-sm text-[#4A615B] dark:text-[#96AEA6] max-w-3xl leading-relaxed">
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  unit,
  detail,
  tone = 'default',
}: {
  label: string;
  value: string;
  unit?: string;
  detail?: string;
  tone?: 'default' | 'emerald' | 'teal' | 'lime' | 'amber' | 'rose';
}) {
  const toneClass: Record<string, string> = {
    default: 'text-[#0F1F1B] dark:text-[#E7EFEA]',
    emerald: 'text-emerald-700 dark:text-emerald-400',
    teal: 'text-teal-700 dark:text-teal-400',
    lime: 'text-lime-700 dark:text-lime-400',
    amber: 'text-amber-700 dark:text-amber-400',
    rose: 'text-rose-700 dark:text-rose-400',
  };

  return (
    <div className="bg-white dark:bg-[#101B18] border border-[#D6E2DD] dark:border-[#1F332D] rounded-xl p-4 flex flex-col justify-between min-w-0">
      <p className="text-xs font-medium text-[#526B64] dark:text-[#8BA39B] truncate">{label}</p>
      <div className="mt-2 flex items-baseline gap-1.5 min-w-0">
        <span className={`font-mono tabular-nums text-2xl font-semibold tracking-tight truncate ${toneClass[tone]}`}>
          {value}
        </span>
        {unit && (
          <span className="font-mono text-xs text-[#647D75] dark:text-[#789189] shrink-0">
            {unit}
          </span>
        )}
      </div>
      {detail && (
        <p className="mt-1.5 text-xs text-[#5E766F] dark:text-[#7B948C] truncate font-mono tabular-nums">
          {detail}
        </p>
      )}
    </div>
  );
}

export function StatusText({
  status,
  label,
}: {
  status: 'nominal' | 'warning' | 'critical' | 'info';
  label: string;
}) {
  const styles: Record<string, { color: string; glyph: string }> = {
    nominal: { color: 'text-emerald-700 dark:text-emerald-400', glyph: '●' },
    warning: { color: 'text-amber-700 dark:text-amber-400', glyph: '▲' },
    critical: { color: 'text-rose-700 dark:text-rose-400', glyph: '■' },
    info: { color: 'text-teal-700 dark:text-teal-400', glyph: '◆' },
  };
  const s = styles[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${s.color}`}>
      <span aria-hidden="true" className="text-[10px]">{s.glyph}</span>
      <span>{label}</span>
    </span>
  );
}

export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  hint,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  hint?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#2A403A] dark:text-[#C8DBD4] truncate">
          {label}
        </label>
        <span className="font-mono tabular-nums text-xs font-semibold text-emerald-700 dark:text-lime-400 whitespace-nowrap shrink-0">
          {Number.isInteger(step) ? Math.round(value) : value.toFixed(step < 0.1 ? 2 : 1)}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        type="range"
        className="hl-slider w-full"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <p className="text-[11px] text-[#647D75] dark:text-[#748D85]">{hint}</p>}
    </div>
  );
}

export function NumberField({
  label,
  value,
  min = 0,
  max,
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-[#2A403A] dark:text-[#C8DBD4] block">
        {label}
      </label>
      <div className="flex items-center rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-[#F7FAF9] dark:bg-[#0B1412] focus-within:border-emerald-600 dark:focus-within:border-lime-400 transition-colors">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isFinite(parsed)) return;
            const bounded = max !== undefined ? Math.min(max, Math.max(min, parsed)) : Math.max(min, parsed);
            onChange(bounded);
          }}
          className="w-full bg-transparent px-3 py-1.5 text-sm font-mono tabular-nums text-[#0F1F1B] dark:text-[#E7EFEA] outline-none"
        />
        {unit && (
          <span className="pr-3 text-xs font-mono text-[#647D75] dark:text-[#7A948B] whitespace-nowrap">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

export function EquationBlock({
  title,
  formula,
  note,
}: {
  title: string;
  formula: string;
  note?: string;
}) {
  return (
    <div className="py-2.5 border-b border-[#E3ECE8] dark:border-[#1B2D28] last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
        <span className="text-xs font-medium text-[#354E47] dark:text-[#B4C9C2]">{title}</span>
        <code className="font-mono text-xs text-emerald-800 dark:text-emerald-300 bg-[#ECF3F0] dark:bg-[#142420] px-2.5 py-1 rounded-md">
          {formula}
        </code>
      </div>
      {note && <p className="mt-1 text-[11px] text-[#647D75] dark:text-[#789189]">{note}</p>}
    </div>
  );
}

export function FlowDiagram({
  steps,
  accent = 'emerald',
}: {
  steps: Array<{ stage: string; value: string; note: string }>;
  accent?: 'emerald' | 'teal' | 'amber' | 'sky';
}) {
  const accentText: Record<string, string> = {
    emerald: 'text-emerald-700 dark:text-emerald-400',
    teal: 'text-teal-700 dark:text-teal-400',
    amber: 'text-amber-700 dark:text-amber-400',
    sky: 'text-sky-700 dark:text-sky-400',
  };

  return (
    <div className="flex flex-col gap-1.5">
      {steps.map((s, idx) => (
        <React.Fragment key={s.stage}>
          <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-[#F4F8F6] dark:bg-[#0B1513] border border-[#DCE7E2] dark:border-[#1D312B]">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">{s.stage}</p>
              <p className="text-[11px] text-[#5C756E] dark:text-[#7F9890] truncate">{s.note}</p>
            </div>
            <span className={`font-mono tabular-nums text-sm font-semibold whitespace-nowrap shrink-0 ${accentText[accent]}`}>
              {s.value}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div className="flex justify-center">
              <ArrowDown className="w-3.5 h-3.5 text-[#7A948C] dark:text-[#4D6960]" />
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export function ChartTooltipBox({
  active,
  payload,
  label,
  unit = '',
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  unit?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-white/95 dark:bg-[#0C1614]/95 px-3 py-2 text-xs shadow-sm">
      {label && <p className="font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-1">{label}</p>}
      <div className="space-y-0.5">
        {payload.map((item, i) => (
          <div key={i} className="flex items-center justify-between gap-4 font-mono tabular-nums">
            <span className="text-[#4A615B] dark:text-[#9AB2AA] flex items-center gap-1.5">
              <span
                className="inline-block w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: item.color || '#10b981' }}
              />
              {item.name}
            </span>
            <span className="font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              {typeof item.value === 'number' ? item.value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : item.value}
              {unit ? ` ${unit}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
