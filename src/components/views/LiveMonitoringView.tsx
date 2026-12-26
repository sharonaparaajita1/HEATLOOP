import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pause, Play, Plus, Trash2 } from 'lucide-react';
import type { SensorReading, SystemSnapshot } from '../../types/heatloop';
import {
  ChartTooltipBox,
  MetricCard,
  NumberField,
  PageHeader,
  Panel,
  StatusText,
} from '../ui/Primitives';

export function LiveMonitoringView({
  snapshot,
  sensorHistory,
  onAddSensorReading,
  onClearSensorHistory,
}: {
  snapshot: SystemSnapshot;
  sensorHistory: SensorReading[];
  onAddSensorReading: (r: SensorReading) => void;
  onClearSensorHistory: () => void;
}) {
  const [mode, setMode] = useState<'simulation' | 'sensor'>('simulation');
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);

  // Manual ESP32 form values (clearly separated from real hardware)
  const [manualServerT, setManualServerT] = useState(snapshot.thermal.estimatedPeakJunctionTempC);
  const [manualAmbientT, setManualAmbientT] = useState(snapshot.config.ambientTempC);
  const [manualHumidity, setManualHumidity] = useState(48);
  const [manualFlow, setManualFlow] = useState(Number((snapshot.thermal.massFlowWaterKgPerSec * 60).toFixed(1)));
  const [manualCoolT, setManualCoolT] = useState(snapshot.config.inletTempC);
  const [rawJson, setRawJson] = useState('');
  const [jsonError, setJsonError] = useState('');

  useEffect(() => {
    if (!running || mode !== 'simulation') return;
    const timer = setInterval(() => {
      setTick((t) => {
        const nextTick = t + 1;
        const wave = Math.sin(nextTick * 0.45);
        const reading: SensorReading = {
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          source: 'simulated',
          serverTempC: Number((snapshot.thermal.estimatedPeakJunctionTempC + wave * 1.1).toFixed(1)),
          ambientTempC: Number((snapshot.config.ambientTempC + Math.cos(nextTick * 0.25) * 0.6).toFixed(1)),
          humidityPct: Number((46 + Math.sin(nextTick * 0.3) * 4).toFixed(1)),
          waterFlowLMin: Number((snapshot.thermal.massFlowWaterKgPerSec * 60 * (1 + wave * 0.03)).toFixed(1)),
          coolingSupplyTempC: Number((snapshot.config.inletTempC + Math.sin(nextTick * 0.2) * 0.4).toFixed(1)),
        };
        onAddSensorReading(reading);
        return nextTick;
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [running, mode, snapshot, onAddSensorReading]);

  const handleLogManual = () => {
    setJsonError('');
    onAddSensorReading({
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      source: 'esp32_manual',
      serverTempC: manualServerT,
      ambientTempC: manualAmbientT,
      humidityPct: manualHumidity,
      waterFlowLMin: manualFlow,
      coolingSupplyTempC: manualCoolT,
    });
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, number>;
      if (typeof parsed.serverTempC !== 'number' || typeof parsed.ambientTempC !== 'number') {
        setJsonError('JSON must contain numeric serverTempC and ambientTempC fields.');
        return;
      }
      setJsonError('');
      onAddSensorReading({
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        source: 'esp32_manual',
        serverTempC: parsed.serverTempC,
        ambientTempC: parsed.ambientTempC,
        humidityPct: Number(parsed.humidityPct ?? 45),
        waterFlowLMin: Number(parsed.waterFlowLMin ?? 0),
        coolingSupplyTempC: Number(parsed.coolingSupplyTempC ?? snapshot.config.inletTempC),
      });
      setRawJson('');
    } catch {
      setJsonError('Invalid JSON payload.');
    }
  };

  const latest = sensorHistory[0];
  const chartData = [...sensorHistory].reverse().slice(-24);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Module 13 · Telemetry & ESP32 Interface"
        title="Live Monitoring"
        description="Step deterministic simulated readings with explicit SIMULATED labeling, or log real ESP32 sensor payloads manually. Hardware connection status is never fabricated."
        actions={
          <div className="inline-flex p-1 rounded-lg bg-[#E6EFEA] dark:bg-[#13211D] border border-[#D0DDD8] dark:border-[#1F332D]">
            <button
              onClick={() => { setMode('simulation'); }}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${mode === 'simulation' ? 'bg-white dark:bg-[#09110F] text-emerald-800 dark:text-lime-400 font-semibold' : ''}`}
            >
              Simulation Mode
            </button>
            <button
              onClick={() => { setMode('sensor'); setRunning(false); }}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${mode === 'sensor' ? 'bg-white dark:bg-[#09110F] text-emerald-800 dark:text-lime-400 font-semibold' : ''}`}
            >
              Sensor / ESP32 Mode
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#101B18] border border-[#D6E2DD] dark:border-[#1F332D] text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {mode === 'simulation' ? (
            <StatusText status="info" label={running ? 'SIMULATED STREAM RUNNING' : 'SIMULATED MODE (PAUSED)'} />
          ) : (
            <StatusText status="warning" label="NO ESP32 HARDWARE CONNECTED — MANUAL PAYLOAD MODE" />
          )}
          <span className="text-[#9AB0A8] dark:text-[#354E46]">·</span>
          <span className="font-mono text-[#526B64] dark:text-[#86A097]">
            Samples buffered: {sensorHistory.length} {latest ? `| Latest: ${latest.timestamp} (${latest.source})` : '| Missing sensor data'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {mode === 'simulation' && (
            <button
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause Simulation' : 'Start Simulation'}
            </button>
          )}
          {sensorHistory.length > 0 && (
            <button
              onClick={onClearSensorHistory}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-xs hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <MetricCard label="Server Temp" value={latest ? latest.serverTempC.toFixed(1) : '—'} unit="°C" detail={latest?.source ?? 'No data'} tone={latest && latest.serverTempC > snapshot.config.maxOperatingTempC ? 'rose' : 'default'} />
        <MetricCard label="Ambient Temp" value={latest ? latest.ambientTempC.toFixed(1) : '—'} unit="°C" detail={`Tick #${tick}`} />
        <MetricCard label="Relative Humidity" value={latest ? latest.humidityPct.toFixed(1) : '—'} unit="%" />
        <MetricCard label="Water Flow Rate" value={latest ? latest.waterFlowLMin.toFixed(1) : '—'} unit="L/min" tone="teal" />
        <MetricCard label="Cooling Supply" value={latest ? latest.coolingSupplyTempC.toFixed(1) : '—'} unit="°C" tone="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {mode === 'sensor' && (
          <Panel className="xl:col-span-4 space-y-4">
            <h2 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA]">
              Log Manual ESP32 Sensor Reading
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Server Temp" value={manualServerT} min={0} max={95} step={0.5} unit="°C" onChange={setManualServerT} />
              <NumberField label="Ambient Temp" value={manualAmbientT} min={-10} max={60} step={0.5} unit="°C" onChange={setManualAmbientT} />
              <NumberField label="Humidity" value={manualHumidity} min={5} max={100} step={1} unit="%" onChange={setManualHumidity} />
              <NumberField label="Water Flow" value={manualFlow} min={0} max={1000} step={0.5} unit="L/m" onChange={setManualFlow} />
              <NumberField label="Cooling Supply" value={manualCoolT} min={5} max={55} step={0.5} unit="°C" onChange={setManualCoolT} />
            </div>
            <button
              onClick={handleLogManual}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Record Reading
            </button>

            <div className="pt-3 border-t border-[#E3ECE8] dark:border-[#1B2D28] space-y-2">
              <p className="text-xs font-medium text-[#2A403A] dark:text-[#C8DBD4]">
                Or paste ESP32 JSON payload:
              </p>
              <textarea
                rows={3}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='{"serverTempC": 31.4, "ambientTempC": 26.1, "humidityPct": 47, "waterFlowLMin": 148}'
                className="w-full rounded-lg border border-[#C6D5CF] dark:border-[#243B34] bg-[#F7FAF9] dark:bg-[#0B1412] p-2 text-xs font-mono"
              />
              {jsonError && <p className="text-[11px] text-rose-600 dark:text-rose-400">{jsonError}</p>}
              <button
                onClick={handleImportJson}
                className="w-full py-1.5 rounded-lg border border-[#C6D5CF] dark:border-[#243B34] text-xs font-medium hover:bg-[#ECF2F0] dark:hover:bg-[#162621] cursor-pointer"
              >
                Import JSON Sample
              </button>
            </div>
          </Panel>
        )}

        <Panel className={mode === 'sensor' ? 'xl:col-span-8' : 'xl:col-span-12'}>
          <h3 className="text-sm font-semibold text-[#0F1F1B] dark:text-[#E7EFEA] mb-3">
            Temperature &amp; Flow Time Series
          </h3>
          {chartData.length === 0 ? (
            <p className="text-xs text-[#5C756E] dark:text-[#86A097] py-16 text-center">
              No telemetry samples yet. Start Simulation Mode to stream deterministic readings or switch to Sensor Mode to log ESP32 measurements manually.
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,145,137,0.18)" />
                  <XAxis dataKey="timestamp" tick={{ fontSize: 10, fill: '#7B948C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#7B948C' }} />
                  <Tooltip content={<ChartTooltipBox />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="serverTempC" name="Server Temp (°C)" stroke="#F59E0B" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="ambientTempC" name="Ambient (°C)" stroke="#0D9488" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="coolingSupplyTempC" name="Supply (°C)" stroke="#10B981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
