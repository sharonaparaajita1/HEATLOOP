import type {
  CoolingResult,
  EnergyHourlyPoint,
  EnergyResult,
  HeatRecoveryResult,
  InfrastructureConfig,
  ThermalResult,
  WaterResult,
} from '../types/heatloop';

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function calculateEnergy(
  config: InfrastructureConfig,
  thermal: ThermalResult,
  cooling: CoolingResult,
  water: WaterResult,
  heatRecovery: HeatRecoveryResult
): EnergyResult {
  const hours = clamp(config.operatingHoursPerDay, 1, 24);
  const itPowerKW = thermal.totalITPowerKW;
  const coolingPowerKW = cooling.selected.coolingElectricityKW;
  const pumpPowerKW = cooling.selected.pumpElectricityKW;
  const auxiliaryPowerKW = itPowerKW * (clamp(config.auxiliaryPowerFractionPct, 0, 35) / 100);

  const totalFacilityPowerKW = itPowerKW + coolingPowerKW + pumpPowerKW + auxiliaryPowerKW;
  const pue = itPowerKW > 0 ? totalFacilityPowerKW / itPowerKW : 1;

  // Solar contribution capped at total facility power (no double counting surplus export)
  const solarDeliveredKW = Math.min(Math.max(0, config.solarContributionKW), totalFacilityPowerKW);
  const remainingAfterSolarKW = Math.max(0, totalFacilityPowerKW - solarDeliveredKW);

  // Renewable PPA/wind applied to remaining grid electricity
  const ppaFraction = clamp(config.renewableFractionPct, 0, 100) / 100;
  const renewableGridKW = remainingAfterSolarKW * ppaFraction;
  const totalRenewableKW = solarDeliveredKW + renewableGridKW;
  const nonRenewableGridKW = Math.max(0, totalFacilityPowerKW - totalRenewableKW);

  const renewableContributionPct =
    totalFacilityPowerKW > 0 ? (totalRenewableKW / totalFacilityPowerKW) * 100 : 0;

  const itKWhDay = itPowerKW * hours;
  const coolingKWhDay = coolingPowerKW * hours;
  const pumpKWhDay = pumpPowerKW * hours;
  const auxKWhDay = auxiliaryPowerKW * hours;
  const totalKWhDay = totalFacilityPowerKW * hours;
  const gridKWhDay = nonRenewableGridKW * hours;
  const renewableKWhDay = totalRenewableKW * hours;

  // Electricity tariff applies to purchased electricity (assuming on-site solar offsets grid purchases;
  // zero marginal tariff on self-generated rooftop solar, grid tariff on remaining grid supply)
  const electricityCostDayUSD = remainingAfterSolarKW * hours * Math.max(0, config.electricityTariffPerKWh);
  const waterCostDayUSD = water.freshwaterCostPerDayUSD;
  const totalOpExDayUSD = electricityCostDayUSD + waterCostDayUSD;

  // Deterministic 24-hour load & solar profile (zero randomness)
  const hourlyProfile: EnergyHourlyPoint[] = [];
  let peakDemandKW = 0;
  for (let h = 0; h < 24; h++) {
    // Realistic diurnal compute demand curve (quiet trough 03:00, daytime plateau + evening peak 19:00)
    const loadWave =
      0.86 +
      0.16 * Math.sin(((h - 7) / 24) * 2 * Math.PI) +
      0.06 * Math.sin(((h - 15) / 12) * 2 * Math.PI);
    const solarBell =
      h >= 6 && h <= 18 ? Math.sin(((h - 6) / 12) * Math.PI) * 1.65 : 0;

    const hIt = itPowerKW * loadWave;
    const hCool = coolingPowerKW * (0.9 + 0.14 * Math.max(0, solarBell / 1.65)) * loadWave;
    const hPump = pumpPowerKW * loadWave;
    const hAux = auxiliaryPowerKW * (0.95 + 0.05 * loadWave);
    const hTotal = hIt + hCool + hPump + hAux;
    const hSolar = Math.min(hTotal, solarDeliveredKW * solarBell);
    const hGrid = Math.max(0, hTotal - hSolar);

    if (hTotal > peakDemandKW) peakDemandKW = hTotal;

    hourlyProfile.push({
      hour: `${String(h).padStart(2, '0')}:00`,
      hourIndex: h,
      itKW: Number(hIt.toFixed(1)),
      coolingKW: Number(hCool.toFixed(1)),
      pumpKW: Number(hPump.toFixed(1)),
      auxKW: Number(hAux.toFixed(1)),
      totalKW: Number(hTotal.toFixed(1)),
      solarKW: Number(hSolar.toFixed(1)),
      gridKW: Number(hGrid.toFixed(1)),
      heatGeneratedKW: Number((heatRecovery.totalWasteHeatKW * loadWave).toFixed(1)),
      heatRecoveredKW: Number((heatRecovery.reusableThermalPowerKW * loadWave).toFixed(1)),
    });
  }

  // Update WUE accurately on actual IT energy
  const trueWUE = itKWhDay > 0 ? water.netFreshwaterConsumptionLPerDay / itKWhDay : 0;
  water.annualWUE = trueWUE;

  return {
    itPowerKW,
    coolingPowerKW,
    pumpPowerKW,
    auxiliaryPowerKW,
    totalFacilityPowerKW,
    solarDeliveredKW,
    renewableGridKW,
    totalRenewableKW,
    nonRenewableGridKW,
    renewableContributionPct,
    itKWhDay,
    coolingKWhDay,
    pumpKWhDay,
    auxKWhDay,
    totalKWhDay,
    gridKWhDay,
    renewableKWhDay,
    electricityCostDayUSD,
    waterCostDayUSD,
    totalOpExDayUSD,
    energyPerOperatingHourKWh: totalFacilityPowerKW,
    peakDemandKW: Number(peakDemandKW.toFixed(1)),
    pue,
    hourlyProfile,
  };
}
