import React, { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type Props = {
  columns: string[];
  rows: any[];
};

type ChartType = "bar" | "line" | "pie";

const COLORS = ["#0f766e", "#1d4ed8", "#9333ea", "#f97316", "#e11d48", "#22c55e"];

const ChartPanel: React.FC<Props> = ({ columns, rows }) => {
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [xCol, setXCol] = useState("");
  const [yCol, setYCol] = useState("");

  const chartData = useMemo(() => {
    if (!xCol || !yCol || !rows.length) return [];
    const groups: Record<string, number[]> = {};
    rows.forEach(r => {
      const key = String(r[xCol] ?? "Unknown");
      const num = Number(r[yCol]);
      if (Number.isNaN(num)) return;
      if (!groups[key]) groups[key] = [];
      groups[key].push(num);
    });
    return Object.entries(groups).map(([key, values]) => {
      const sum = values.reduce((a, v) => a + v, 0);
      const avg = sum / values.length;
      return { [xCol]: key, [yCol]: sum, [`${yCol}_avg`]: avg };
    });
  }, [rows, xCol, yCol]);

  const hasData = chartData.length > 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3 space-y-3">
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-200">Chart</span>
        <select
          className="border rounded px-1 py-0.5 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
          value={chartType}
          onChange={e => setChartType(e.target.value as ChartType)}
        >
          <option value="bar">Bar</option>
          <option value="line">Line</option>
          <option value="pie">Pie</option>
        </select>
        <select
          className="border rounded px-1 py-0.5 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
          value={xCol}
          onChange={e => setXCol(e.target.value)}
        >
          <option value="">X axis (category)</option>
          {columns.map(c => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="border rounded px-1 py-0.5 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
          value={yCol}
          onChange={e => setYCol(e.target.value)}
        >
          <option value="">Y axis (numeric)</option>
          {columns.map(c => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

            <div className="h-64">
        {!hasData ? (
          <p className="text-xs text-slate-500">
            Select X and Y columns with numeric values to see a chart.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "bar" ? (
              <BarChart data={chartData}>
                <XAxis dataKey={xCol} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey={yCol} fill="#0f766e" />
              </BarChart>
            ) : chartType === "line" ? (
              <LineChart data={chartData}>
                <XAxis dataKey={xCol} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey={yCol} stroke="#1d4ed8" />
              </LineChart>
            ) : (
              <PieChart>
                <Tooltip />
                <Legend />
                <Pie data={chartData} dataKey={yCol} nameKey={xCol} label>
                  {chartData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default ChartPanel;