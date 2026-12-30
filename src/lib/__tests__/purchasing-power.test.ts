import { describe, expect, it } from "vitest";

import inflationData from "@/data/inflation.json";
import {
  cpiPeriods,
  describePriceChange,
  formatPeriod,
  getPurchasingPower,
  getYearSuffix,
} from "@/lib/purchasing-power";

describe("purchasing power", () => {
  it("deflates an old amount with the CPI ratio", () => {
    const { values } = inflationData.series.cpi;
    const index = cpiPeriods.indexOf("2016-11");
    const last = values[cpiPeriods.at(-1) as keyof typeof values];
    const { value, priceMultiple } = getPurchasingPower(10_000, index);

    expect(value).toBeCloseTo((10_000 * values["2016-11"]) / last, 6);
    expect(value * priceMultiple).toBeCloseTo(10_000, 6);
  });

  it("keeps the full value in the latest month", () => {
    const { value, share } = getPurchasingPower(10_000, cpiPeriods.length - 1);

    expect(value).toBe(10_000);
    expect(share).toBe(1);
    expect(describePriceChange(1)).toBe("değişmedi");
  });

  it("writes Turkish dates with the right suffix", () => {
    expect(formatPeriod("2016-11")).toBe("Kasım 2016");
    // iki bin beş-te, altı-da, dokuz-da, on-da, on üç-te, on altı-da, yirmi-de, yirmi dört-te
    const suffixes = [2005, 2006, 2009, 2010, 2013, 2016, 2020, 2024].map(getYearSuffix);

    expect(suffixes).toEqual(["’te", "’da", "’da", "’da", "’te", "’da", "’de", "’te"]);
  });

  it("describes price changes as a multiple only when it is easier to read", () => {
    expect(describePriceChange(15.74)).toBe("15,7\u00a0katına çıktı");
    expect(describePriceChange(1.301)).toBe("%30 arttı");
  });
});
