import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  InfrastructureConfig,
  OptimizationResult,
  ReportingPeriod,
  SystemSnapshot,
} from '../types/heatloop';
import { getPeriodLabel, getPeriodMultiplier } from '../engine/systemModel';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSnapshotCSV(
  snapshot: SystemSnapshot,
  period: ReportingPeriod = 'daily'
): void {
  const mult = getPeriodMultiplier(period);
  const rows: Array<[string, string, string]> = [
    ['Metric', `Value (${getPeriodLabel(period)})`, 'Unit'],
    ['Facility Name', snapshot.config.facilityName, 'text'],
    ['Data Source', snapshot.config.dataSource.toUpperCase(), 'classification'],
    ['Total IT Power', snapshot.energy.itPowerKW.toFixed(2), 'kW'],
    ['Total Facility Power', snapshot.energy.totalFacilityPowerKW.toFixed(2), 'kW'],
    ['Total Electricity Consumption', (snapshot.energy.totalKWhDay * mult).toFixed(1), 'kWh'],
    ['Cooling Electricity', (snapshot.energy.coolingKWhDay * mult).toFixed(1), 'kWh'],
    ['Pump Electricity', (snapshot.energy.pumpKWhDay * mult).toFixed(1), 'kWh'],
    ['Auxiliary Electricity', (snapshot.energy.auxKWhDay * mult).toFixed(1), 'kWh'],
    ['Renewable Contribution', snapshot.energy.renewableContributionPct.toFixed(1), '%'],
    ['PUE', snapshot.energy.pue.toFixed(3), 'ratio'],
    ['Thermal Heat Generated', (snapshot.thermal.heatGeneratedKWhDay * mult).toFixed(1), 'kWh_th'],
    ['Recovered Waste Heat', (snapshot.heatRecovery.recoveredKWhDay * mult).toFixed(1), 'kWh_th'],
    ['Reused Waste Heat', (snapshot.heatRecovery.reusedKWhDay * mult).toFixed(1), 'kWh_th'],
    ['Unrecovered Waste Heat', (snapshot.heatRecovery.unrecoveredKWhDay * mult).toFixed(1), 'kWh_th'],
    ['Cooling Water Demand', (snapshot.water.totalCoolingDemandLPerDay * mult).toFixed(0), 'L'],
    ['Reused Water', (snapshot.water.reusedWaterLPerDay * mult).toFixed(0), 'L'],
    ['Net Freshwater Top-Up', (snapshot.water.netFreshwaterConsumptionLPerDay * mult).toFixed(0), 'L'],
    ['Water Reuse Ratio', snapshot.water.waterReusePct.toFixed(1), '%'],
    ['WUE', snapshot.water.annualWUE.toFixed(3), 'L/kWh IT'],
    ['Gross Operational Emissions', (snapshot.carbon.grossOperationalEmissionsKgDay * mult).toFixed(1), 'kg CO2e'],
    ['Avoided Boiler Heat Credit', (snapshot.carbon.avoidedHeatingCreditKgDay * mult).toFixed(1), 'kg CO2e'],
    ['Net Operational Emissions', (snapshot.carbon.netOperationalEmissionsKgDay * mult).toFixed(1), 'kg CO2e'],
    ['Total Operational Cost', (snapshot.energy.totalOpExDayUSD * mult).toFixed(2), 'USD'],
    ['Sustainability Score', snapshot.carbon.sustainabilityScore.toFixed(1), '0-100'],
  ];

  const csv = rows
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `heatloop-${period}-metrics.csv`
  );
}

export function exportHourlyCSV(snapshot: SystemSnapshot): void {
  const header = 'Hour,IT_kW,Cooling_kW,Pump_kW,Aux_kW,Total_kW,Solar_kW,Grid_kW,HeatGen_kW,HeatReused_kW';
  const lines = snapshot.energy.hourlyProfile.map(
    (p) =>
      `${p.hour},${p.itKW},${p.coolingKW},${p.pumpKW},${p.auxKW},${p.totalKW},${p.solarKW},${p.gridKW},${p.heatGeneratedKW},${p.heatRecoveredKW}`
  );
  downloadBlob(
    new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' }),
    'heatloop-hourly-profile.csv'
  );
}

export function exportConfigTemplateCSV(config: InfrastructureConfig): void {
  const pairs: Array<[string, string | number]> = [
    ['facilityName', config.facilityName],
    ['serverCount', config.serverCount],
    ['gpuCount', config.gpuCount],
    ['avgServerPowerW', config.avgServerPowerW],
    ['avgGpuPowerW', config.avgGpuPowerW],
    ['cpuUtilizationPct', config.cpuUtilizationPct],
    ['gpuUtilizationPct', config.gpuUtilizationPct],
    ['ambientTempC', config.ambientTempC],
    ['inletTempC', config.inletTempC],
    ['outletTempC', config.outletTempC],
    ['maxOperatingTempC', config.maxOperatingTempC],
    ['rackCount', config.rackCount],
    ['coolingTech', config.coolingTech],
    ['coolingSystemCapacityKW', config.coolingSystemCapacityKW],
    ['heatRecoveryEfficiencyPct', config.heatRecoveryEfficiencyPct],
    ['heatExchangerEffectivenessPct', config.heatExchangerEffectivenessPct],
    ['recoveryCapacityKW', config.recoveryCapacityKW],
    ['heatReuseDemandKW', config.heatReuseDemandKW],
    ['initialFreshwaterSupplyLPerDay', config.initialFreshwaterSupplyLPerDay],
    ['waterCirculationRatePct', config.waterCirculationRatePct],
    ['recyclingEfficiencyPct', config.recyclingEfficiencyPct],
    ['treatmentEfficiencyPct', config.treatmentEfficiencyPct],
    ['evaporationLossPct', config.evaporationLossPct],
    ['leakageLossPct', config.leakageLossPct],
    ['solarContributionKW', config.solarContributionKW],
    ['renewableFractionPct', config.renewableFractionPct],
    ['electricityTariffPerKWh', config.electricityTariffPerKWh],
    ['waterTariffPerCubicMeter', config.waterTariffPerCubicMeter],
    ['gridCarbonIntensityKgPerKWh', config.gridCarbonIntensityKgPerKWh],
  ];
  const csv = ['parameter,value', ...pairs.map(([k, v]) => `${k},"${v}"`)].join('\n');
  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    'heatloop-configuration.csv'
  );
}

export function parseConfigCSV(text: string, base: InfrastructureConfig): {
  config: InfrastructureConfig;
  appliedKeys: string[];
  error?: string;
} {
  try {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      return { config: base, appliedKeys: [], error: 'CSV must contain a header row and at least one parameter row.' };
    }
    const next: InfrastructureConfig = { ...base, dataSource: 'user' };
    const appliedKeys: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const match = lines[i].match(/^([^,]+),"?([^"]*)"?$/);
      if (!match) continue;
      const key = match[1].trim();
      const rawVal = match[2].trim();

      if (key === 'facilityName' && rawVal) {
        next.facilityName = rawVal;
        appliedKeys.push(key);
      } else if (
        key === 'coolingTech' &&
        ['air', 'hybrid', 'direct_liquid', 'immersion'].includes(rawVal)
      ) {
        next.coolingTech = rawVal as InfrastructureConfig['coolingTech'];
        appliedKeys.push(key);
      } else if (key in base && typeof (base as unknown as Record<string, unknown>)[key] === 'number') {
        const num = Number(rawVal);
        if (Number.isFinite(num) && num >= 0) {
          (next as unknown as Record<string, number>)[key] = num;
          appliedKeys.push(key);
        }
      }
    }

    if (appliedKeys.length === 0) {
      return { config: base, appliedKeys: [], error: 'No valid HEATLOOP parameters were matched in the uploaded CSV.' };
    }
    return { config: next, appliedKeys };
  } catch {
    return { config: base, appliedKeys: [], error: 'Failed to parse CSV file.' };
  }
}

export function generatePDFReport(
  snapshot: SystemSnapshot,
  optimization: OptimizationResult | null,
  period: ReportingPeriod = 'daily'
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const mult = getPeriodMultiplier(period);
  const periodLabel = getPeriodLabel(period);

  // Header band
  doc.setFillColor(9, 17, 15);
  doc.rect(0, 0, 595, 76, 'F');
  doc.setTextColor(132, 204, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('HEATLOOP', 36, 36);
  doc.setTextColor(231, 239, 234);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Circular Heat & Water Resource Optimization Report (Deterministic Non-AI Model)', 36, 54);
  doc.text(`${periodLabel} | Generated ${new Date().toLocaleDateString()}`, 360, 36);

  // Section 1: Facility Summary
  doc.setTextColor(15, 31, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Infrastructure Configuration & Data Boundary', 36, 102);

  autoTable(doc, {
    startY: 112,
    theme: 'grid',
    headStyles: { fillColor: [5, 150, 105] },
    styles: { fontSize: 8.5, cellPadding: 4 },
    head: [['Parameter', 'Value', 'Parameter', 'Value']],
    body: [
      ['Facility', snapshot.config.facilityName, 'Data Classification', snapshot.config.dataSource.toUpperCase()],
      ['Servers / GPUs', `${snapshot.config.serverCount} / ${snapshot.config.gpuCount}`, 'Cooling Tech', snapshot.cooling.selected.label],
      ['CPU / GPU Util.', `${snapshot.config.cpuUtilizationPct}% / ${snapshot.config.gpuUtilizationPct}%`, 'Ambient / Inlet / Max', `${snapshot.config.ambientTempC} / ${snapshot.config.inletTempC} / ${snapshot.config.maxOperatingTempC} °C`],
      ['Racks', `${snapshot.config.rackCount}`, 'Recovery / HEX Eff.', `${snapshot.config.heatRecoveryEfficiencyPct}% / ${snapshot.config.heatExchangerEffectivenessPct}%`],
      ['Water Circ. / Recyc.', `${snapshot.config.waterCirculationRatePct}% / ${snapshot.config.recyclingEfficiencyPct}%`, 'Solar / Grid PPA', `${snapshot.config.solarContributionKW} kW / ${snapshot.config.renewableFractionPct}%`],
      ['Electricity Tariff', `$${snapshot.config.electricityTariffPerKWh}/kWh`, 'Grid Carbon Factor', `${snapshot.config.gridCarbonIntensityKgPerKWh} kg CO2e/kWh`],
    ],
  });

  const yAfter1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 230;

  // Section 2: Key Calculated KPIs
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`2. Calculated Resource Metrics (${periodLabel})`, 36, yAfter1 + 22);

  autoTable(doc, {
    startY: yAfter1 + 30,
    theme: 'striped',
    headStyles: { fillColor: [13, 148, 136] },
    styles: { fontSize: 8.5, cellPadding: 4 },
    head: [['Domain', 'Metric', 'Value', 'Notes']],
    body: [
      ['Thermal', 'Heat Generated', `${(snapshot.thermal.heatGeneratedKWhDay * mult).toLocaleString(undefined, { maximumFractionDigits: 0 })} kWh_th`, `ΔT = ${snapshot.thermal.tempDeltaC.toFixed(1)} °C; ${snapshot.thermal.hotspotCount} hotspot(s)`],
      ['Heat Recovery', 'Reused Waste Heat', `${(snapshot.heatRecovery.reusedKWhDay * mult).toLocaleString(undefined, { maximumFractionDigits: 0 })} kWh_th`, `${snapshot.heatRecovery.usefulReusePct.toFixed(1)}% useful share`],
      ['Cooling', 'Cooling + Pump Power', `${snapshot.cooling.selected.totalCoolingPowerKW.toFixed(1)} kW`, `COP ${snapshot.cooling.selected.cop.toFixed(2)}`],
      ['Water', 'Net Freshwater Top-Up', `${(snapshot.water.netFreshwaterConsumptionLPerDay * mult).toLocaleString(undefined, { maximumFractionDigits: 0 })} L`, `Reuse ${snapshot.water.waterReusePct.toFixed(1)}% | Residual ${snapshot.water.massBalanceResidualL.toFixed(3)} L`],
      ['Energy', 'Total Electricity', `${(snapshot.energy.totalKWhDay * mult).toLocaleString(undefined, { maximumFractionDigits: 0 })} kWh`, `PUE ${snapshot.energy.pue.toFixed(3)} | Renewables ${snapshot.energy.renewableContributionPct.toFixed(1)}%`],
      ['Carbon', 'Net Operational CO2e', `${(snapshot.carbon.netOperationalEmissionsKgDay * mult).toLocaleString(undefined, { maximumFractionDigits: 1 })} kg CO2e`, `${snapshot.carbon.carbonIntensityKgPerITKWh.toFixed(3)} kg/kWh IT`],
      ['Economics', 'Operating Cost (OpEx)', `$${(snapshot.energy.totalOpExDayUSD * mult).toLocaleString(undefined, { maximumFractionDigits: 2 })}`, 'Electricity + freshwater top-up'],
      ['Efficiency', 'Sustainability Score', `${snapshot.carbon.sustainabilityScore.toFixed(1)} / 100`, 'Deterministic HEATLOOP index'],
    ],
  });

  const yAfter2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 420;

  // Section 3: Optimization Comparison
  if (optimization) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('3. Whole-System Optimization Results', 36, yAfter2 + 22);

    autoTable(doc, {
      startY: yAfter2 + 30,
      theme: 'grid',
      headStyles: { fillColor: [5, 150, 105] },
      styles: { fontSize: 8.5, cellPadding: 4 },
      head: [['Metric', 'Baseline (Daily)', 'Optimized (Daily)', 'Change']],
      body: [
        ['Total Electricity (kWh)', optimization.baselineSnapshot.energy.totalKWhDay.toFixed(1), optimization.optimizedSnapshot.energy.totalKWhDay.toFixed(1), `${(-optimization.savings.electricityPct).toFixed(1)}%`],
        ['Net Freshwater (L)', optimization.baselineSnapshot.water.netFreshwaterConsumptionLPerDay.toFixed(0), optimization.optimizedSnapshot.water.netFreshwaterConsumptionLPerDay.toFixed(0), `${(-optimization.savings.freshwaterPct).toFixed(1)}%`],
        ['Net Emissions (kg CO2e)', optimization.baselineSnapshot.carbon.netOperationalEmissionsKgDay.toFixed(1), optimization.optimizedSnapshot.carbon.netOperationalEmissionsKgDay.toFixed(1), `${(-optimization.savings.carbonPct).toFixed(1)}%`],
        ['Operating Cost (USD)', `$${optimization.baselineSnapshot.energy.totalOpExDayUSD.toFixed(2)}`, `$${optimization.optimizedSnapshot.energy.totalOpExDayUSD.toFixed(2)}`, `${(-optimization.savings.opExPct).toFixed(1)}%`],
        ['Useful Heat Reuse (%)', `${optimization.baselineSnapshot.heatRecovery.usefulReusePct.toFixed(1)}%`, `${optimization.optimizedSnapshot.heatRecovery.usefulReusePct.toFixed(1)}%`, `+${optimization.savings.heatRecoveryPctDelta.toFixed(1)} pp`],
        ['Status / Method', optimization.status.toUpperCase(), `${optimization.iterations} evals`, `${optimization.executionMs} ms`],
      ],
    });
  }

  // Footer note on assumptions
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(90, 110, 102);
  const footY = 770;
  doc.text(
    'Engineering Notes & Limitations: Non-AI deterministic model. Q = m·Cp·ΔT, PUE = E_total / E_IT, WUE = V_fresh / E_IT. Water mass balance enforced strictly.',
    36,
    footY
  );
  doc.text(
    snapshot.carbon.doubleCountNote,
    36,
    footY + 12,
    { maxWidth: 520 }
  );

  doc.save(`heatloop-report-${period}.pdf`);
}
