"use client";

import { useState } from "react";

import { SegmentedControl } from "@/components/SegmentedControl";
import { TrendChart } from "@/components/TrendChart";
import backtest from "@/data/inflation-backtest.json";
import { formatNumber, formatPercent } from "@/lib/formatters";
import { formatPeriod } from "@/lib/purchasing-power";

type Method = "survey" | "lastAnnual" | "trend";

const methods = [
  { value: "survey", label: "TCMB anketi" },
  { value: "lastAnnual", label: "Son bir yıl aynen sürerse" },
  { value: "trend", label: "Trend modeli" },
] as const;

const yearTicks = backtest.months
  .map(({ target }) => target)
  .filter((target) => target.endsWith("-01") && Number(target.slice(0, 4)) % 2 === 0);

export function ForecastChart() {
  const [method, setMethod] = useState<Method>("survey");
  const name = methods.find(({ value }) => value === method)!.label;
  const tooLow = backtest.months.filter((month) => month[method] < month.actual).length;

  return (
    <>
      <SegmentedControl
        label="Grafikte gösterilecek tahmin"
        name="forecast-method"
        options={methods}
        value={method}
        onValueChange={setMethod}
      />
      <p className="mt-4 mb-5 max-w-[42rem] text-lg" aria-live="polite">
        {backtest.months.length} ayın <strong>{tooLow} tanesinde</strong> enflasyon bu tahminden
        yüksek çıktı.
      </p>
      <TrendChart
        label={`Yıllık TÜFE ve 12 ay önce yapılan tahmin: ${name}`}
        data={backtest.months}
        xKey="target"
        ticks={yearTicks}
        series={[
          { key: "actual", label: "Gerçekleşen yıllık TÜFE", color: "var(--foreground)" },
          { key: method, label: `12 ay önceki tahmin: ${name}`, color: "var(--chart-2)", dash: "7 4" },
        ]}
        formatX={(value) => String(value).slice(0, 4)}
        formatXLong={(value) => formatPeriod(String(value))}
        formatY={(value) => `%${formatNumber(value)}`}
        formatValue={formatPercent}
        axisWidth={56}
      />
      <details className="mt-4 max-w-[54rem]">
        <summary className="min-h-11 cursor-pointer py-2 font-medium underline underline-offset-4">
          Ay ay tablo olarak göster
        </summary>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Ay</th>
              <th scope="col">Gerçekleşen</th>
              <th scope="col">Tahmin</th>
              <th scope="col">Hata, puan</th>
            </tr>
          </thead>
          <tbody>
            {backtest.months.toReversed().map((month) => (
              <tr key={month.target}>
                <th scope="row">{formatPeriod(month.target)}</th>
                <td>{formatPercent(month.actual)}</td>
                <td>{formatPercent(month[method])}</td>
                <td>{formatNumber(Math.abs(month[method] - month.actual), 1, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
