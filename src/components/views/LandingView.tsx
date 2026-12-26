import { ArrowRight, CheckCircle2, Droplets, Flame, Layers, ShieldCheck, SlidersHorizontal, Zap } from 'lucide-react';
import type { NavSectionId, SystemSnapshot } from '../../types/heatloop';

export function LandingView({
  snapshot,
  onNavigate,
  onRunQuickOptimize,
}: {
  snapshot: SystemSnapshot;
  onNavigate: (id: NavSectionId) => void;
  onRunQuickOptimize: () => void;
}) {
  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D6E2DD] dark:border-[#1F332D] bg-[#09110F] min-h-[460px] flex items-end">
        <img
          src="/src/assets/images/hero_datacenter_facility_1798264132668.jpg"
          alt="Modern sustainable AI data center with rooftop solar array and thermal recovery annex"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#070D0B] via-[#070D0B]/70 to-[#070D0B]/20"
          aria-hidden="true"
        />
        <div className="relative z-10 w-full p-6 sm:p-10 lg:p-14 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium tracking-wide text-lime-400">
              Non-AI Engineering Platform · Deterministic Optimization
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.1]">
              Circular Heat &amp; Water Resource Optimization for Sustainable Infrastructure
            </h1>
            <p className="text-sm sm:text-base text-[#C4D6CE] leading-relaxed max-w-xl">
              HEATLOOP couples thermal physics, waste heat recovery, adaptive cooling, closed-loop
              water mass balance, and constrained multi-objective optimization into one transparent,
              reproducible command platform—without black-box machine learning.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onNavigate('overview')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Command Center
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onRunQuickOptimize}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/25 bg-white/10 hover:bg-white/18 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Run System Optimizer
              </button>
            </div>
          </div>

          {/* Live Calculated Reference Strip */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-4 border-t lg:border-t-0 lg:border-l border-white/15 pt-5 lg:pt-0 lg:pl-8 shrink-0">
            <div>
              <p className="text-[11px] text-[#9BB3A9]">Current PUE</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-white">
                {snapshot.energy.pue.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#9BB3A9]">Water Reuse</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-teal-300">
                {snapshot.water.waterReusePct.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#9BB3A9]">Heat Reused</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-lime-300">
                {snapshot.heatRecovery.usefulReusePct.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#9BB3A9]">Daily Carbon</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-white">
                {Math.round(snapshot.carbon.netOperationalEmissionsKgDay).toLocaleString()}
                <span className="text-xs font-normal text-[#9BB3A9] ml-1">kg</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Subsystems with Generated Engineering Photography */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="rounded-xl overflow-hidden border border-[#D6E2DD] dark:border-[#1F332D] bg-white dark:bg-[#101B18] flex flex-col">
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#10201C]">
            <img
              src="/src/assets/images/cooling_liquid_rack_1798264134236.jpg"
              alt="Direct-to-chip liquid cooling manifold inside an enterprise server rack"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Thermal &amp; Cooling Modeling
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#0F1F1B] dark:text-[#E7EFEA]">
                Adaptive Cooling &amp; Rack Thermal Physics
              </h2>
              <p className="mt-2 text-sm text-[#4A615B] dark:text-[#96AEA6] leading-relaxed">
                Evaluate conventional air, hybrid rear-door, direct-to-chip liquid, and single-phase
                immersion cooling using ambient COP derating, Q = m·Cp·ΔT flow calculations, and
                deterministic rack-level hotspot mapping without double-counting GPU power.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('thermal')}
                className="text-xs font-semibold text-emerald-700 dark:text-lime-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Thermal Intelligence <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-[#B3C7BF] dark:text-[#2D473F]">·</span>
              <button
                onClick={() => onNavigate('cooling')}
                className="text-xs font-semibold text-emerald-700 dark:text-lime-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Cooling Optimizer <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-xl overflow-hidden border border-[#D6E2DD] dark:border-[#1F332D] bg-white dark:bg-[#101B18] flex flex-col">
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#10201C]">
            <img
              src="/src/assets/images/heat_exchanger_system_1798264133557.jpg"
              alt="Stainless steel plate heat exchanger and circular water treatment piping skid"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Heat &amp; Water Circularity
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#0F1F1B] dark:text-[#E7EFEA]">
                Mass-Balanced Water Reuse &amp; Heat Recovery
              </h2>
              <p className="mt-2 text-sm text-[#4A615B] dark:text-[#96AEA6] leading-relaxed">
                Track every litre from cooling demand through evaporation, leakage, filtration, and
                reclaimed top-up with zero double-counting. Capture grade-adjusted waste heat capped
                by heat exchanger effectiveness, system capacity, and real external demand.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('heat_recovery')}
                className="text-xs font-semibold text-emerald-700 dark:text-lime-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Waste Heat Recovery <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-[#B3C7BF] dark:text-[#2D473F]">·</span>
              <button
                onClick={() => onNavigate('water')}
                className="text-xs font-semibold text-emerald-700 dark:text-lime-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Circular Water Loop <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Matrix */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0F1F1B] dark:text-[#E7EFEA]">
              Six Interconnected Resource Engines &amp; Control Modules
            </h2>
            <p className="text-sm text-[#4A615B] dark:text-[#96AEA6]">
              Every parameter update recalculates dependent thermal, water, energy, carbon, and optimization outputs instantly.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: Flame, title: 'Whole-System Optimization', desc: 'Constrained multi-objective solver evaluating all cooling tech options, Pareto frontiers, and variable deltas.', target: 'optimization' as NavSectionId },
            { icon: SlidersHorizontal, title: 'What-If Scenario Lab', desc: '8 ready-made stress tests (heatwave, water shortage, high compute, circular max) without mutating baseline.', target: 'scenarios' as NavSectionId },
            { icon: Layers, title: 'Interactive 2D Digital Twin', desc: 'Click server racks, CDUs, heat exchangers, treatment tanks, solar arrays, and pipes to inspect telemetry.', target: 'digital_twin' as NavSectionId },
            { icon: Droplets, title: 'Strict Water Mass Balance', desc: 'Zero residual conservation enforcement across evaporation, leakage, treatment loss, and raw make-up.', target: 'water' as NavSectionId },
            { icon: Zap, title: 'Energy & Emissions Boundaries', desc: 'On-site solar and PPA green power separated transparently from Scope 2 grid and avoided boiler offsets.', target: 'carbon' as NavSectionId },
            { icon: ShieldCheck, title: 'Audit, CSV & PDF Reporting', desc: 'Generate multi-section downloadable PDF reports, CSV imports/exports, alerts, and saved run history.', target: 'reports' as NavSectionId },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                onClick={() => onNavigate(item.target)}
                className="text-left p-5 rounded-xl border border-[#D6E2DD] dark:border-[#1F332D] bg-white dark:bg-[#101B18] hover:border-emerald-600/60 dark:hover:border-emerald-500/60 transition-colors cursor-pointer group"
              >
                <Icon className="w-5 h-5 text-emerald-700 dark:text-lime-400 mb-3" />
                <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] group-hover:text-emerald-700 dark:group-hover:text-lime-300 transition-colors">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-[#526B64] dark:text-[#8BA39B] leading-relaxed">
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Non-AI Verification Statement */}
      <section className="rounded-xl border border-[#D6E2DD] dark:border-[#1F332D] bg-[#ECF3F0] dark:bg-[#0E1916] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-emerald-800 dark:text-lime-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Strict Non-AI Engineering Architecture
          </p>
          <p className="text-sm text-[#2A403A] dark:text-[#B9CEC6] max-w-3xl">
            No LLM calls, chatbots, or fabricated AI recommendations. Every number is computed deterministically in TypeScript using engineering equations and validated constraints. Demo and simulated inputs are clearly labeled throughout.
          </p>
        </div>
        <button
          onClick={() => onNavigate('benchmarking')}
          className="px-4 py-2 rounded-lg border border-emerald-700/40 dark:border-emerald-500/40 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-600/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          View Standards &amp; Methodology
        </button>
      </section>
    </div>
  );
}
