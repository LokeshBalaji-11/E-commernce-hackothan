"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, AlertTriangle, CheckCircle, Package, ArrowRight, RefreshCw, BarChart2, ShieldAlert } from 'lucide-react';

interface ForecastSummaryItem {
  sku: string;
  name: string;
  status: string;
  chip_status: string;
  days_of_cover: number;
}

interface ForecastDetail {
  sku: string;
  name: string;
  history: Array<{ date: string; units: number }>;
  forecast: Array<{ date: string; units: number; lo: number; hi: number }>;
  kpis: {
    days_of_cover: number;
    stockout_date: string;
    reorder_qty: number;
    mape: number;
    status: string;
    sku_status: string;
  };
}

interface ForecastingTabProps {
  onViewApprovals: () => void;
}

const FALLBACK_SUMMARY: ForecastSummaryItem[] = [
  { sku: 'SKU-JKT-001', name: 'Performance Shell Jacket', status: 'stockout_risk', chip_status: 'red', days_of_cover: 6.5 },
  { sku: 'SKU-HOO-002', name: 'Technical Fleece Hoodie', status: 'stockout_risk', chip_status: 'red', days_of_cover: 8.2 },
  { sku: 'SKU-TSR-003', name: 'Merino Wool Tee', status: 'reorder_soon', chip_status: 'amber', days_of_cover: 14.1 },
  { sku: 'SKU-PNT-004', name: 'All-Weather Utility Pants', status: 'ok', chip_status: 'green', days_of_cover: 32.5 },
  { sku: 'SKU-SNE-005', name: 'Trail Running Sneakers', status: 'ok', chip_status: 'green', days_of_cover: 45.0 },
  { sku: 'SKU-CAP-006', name: 'Ultralight Cap', status: 'reorder_soon', chip_status: 'amber', days_of_cover: 12.8 },
  { sku: 'SKU-BAG-007', name: 'Waterproof Daypack', status: 'ok', chip_status: 'green', days_of_cover: 28.4 },
  { sku: 'SKU-GLV-008', name: 'Thermal Grip Gloves', status: 'stockout_risk', chip_status: 'red', days_of_cover: 5.1 },
  { sku: 'SKU-SOG-009', name: 'Compression Crew Socks', status: 'ok', chip_status: 'green', days_of_cover: 50.2 },
  { sku: 'SKU-BEL-010', name: 'Modular Tech Belt', status: 'ok', chip_status: 'green', days_of_cover: 38.6 },
  { sku: 'SKU-BOT-011', name: 'Insulated Flask 750ml', status: 'reorder_soon', chip_status: 'amber', days_of_cover: 16.0 },
  { sku: 'SKU-WLT-012', name: 'RFID Minimalist Wallet', status: 'ok', chip_status: 'green', days_of_cover: 62.1 },
];

function generateMockDetail(sku: string, name: string): ForecastDetail {
  const history = Array.from({ length: 120 }, (_, i) => {
    const d = new Date(Date.now() - (120 - i) * 86400000);
    return {
      date: d.toISOString().split('T')[0],
      units: Math.max(5, Math.floor(25 + 10 * Math.sin(i / 7) + (Math.random() * 8 - 4)))
    };
  });

  const forecast = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(Date.now() + (i + 1) * 86400000);
    const base = 28 + 8 * Math.cos(i / 5);
    return {
      date: d.toISOString().split('T')[0],
      units: Math.round(base * 10) / 10,
      lo: Math.round(Math.max(0, base - 6) * 10) / 10,
      hi: Math.round((base + 6) * 10) / 10
    };
  });

  const daysCover = sku === 'SKU-JKT-001' ? 6.5 : sku === 'SKU-HOO-002' ? 8.2 : 24.5;
  const status = daysCover < 10 ? 'stockout_risk' : daysCover <= 21 ? 'reorder_soon' : 'ok';

  const stockoutDate = new Date(Date.now() + Math.round(daysCover) * 86400000).toISOString().split('T')[0];

  return {
    sku,
    name,
    history,
    forecast,
    kpis: {
      days_of_cover: daysCover,
      stockout_date: stockoutDate,
      reorder_qty: 350,
      mape: 4.2,
      status,
      sku_status: status
    }
  };
}

export function ForecastingTab({ onViewApprovals }: ForecastingTabProps) {
  const [summary, setSummary] = useState<ForecastSummaryItem[]>([]);
  const [selectedSku, setSelectedSku] = useState<string>('SKU-JKT-001');
  const [detail, setDetail] = useState<ForecastDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoData, setIsDemoData] = useState(false);

  useEffect(() => {
    fetch('http://localhost:8000/forecast/summary')
      .then(res => {
        if (!res.ok) throw new Error('API failed');
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          // Sort summary by risk (risk priority: red / stockout_risk first, then amber / reorder_soon, then ok)
          const riskRank: Record<string, number> = { stockout_risk: 0, red: 0, reorder_soon: 1, amber: 1, ok: 2, green: 2 };
          const sorted = [...data].sort((a, b) => (riskRank[a.status] ?? 2) - (riskRank[b.status] ?? 2));
          setSummary(sorted);
          if (sorted.length > 0) {
            setSelectedSku(sorted[0].sku);
          }
          setIsDemoData(false);
        } else {
          throw new Error('Empty summary');
        }
      })
      .catch(err => {
        console.warn("Using fallback demo summary fixture due to API error:", err);
        const riskRank: Record<string, number> = { stockout_risk: 0, red: 0, reorder_soon: 1, amber: 1, ok: 2, green: 2 };
        const sorted = [...FALLBACK_SUMMARY].sort((a, b) => (riskRank[a.status] ?? 2) - (riskRank[b.status] ?? 2));
        setSummary(sorted);
        if (sorted.length > 0) {
          setSelectedSku(sorted[0].sku);
        }
        setIsDemoData(true);
      });
  }, []);

  useEffect(() => {
    if (!selectedSku) return;
    setLoading(true);
    fetch(`http://localhost:8000/forecast/${selectedSku}`)
      .then(res => {
        if (!res.ok) throw new Error('API failed');
        return res.json();
      })
      .then(data => {
        setDetail(data);
        setLoading(false);
      })
      .catch(err => {
        console.warn(`Using fallback demo detail fixture for ${selectedSku}:`, err);
        const item = summary.find(s => s.sku === selectedSku);
        const name = item ? item.name : 'Performance Product';
        setDetail(generateMockDetail(selectedSku, name));
        setLoading(false);
        setIsDemoData(true);
      });
  }, [selectedSku, summary]);

  const handleReorderClick = () => {
    // Create approval item simulation / call
    fetch('http://localhost:8000/sentinel/evaluate-price', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: selectedSku, cost: 45.0, proposed_price: 55.0, original_price: 55.0 })
    }).catch(() => {});
    onViewApprovals();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'red':
      case 'stockout_risk':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-red-500/10 text-red-400 border border-red-500/30 flex items-center gap-1 shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" /> Stockout Risk</span>;
      case 'amber':
      case 'reorder_soon':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1 shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Reorder Soon</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Healthy</span>;
    }
  };

  return (
    <div className="space-y-6 min-w-0 w-full overflow-hidden">
      {/* Top Header & SKU Selector - Stacked layout for 480-520px panels */}
      <div className="p-4 sm:p-6 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-indigo-400 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Smart Demand Forecasting & Inventory</h2>
            </div>
            {isDemoData && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                DEMO DATA
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Predictive stockout alerts, trend + weekly seasonality forecast (backtested), and automated reorder triggers.
          </p>
          <div className="text-[10px] text-neutral-500 font-mono italic">
            * Based on synthetic sales history.
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-neutral-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-neutral-400">Select SKU:</span>
            {isDemoData && <span className="text-[10px] font-mono text-amber-400">Fixture Active</span>}
          </div>
          <select
            value={selectedSku}
            onChange={(e) => setSelectedSku(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-indigo-500 min-w-0"
          >
            {summary.map(item => (
              <option key={item.sku} value={item.sku}>
                {item.sku} — {item.name} ({item.days_of_cover}d cover)
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="h-96 rounded-2xl bg-neutral-900/60 border border-neutral-800 animate-pulse flex items-center justify-center">
          <div className="text-neutral-500 font-mono text-xs">Loading forecast intelligence...</div>
        </div>
      ) : detail && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-2 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-400 font-mono">Days of Cover</span>
                <Package className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <motion.span 
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold font-mono text-white"
                >
                  {detail.kpis.days_of_cover}d
                </motion.span>
                <span className="text-[10px] text-neutral-500 font-mono">Target: &gt;14d</span>
              </div>
              <div className="text-[11px] text-neutral-400 truncate">
                Stockout projected: <span className="font-mono text-amber-400 font-semibold">{detail.kpis.stockout_date}</span>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-2 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-400 font-mono">Reorder Quantity</span>
                <RefreshCw className="w-4 h-4 text-purple-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <motion.span 
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold font-mono text-white"
                >
                  {detail.kpis.reorder_qty} units
                </motion.span>
              </div>
              <div className="text-[11px] text-neutral-400 flex items-center gap-1">
                <span>Sync to</span> 
                <button onClick={handleReorderClick} className="text-indigo-400 hover:underline inline-flex items-center gap-0.5 font-medium">
                  Approvals <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-2 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-400 font-mono">Backtest Error (MAPE)</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <motion.span 
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold font-mono text-white"
                >
                  {detail.kpis.mape}%
                </motion.span>
                <span className="text-[10px] text-emerald-400 font-mono">High Accuracy</span>
              </div>
              <div className="text-[11px] text-neutral-400">
                Validated over rolling window
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-2 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-400 font-mono">Status & Health</span>
                <ShieldAlert className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex items-center pt-1">
                {getStatusBadge(detail.kpis.status)}
              </div>
              <div className="text-[11px] text-neutral-400">
                Ops & Pricing automated guard active
              </div>
            </div>
          </div>

          {/* Line Chart with Shaded Interval Band & Animated Draw-in */}
          <div className="p-4 sm:p-6 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-4 min-w-0">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white text-sm">Demand History & 14-Day Forecast</h3>
                <p className="text-xs text-neutral-400 font-mono">{detail.sku} — {detail.name}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-indigo-500 inline-block" />
                  <span className="text-neutral-300">History</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t border-dashed border-purple-400 inline-block" />
                  <span className="text-neutral-300">Forecast</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-purple-500/20 border border-purple-500/40 inline-block rounded" />
                  <span className="text-neutral-300">Band</span>
                </div>
              </div>
            </div>

            {/* Custom SVG Line Chart */}
            <div className="relative h-64 w-full bg-neutral-950/80 rounded-xl p-4 border border-neutral-800 overflow-hidden">
              {(() => {
                const allPoints = [
                  ...detail.history.map(h => ({ units: h.units, lo: h.units, hi: h.units, type: 'history' })),
                  ...detail.forecast.map(f => ({ units: f.units, lo: f.lo, hi: f.hi, type: 'forecast' }))
                ];
                const maxVal = Math.max(...allPoints.map(p => Math.max(p.units, p.hi || p.units)), 20);
                const width = 800;
                const height = 200;
                const stepX = width / (allPoints.length - 1 || 1);

                const historyLen = detail.history.length;

                const histCoords = detail.history.map((h, i) => ({
                  x: i * stepX,
                  y: height - (h.units / maxVal) * height
                }));

                const forecastCoords = detail.forecast.map((f, i) => ({
                  x: (historyLen + i) * stepX,
                  y: height - (f.units / maxVal) * height,
                  loY: height - (f.lo / maxVal) * height,
                  hiY: height - (f.hi / maxVal) * height
                }));

                const histPath = histCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
                const forecastPath = forecastCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
                
                const confidenceArea = forecastCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.hiY}`).join(' ') +
                  forecastCoords.slice().reverse().map(c => ` L ${c.x} ${c.loY}`).join(' ') + ' Z';

                return (
                  <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => (
                      <line
                        key={idx}
                        x1="0"
                        y1={height * ratio}
                        x2={width}
                        y2={height * ratio}
                        stroke="#262626"
                        strokeDasharray="4 4"
                      />
                    ))}

                    <path
                      d={confidenceArea}
                      fill="rgba(168, 85, 247, 0.12)"
                    />

                    <motion.path
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.2, ease: "easeInOut" }}
                      d={histPath}
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    <motion.path
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.2, delay: 0.3, ease: "easeInOut" }}
                      d={forecastPath}
                      fill="none"
                      stroke="#c084fc"
                      strokeWidth="2.5"
                      strokeDasharray="6 6"
                      strokeLinecap="round"
                    />

                    {forecastCoords.length > 5 && (
                      <g>
                        <line
                          x1={forecastCoords[5].x}
                          y1="0"
                          x2={forecastCoords[5].x}
                          y2={height}
                          stroke="#ef4444"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={forecastCoords[5].x + 6}
                          y="20"
                          fill="#ef4444"
                          className="text-[10px] font-mono font-bold"
                        >
                          Stockout Date
                        </text>
                      </g>
                    )}
                  </svg>
                );
              })()}
            </div>
          </div>
        </>
      )}

      {/* Table of all SKUs sorted by risk */}
      <div className="p-4 sm:p-6 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-4 min-w-0">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white text-sm">Inventory SKU Risk Matrix</h3>
          <span className="text-xs font-mono text-neutral-400">Sorted by stockout priority</span>
        </div>

        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-left border-collapse min-w-[500px]">
            <thead>
              <tr className="border-b border-neutral-800 text-xs font-mono text-neutral-400">
                <th className="pb-3 font-medium">SKU</th>
                <th className="pb-3 font-medium">Product Name</th>
                <th className="pb-3 font-medium">Days Cover</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 text-xs">
              {summary.map((item) => (
                <tr
                  key={item.sku}
                  onClick={() => setSelectedSku(item.sku)}
                  className={`hover:bg-neutral-800/40 transition-colors cursor-pointer ${
                    selectedSku === item.sku ? 'bg-indigo-600/10 border-l-2 border-indigo-500' : ''
                  }`}
                >
                  <td className="py-3 font-mono font-bold text-white">{item.sku}</td>
                  <td className="py-3 text-neutral-200 truncate max-w-[180px]">{item.name}</td>
                  <td className="py-3 font-mono text-neutral-300">{item.days_of_cover}d</td>
                  <td className="py-3">
                    {getStatusBadge(item.chip_status || item.status)}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSku(item.sku);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-indigo-600 text-neutral-200 hover:text-white transition-all font-mono text-[11px]"
                    >
                      View Chart
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
