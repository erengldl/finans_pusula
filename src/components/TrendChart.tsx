"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useIsClient } from "@/lib/use-is-client";

type Series = {
  key: string;
  label: string;
  color: string;
  dash?: string;
};

type TrendChartProps = {
  /** Ekran okuyucu için grafiğin ne anlattığı. Değerlerin tablosu sayfada ayrıca durur. */
  label: string;
  data: ReadonlyArray<Record<string, number | string | undefined>>;
  xKey: string;
  ticks?: Array<string | number>;
  series: Series[];
  formatX: (value: string | number) => string;
  formatXLong?: (value: string | number) => string;
  formatY: (value: number) => string;
  formatValue: (value: number) => string;
  axisWidth?: number;
};

export function TrendChart({
  label,
  data,
  xKey,
  ticks,
  series,
  formatX,
  formatXLong = formatX,
  formatY,
  formatValue,
  axisWidth = 88,
}: TrendChartProps) {
  const isClient = useIsClient();

  return (
    <figure aria-label={label} className="min-w-0">
      <ul className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-base">
        {series.map(({ key, label: name, color, dash }) => (
          <li key={key} className="flex items-center gap-2">
            <svg width="26" height="4" aria-hidden>
              <line x2="26" y1="2" y2="2" stroke={color} strokeWidth="3" strokeDasharray={dash} />
            </svg>
            {name}
          </li>
        ))}
      </ul>
      <div className="h-72 w-full sm:h-80">
        {isClient ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data as Record<string, number>[]}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey={xKey}
                ticks={ticks}
                tickFormatter={formatX}
                tickLine={false}
                axisLine={{ stroke: "var(--input)" }}
                tickMargin={8}
                minTickGap={28}
                tick={{ fill: "var(--muted-foreground)", fontSize: 15 }}
              />
              <YAxis
                width={axisWidth}
                tickFormatter={formatY}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 15 }}
              />
              <Tooltip
                formatter={(value, name) => [formatValue(Number(value)), name]}
                labelFormatter={(value) => formatXLong(value as string | number)}
                cursor={{ stroke: "var(--foreground)", strokeWidth: 1 }}
                itemStyle={{ color: "var(--card-foreground)", padding: 0 }}
                labelStyle={{ fontWeight: 600 }}
                contentStyle={{
                  background: "var(--card)",
                  color: "var(--card-foreground)",
                  borderColor: "var(--input)",
                  borderRadius: 6,
                  fontSize: 16,
                }}
              />
              {series.map(({ key, label: name, color, dash }) => (
                <Line
                  key={key}
                  dataKey={key}
                  name={name}
                  type="linear"
                  stroke={color}
                  strokeWidth={2.5}
                  strokeDasharray={dash}
                  dot={false}
                  activeDot={{ r: 5, stroke: "var(--background)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        ) : null}
      </div>
    </figure>
  );
}
