import React from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

export type ChartType = "bar" | "line" | "pie";

type Props = { type: ChartType; data: any[]; xKey: string; yKey: string };

const COLORS = ["#0f766e", "#1d4ed8", "#9333ea", "#f97316", "#e11d48", "#22c55e"];
// Short axis labels (2.5M, 40K) so large numbers are not cut off.
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const tick = (v: number) => compact.format(v);

const ResultChart: React.FC<Props> = ({ type, data, xKey, yKey }) => (
  <ResponsiveContainer width="100%" height="100%">
    {type === "bar" ? (
      <BarChart data={data}>
        <XAxis dataKey={xKey} />
        <YAxis tickFormatter={tick} />
        <Tooltip />
        <Legend />
        <Bar dataKey={yKey} fill="#0f766e" />
      </BarChart>
    ) : type === "line" ? (
      <LineChart data={data}>
        <XAxis dataKey={xKey} />
        <YAxis tickFormatter={tick} />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey={yKey} stroke="#1d4ed8" />
      </LineChart>
    ) : (
      <PieChart>
        <Tooltip />
        <Legend />
        <Pie data={data} dataKey={yKey} nameKey={xKey} label>
          {data.map((_, idx) => (
            <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
          ))}
        </Pie>
      </PieChart>
    )}
  </ResponsiveContainer>
);

export default ResultChart;
