"use client";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { useId } from "react";
export function Trend({
  data,
  label,
}: {
  data: { date: string; count: number }[];
  label: string;
}) {
  const grad = useId().replace(/:/g, "");
  return (
    <div
      className="chart"
      role="img"
      aria-label={
        label +
        ". " +
        data.reduce((n, r) => n + r.count, 0) +
        " total over the displayed period."
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ left: -18, right: 12, top: 10, bottom: 0 }}
        >
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00f5d4" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#00f5d4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#26283a" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: "#94a3b8", fontSize: 12 }}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#94a3b8", fontSize: 12 }}
          />
          <Tooltip
            contentStyle={{
              background: "#111629",
              border: "1px solid #323953",
              borderRadius: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            name={label}
            stroke="#00f5d4"
            fill={"url(#" + grad + ")"}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
