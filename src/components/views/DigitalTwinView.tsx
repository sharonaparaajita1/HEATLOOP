import { useState } from 'react';
import type { SystemSnapshot } from '../../types/heatloop';
import { PageHeader, Panel, StatusText } from '../ui/Primitives';

interface TwinNode {
  id: string;
  label: string;
  type: string;
  status: 'nominal' | 'warning' | 'critical';
  energy: string;
  temp: string;
  utilization: string;
  efficiency: string;
  notes: string;
}

export function DigitalTwinView({ snapshot }: { snapshot: SystemSnapshot }) {
  const { config, thermal, heatRecovery, cooling, water, energy } = snapshot;

  const nodes: Record<string, TwinNode> = {
    solar: {
      id: 'solar',
      label: 'Rooftop Solar PV Array',
      type: 'Renewable Generation',
      status: energy.solarDeliveredKW > 0 ? 'nominal' : 'warning',
      energy: `${energy.solarDeliveredKW.toFixed(1)} kW delivered`,
      temp: `${config.ambientTempC.toFixed(1)} °C ambient`,
      utilization: `${energy.renewableContributionPct.toFixed(1)}% facility renewables`,
      efficiency: '19.8% nominal PV factor',
      notes: 'Directly displaces grid electricity upstream before Scope 2 carbon accounting.',
    },
    grid: {
      id: 'grid',
      label: 'Utility Grid Substation',
      type: 'Power Distribution',
      status: energy.pue <= 1.55 ? 'nominal' : 'warning',
      energy: `${energy.nonRenewableGridKW.toFixed(1)} kW non-renewable`,
      temp: '32.0 °C transformer nominal',
      utilization: `PUE ${energy.pue.toFixed(2)}`,
      efficiency: `${(100 - config.auxiliaryPowerFractionPct).toFixed(1)}% PDU/UPS path`,
      notes: `Grid emission factor: ${config.gridCarbonIntensityKgPerKWh} kg CO2e/kWh.`,
    },
    racks: {
      id: 'racks',
      label: 'Compute Hall & GPU Racks',
      type: `${config.rackCount} Racks · ${config.serverCount} Servers`,
      status:
        thermal.estimatedPeakJunctionTempC >= config.maxOperatingTempC
          ? 'critical'
          : thermal.hotspotCount > 0
            ? 'warning'
            : 'nominal',
      energy: `${thermal.totalITPowerKW.toFixed(1)} kW IT draw`,
      temp: `${thermal.estimatedPeakJunctionTempC.toFixed(1)} °C peak hotspot`,
      utilization: `CPU ${config.cpuUtilizationPct}% · GPU ${config.gpuUtilizationPct}%`,
      efficiency: `${thermal.thermalEfficiencyPct.toFixed(1)}% thermal eff.`,
      notes: `${thermal.heatGeneratedKW.toFixed(1)} kW_th rejected continuously into cooling loop.`,
    },
    cooling: {
      id: 'cooling',
      label: cooling.selected.label,
      type: 'Primary Cooling Plant',
      status: !cooling.allCompliant ? 'critical' : thermal.coolingMarginPct < 15 ? 'warning' : 'nominal',
      energy: `${cooling.selected.totalCoolingPowerKW.toFixed(1)} kW (cooling + pump)`,
      temp: `ΔT ${thermal.tempDeltaC.toFixed(1)} °C`,
      utilization: `${((thermal.requiredCoolingCapacityKW / Math.max(1, config.coolingSystemCapacityKW)) * 100).toFixed(1)}% of ${config.coolingSystemCapacityKW} kW`,
      efficiency: `COP ${cooling.selected.cop.toFixed(2)}`,
      notes: cooling.selected.infrastructureNote,
    },
    hex: {
      id: 'hex',
      label: 'Plate Heat Exchanger',
      type: 'Thermal Capture & Transfer',
      status: heatRecovery.usefulReusePct >= 30 ? 'nominal' : 'warning',
      energy: `${heatRecovery.recoveredThermalPowerKW.toFixed(1)} kW_th captured`,
      temp: `${config.outletTempC.toFixed(1)} °C primary return`,
      utilization: `${((heatRecovery.recoveredThermalPowerKW / Math.max(1, config.recoveryCapacityKW)) * 100).toFixed(1)}% of ${config.recoveryCapacityKW} kW cap`,
      efficiency: `HEX ${config.heatExchangerEffectivenessPct}% · Grade ${(heatRecovery.temperatureGradeFactor * 100).toFixed(0)}%`,
      notes: `${heatRecovery.totalLossesKW.toFixed(1)} kW_th total capture/HEX/demand losses.`,
    },
    storage: {
      id: 'storage',
      label: 'Thermal Storage & Reuse Loop',
      type: 'External Thermal Off-Take',
      status: heatRecovery.reusableThermalPowerKW > 0 ? 'nominal' : 'warning',
      energy: `${heatRecovery.reusableThermalPowerKW.toFixed(1)} kW_th useful output`,
      temp: `${Math.max(32, config.outletTempC - 4).toFixed(1)} °C supply`,
      utilization: `${Math.round(heatRecovery.storageBufferedKWhDay)} / ${config.thermalStorageCapacityKWh} kWh buffered`,
      efficiency: `${heatRecovery.usefulReusePct.toFixed(1)}% overall reuse`,
      notes: `Annual value ~$${Math.round(heatRecovery.annualFinancialBenefitUSD).toLocaleString()}/yr displacing external fuel.`,
    },
    water: {
      id: 'water',
      label: 'Circular Water Treatment Skid',
      type: 'Closed-Loop Reclamation',
      status: water.waterShortageActive ? 'critical' : water.waterReusePct < 50 ? 'warning' : 'nominal',
      energy: `${Math.round(water.treatedInputLPerDay).toLocaleString()} L/d treated`,
      temp: '21.5 °C loop baseline',
      utilization: `${((water.treatedInputLPerDay / Math.max(1, config.waterTreatmentCapacityLPerDay)) * 100).toFixed(1)}% plant load`,
      efficiency: `${water.waterReusePct.toFixed(1)}% water reuse ratio`,
      notes: `Mass-balance residual ${water.massBalanceResidualL.toFixed(4)} L/d. Raw top-up: ${Math.round(water.freshwaterTopUpLPerDay).toLocaleString()} L/d.`,
    },
  };

  const [selectedId, setSelectedId] = useState<string>('racks');
  const selected = nodes[selectedId];

  const strokeFor = (s: 'nominal' | 'warning' | 'critical') =>
    s === 'critical' ? '#E11D48' : s === 'warning' ? '#F59E0B' : '#10B981';

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 10 · Live Schematic"
        title="Interactive 2D Digital Twin"
        description="Dynamic systems schematic synchronized directly with your active simulation state. Click any infrastructure subsystem to inspect live calculated telemetry."
      />

      <div className="flex flex-wrap items-center gap-4 text-xs px-4 py-2.5 rounded-xl bg-white dark:bg-[#101B18] border border-[#D6E2DD] dark:border-[#1F332D]">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs bg-emerald-500 inline-block" /> Normal</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs bg-amber-500 inline-block" /> Warning</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs bg-rose-500 inline-block" /> Critical</span>
        <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-sky-500 inline-block" /> Water Circulation</span>
        <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-orange-500 inline-block" /> Thermal Heat Flow</span>
        <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-lime-500 inline-block" /> Electrical Power</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <Panel className="xl:col-span-8 p-4 overflow-x-auto">
          <svg
            viewBox="0 0 860 440"
            className="w-full min-w-[680px] h-auto select-none"
            role="img"
            aria-label="Interactive 2D Digital Twin schematic of HEATLOOP sustainable data center"
          >
            {/* Background engineering grid */}
            <defs>
              <pattern id="hl-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(120,145,137,0.12)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="860" height="440" fill="url(#hl-grid)" rx="10" />

            {/* Connection pipes */}
            {/* Power lines (lime) */}
            <path d="M 185 78 L 285 78 L 285 168" fill="none" stroke="#84CC16" strokeWidth="2.5" strokeDasharray="6 3" />
            <path d="M 185 170 L 245 170" fill="none" stroke="#84CC16" strokeWidth="2.5" />
            {/* Heat lines (orange) */}
            <path d="M 415 215 L 490 215 L 490 130 L 545 130" fill="none" stroke="#F97316" strokeWidth="3.2" />
            <path d="M 695 130 L 735 130 L 735 205" fill="none" stroke="#F97316" strokeWidth="3.2" />
            {/* Water lines (sky blue) */}
            <path d="M 330 272 L 330 330 L 420 330" fill="none" stroke="#0EA5E9" strokeWidth="3" />
            <path d="M 595 330 L 660 330 L 660 272" fill="none" stroke="#0EA5E9" strokeWidth="3" />
            <path d="M 620 175 L 620 205 L 595 205 L 595 300" fill="none" stroke="#0EA5E9" strokeWidth="2.2" strokeDasharray="5 3" />
            {/* Cooling link to racks */}
            <path d="M 330 272 L 330 245" fill="none" stroke="#0EA5E9" strokeWidth="3" />

            {/* Solar Node */}
            <g onClick={() => setSelectedId('solar')} className="cursor-pointer">
              <rect x="35" y="42" width="150" height="72" rx="10" fill={selectedId === 'solar' ? 'rgba(132,204,22,0.18)' : 'rgba(16,27,24,0.88)'} stroke={strokeFor(nodes.solar.status)} strokeWidth={selectedId === 'solar' ? 2.5 : 1.5} />
              <text x="50" y="68" fill="#E7EFEA" fontSize="12" fontWeight="600">Solar PV Array</text>
              <text x="50" y="88" fill="#A3E635" fontSize="13" fontFamily="JetBrains Mono">{energy.solarDeliveredKW.toFixed(1)} kW</text>
              <text x="50" y="103" fill="#8BA39B" fontSize="10">On-site offset</text>
            </g>

            {/* Grid Node */}
            <g onClick={() => setSelectedId('grid')} className="cursor-pointer">
              <rect x="35" y="136" width="150" height="72" rx="10" fill={selectedId === 'grid' ? 'rgba(16,185,129,0.2)' : 'rgba(16,27,24,0.88)'} stroke={strokeFor(nodes.grid.status)} strokeWidth={selectedId === 'grid' ? 2.5 : 1.5} />
              <text x="50" y="162" fill="#E7EFEA" fontSize="12" fontWeight="600">Utility Grid Feed</text>
              <text x="50" y="182" fill="#5EEAD4" fontSize="13" fontFamily="JetBrains Mono">{energy.nonRenewableGridKW.toFixed(1)} kW</text>
              <text x="50" y="197" fill="#8BA39B" fontSize="10">PUE {energy.pue.toFixed(2)}</text>
            </g>

            {/* Server Racks Node */}
            <g onClick={() => setSelectedId('racks')} className="cursor-pointer">
              <rect x="245" y="136" width="170" height="114" rx="12" fill={selectedId === 'racks' ? 'rgba(16,185,129,0.22)' : 'rgba(16,27,24,0.92)'} stroke={strokeFor(nodes.racks.status)} strokeWidth={selectedId === 'racks' ? 3 : 1.8} />
              <text x="262" y="163" fill="#E7EFEA" fontSize="13" fontWeight="700">Compute Hall</text>
              <text x="262" y="182" fill="#A3E635" fontSize="13" fontFamily="JetBrains Mono">{thermal.totalITPowerKW.toFixed(1)} kW IT</text>
              <text x="262" y="200" fill="#FB923C" fontSize="11" fontFamily="JetBrains Mono">Peak {thermal.estimatedPeakJunctionTempC.toFixed(1)} °C</text>
              <text x="262" y="218" fill="#8BA39B" fontSize="10">{config.rackCount} racks · {config.serverCount} servers</text>
              <text x="262" y="234" fill="#8BA39B" fontSize="10">Heat out: {thermal.heatGeneratedKW.toFixed(1)} kW_th</text>
            </g>

            {/* Cooling Plant Node */}
            <g onClick={() => setSelectedId('cooling')} className="cursor-pointer">
              <rect x="245" y="272" width="170" height="90" rx="10" fill={selectedId === 'cooling' ? 'rgba(14,165,233,0.18)' : 'rgba(16,27,24,0.88)'} stroke={strokeFor(nodes.cooling.status)} strokeWidth={selectedId === 'cooling' ? 2.5 : 1.5} />
              <text x="262" y="298" fill="#E7EFEA" fontSize="12" fontWeight="600">Cooling Plant</text>
              <text x="262" y="317" fill="#38BDF8" fontSize="12" fontFamily="JetBrains Mono">{cooling.selected.totalCoolingPowerKW.toFixed(1)} kW draw</text>
              <text x="262" y="335" fill="#8BA39B" fontSize="10">COP {cooling.selected.cop.toFixed(2)} · ΔT {thermal.tempDeltaC.toFixed(1)}°C</text>
              <text x="262" y="349" fill="#8BA39B" fontSize="10">Cap {config.coolingSystemCapacityKW} kW</text>
            </g>

            {/* Heat Exchanger Node */}
            <g onClick={() => setSelectedId('hex')} className="cursor-pointer">
              <rect x="545" y="82" width="150" height="92" rx="10" fill={selectedId === 'hex' ? 'rgba(249,115,22,0.18)' : 'rgba(16,27,24,0.88)'} stroke={strokeFor(nodes.hex.status)} strokeWidth={selectedId === 'hex' ? 2.5 : 1.5} />
              <text x="560" y="108" fill="#E7EFEA" fontSize="12" fontWeight="600">Heat Exchanger</text>
              <text x="560" y="128" fill="#FB923C" fontSize="13" fontFamily="JetBrains Mono">{heatRecovery.recoveredThermalPowerKW.toFixed(1)} kW_th</text>
              <text x="560" y="146" fill="#8BA39B" fontSize="10">HEX {config.heatExchangerEffectivenessPct}%</text>
              <text x="560" y="160" fill="#8BA39B" fontSize="10">Grade {(heatRecovery.temperatureGradeFactor * 100).toFixed(0)}%</text>
            </g>

            {/* Thermal Storage & Reuse Node */}
            <g onClick={() => setSelectedId('storage')} className="cursor-pointer">
              <rect x="655" y="205" width="170" height="82" rx="10" fill={selectedId === 'storage' ? 'rgba(16,185,129,0.2)' : 'rgba(16,27,24,0.88)'} stroke={strokeFor(nodes.storage.status)} strokeWidth={selectedId === 'storage' ? 2.5 : 1.5} />
              <text x="670" y="230" fill="#E7EFEA" fontSize="12" fontWeight="600">Storage &amp; Reuse</text>
              <text x="670" y="250" fill="#A3E635" fontSize="12" fontFamily="JetBrains Mono">{heatRecovery.reusableThermalPowerKW.toFixed(1)} kW_th</text>
              <text x="670" y="268" fill="#8BA39B" fontSize="10">{heatRecovery.usefulReusePct.toFixed(1)}% useful share</text>
            </g>

            {/* Water Treatment Node */}
            <g onClick={() => setSelectedId('water')} className="cursor-pointer">
              <rect x="420" y="300" width="175" height="90" rx="10" fill={selectedId === 'water' ? 'rgba(14,165,233,0.18)' : 'rgba(16,27,24,0.88)'} stroke={strokeFor(nodes.water.status)} strokeWidth={selectedId === 'water' ? 2.5 : 1.5} />
              <text x="435" y="325" fill="#E7EFEA" fontSize="12" fontWeight="600">Water Treatment</text>
              <text x="435" y="344" fill="#38BDF8" fontSize="12" fontFamily="JetBrains Mono">{Math.round(water.reusedWaterLPerDay).toLocaleString()} L/d</text>
              <text x="435" y="362" fill="#8BA39B" fontSize="10">Reuse {water.waterReusePct.toFixed(1)}%</text>
              <text x="435" y="376" fill="#8BA39B" fontSize="10">Top-up {Math.round(water.freshwaterTopUpLPerDay).toLocaleString()} L/d</text>
            </g>
          </svg>
        </Panel>

        <Panel className="xl:col-span-4 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-teal-700 dark:text-teal-400">{selected.type}</p>
                <h2 className="text-lg font-bold text-[#0F1F1B] dark:text-[#E7EFEA]">{selected.label}</h2>
              </div>
              <StatusText status={selected.status} label={selected.status} />
            </div>

            <div className="divide-y divide-[#E3ECE8] dark:divide-[#1B2D28] text-xs">
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#5C756E] dark:text-[#86A097]">Energy / Flow</span>
                <span className="font-mono tabular-nums font-semibold">{selected.energy}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#5C756E] dark:text-[#86A097]">Temperature</span>
                <span className="font-mono tabular-nums font-semibold">{selected.temp}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#5C756E] dark:text-[#86A097]">Utilization</span>
                <span className="font-mono tabular-nums font-semibold">{selected.utilization}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#5C756E] dark:text-[#86A097]">Efficiency</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-lime-400">{selected.efficiency}</span>
              </div>
            </div>

            <p className="text-xs text-[#4A615B] dark:text-[#96AEA6] leading-relaxed">
              {selected.notes}
            </p>
          </div>

          <div className="pt-3 border-t border-[#E3ECE8] dark:border-[#1B2D28]">
            <p className="text-[11px] font-medium text-[#5C756E] dark:text-[#7F9890] mb-2">Quick Select Subsystem</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(nodes).map((n) => (
                <button
                  key={n.id}
                  onClick={() => setSelectedId(n.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                    selectedId === n.id
                      ? 'bg-emerald-600/15 border-emerald-600 text-emerald-800 dark:text-lime-300'
                      : 'border-[#C6D5CF] dark:border-[#243B34] text-[#4A615B] dark:text-[#96AEA6]'
                  }`}
                >
                  {n.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
