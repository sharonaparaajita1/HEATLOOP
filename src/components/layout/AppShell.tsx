import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  ClipboardCheck,
  Cpu,
  Droplets,
  FileText,
  Flame,
  History,
  Home,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  Network,
  RotateCcw,
  Save,
  Settings,
  SlidersHorizontal,
  Sun,
  Thermometer,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { DataSourceMode, NavSectionId } from '../../types/heatloop';

interface NavGroup {
  heading: string;
  items: Array<{
    id: NavSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Overview',
    items: [
      { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard },
      { id: 'landing', label: 'Platform Home', icon: Home },
    ],
  },
  {
    heading: 'Resource Engines',
    items: [
      { id: 'thermal', label: 'Thermal Intelligence', icon: Thermometer },
      { id: 'heat_recovery', label: 'Waste Heat Recovery', icon: Flame },
      { id: 'cooling', label: 'Adaptive Cooling', icon: Wind },
      { id: 'water', label: 'Circular Water', icon: Droplets },
      { id: 'energy', label: 'Energy Intelligence', icon: Zap },
      { id: 'carbon', label: 'Environmental Impact', icon: Leaf },
    ],
  },
  {
    heading: 'Optimization & Modeling',
    items: [
      { id: 'optimization', label: 'Whole-System Optimizer', icon: Cpu },
      { id: 'scenarios', label: 'Scenario Simulator', icon: SlidersHorizontal },
      { id: 'digital_twin', label: 'Digital Twin', icon: Network },
      { id: 'benchmarking', label: 'Benchmarking', icon: BarChart3 },
    ],
  },
  {
    heading: 'Operations & Records',
    items: [
      { id: 'audit', label: 'Infrastructure Audit', icon: ClipboardCheck },
      { id: 'monitoring', label: 'Live Monitoring', icon: Activity },
      { id: 'alerts', label: 'Alerts & Warnings', icon: Bell },
      { id: 'reports', label: 'Reports & Analytics', icon: FileText },
      { id: 'history', label: 'Simulation History', icon: History },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function HeatloopMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#059669" fillOpacity="0.16" />
      <path
        d="M16 6.5C10.753 6.5 6.5 10.753 6.5 16C6.5 18.68 7.609 21.1 9.394 22.825"
        stroke="#10B981"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M16 25.5C21.247 25.5 25.5 21.247 25.5 16C25.5 13.32 24.391 10.9 22.606 9.175"
        stroke="#0D9488"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M19.5 6.5L22.8 9.2L19.1 10.7" stroke="#84CC16" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.5 25.5L9.2 22.8L12.9 21.3" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="16" r="3" fill="#84CC16" />
    </svg>
  );
}

export function AppShell({
  activeSection,
  onNavigate,
  theme,
  onToggleTheme,
  dataSource,
  alertCount,
  onSaveSimulation,
  onResetDemo,
  children,
}: {
  activeSection: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  dataSource: DataSourceMode;
  alertCount: number;
  onSaveSimulation: () => void;
  onResetDemo: () => void;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeSection)?.label ?? 'Dashboard';

  const sourceLabel =
    dataSource === 'demo'
      ? 'Demo / Simulated Data'
      : dataSource === 'sensor'
        ? 'Manual Sensor Input'
        : 'User-Entered Configuration';

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 h-16 flex items-center justify-between border-b border-[#D6E2DD] dark:border-[#1B2D28] shrink-0">
        <button
          onClick={() => {
            onNavigate('landing');
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <HeatloopMark className="w-7 h-7 shrink-0" />
          <span className="font-display font-bold text-lg tracking-tight text-[#0F1F1B] dark:text-[#E7EFEA]">
            HEATLOOP
          </span>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#4A615B] dark:text-[#96AEA6] hover:bg-[#ECF3F0] dark:hover:bg-[#172823]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            <p className="px-2.5 mb-1.5 text-[11px] font-medium text-[#647D75] dark:text-[#6E887F]">
              {group.heading}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-emerald-600/12 dark:bg-emerald-500/15 text-emerald-800 dark:text-lime-300'
                        : 'text-[#3B524C] dark:text-[#9DB4AC] hover:bg-[#ECF2F0] dark:hover:bg-[#162621] hover:text-[#0F1F1B] dark:hover:text-[#E7EFEA]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0 opacity-80" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'alerts' && alertCount > 0 && (
                      <span className="font-mono tabular-nums text-[11px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                        {alertCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[#D6E2DD] dark:border-[#1B2D28] shrink-0 text-[11px] text-[#5C756E] dark:text-[#789189] space-y-1">
        <p className="font-medium text-[#2A403A] dark:text-[#B9CEC6]">Deterministic Non-AI Engine</p>
        <p className="leading-snug">Physics &amp; constrained optimization. Local browser persistence.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7F6] dark:bg-[#09110F] text-[#0F1F1B] dark:text-[#E7EFEA]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 bg-white dark:bg-[#0C1513] border-r border-[#D6E2DD] dark:border-[#1B2D28] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[85vw] bg-white dark:bg-[#0C1513] border-r border-[#D6E2DD] dark:border-[#1B2D28] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/90 dark:bg-[#09110F]/90 backdrop-blur border-b border-[#D6E2DD] dark:border-[#1B2D28] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#3B524C] dark:text-[#9DB4AC] hover:bg-[#ECF2F0] dark:hover:bg-[#162621]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-[#647D75] dark:text-[#7B948C] hidden sm:inline whitespace-nowrap">
                HEATLOOP
              </span>
              <span className="text-[#9AB0A8] dark:text-[#3A524A] hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] truncate">
                {currentLabel}
              </span>
              <span className="text-[#9AB0A8] dark:text-[#3A524A] hidden md:inline">·</span>
              <span className="text-xs text-[#5C756E] dark:text-[#7F9890] hidden md:inline whitespace-nowrap">
                {sourceLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onResetDemo}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#3B524C] dark:text-[#A9BFB7] border border-[#C6D5CF] dark:border-[#243B34] hover:bg-[#ECF2F0] dark:hover:bg-[#162621] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Reset configuration to default demo dataset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              onClick={onSaveSimulation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save Run</span>
              <span className="sm:hidden">Save</span>
            </button>
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-[#3B524C] dark:text-[#A9BFB7] hover:bg-[#ECF2F0] dark:hover:bg-[#162621] transition-colors shrink-0 cursor-pointer"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
