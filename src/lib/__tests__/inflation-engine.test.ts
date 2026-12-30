import { describe, expect, it } from "vitest";

import backtest from "@/data/inflation-backtest.json";
import inflationData from "@/data/inflation.json";
import {
  getIndexChange,
  getInflationModelById,
  isInflationDataStale,
  turkeyInflationSnapshot,
} from "@/lib/inflation-engine";

describe("inflation data", () => {
  it("reproduces the rates TÜİK published for May 2026 and October 2022", () => {
    const { cpi, coreB } = inflationData.series;

    expect(getIndexChange(cpi.values, "2026-05", 1)).toBe(1.71);
    expect(getIndexChange(cpi.values, "2026-05", 12)).toBe(32.61);
    expect(getIndexChange(coreB.values, "2026-05", 12)).toBe(31.3);
    expect(getIndexChange(cpi.values, "2022-10", 1)).toBe(3.54);
    expect(getIndexChange(cpi.values, "2022-10", 12)).toBe(85.51);
  });

  it("feeds the models from the latest month in the data file", () => {
    const expectations = Object.values(inflationData.series.marketExpectation12m.values);

    expect(getInflationModelById("market-expectation")?.annualRate).toBe(expectations.at(-1));
    expect(getInflationModelById("official-cpi")?.annualRate).toBe(
      turkeyInflationSnapshot.officialAnnualRate,
    );
    expect(getInflationModelById("smoothed-trend")?.annualRate).toBeGreaterThan(0);
  });

  it("uses the same formulas as the Python backtest", () => {
    expect(getInflationModelById("official-cpi")?.annualRate).toBe(
      backtest.currentForecasts.lastAnnual,
    );
    expect(getInflationModelById("smoothed-trend")?.annualRate).toBe(
      backtest.currentForecasts.trend,
    );
  });

  it("warns only after the next CPI release has had time to arrive", () => {
    expect(isInflationDataStale(new Date("2026-12-30T12:00:00Z"), "2026-11")).toBe(false);
    expect(isInflationDataStale(new Date("2027-01-09T12:00:00Z"), "2026-11")).toBe(false);
    expect(isInflationDataStale(new Date("2027-01-10T12:00:00Z"), "2026-11")).toBe(true);
    expect(isInflationDataStale(new Date("2027-01-10T12:00:00Z"), "2026-12")).toBe(false);
  });
});
