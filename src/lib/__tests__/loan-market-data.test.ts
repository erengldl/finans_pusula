import { describe, expect, it } from "vitest";

import loanRates from "@/data/loan-rates.json";
import {
  getPersonalLoanMaxMonths,
  isLoanRateStale,
  loanReferenceRatesSeed,
} from "@/lib/loan-market-data";

describe("TCMB loan rates", () => {
  it("converts the published annual effective rate to a compounding monthly rate", () => {
    for (const rate of loanReferenceRatesSeed) {
      const published = loanRates.rates[rate.loanType].annualEffectiveRate;
      const compounded = (Math.pow(1 + rate.averageMonthlyRate / 100, 12) - 1) * 100;

      expect(rate.annualEffectiveRate).toBe(published);
      // İki haneye yuvarlanan aylık oran yıllıkta en çok 0,1 puan sapar.
      expect(Math.abs(compounded - published)).toBeLessThan(0.1);
    }
  });

  it("warns only after the rate is more than 45 days old", () => {
    const weekEnding = "2026-12-18T12:00:00+03:00";

    expect(isLoanRateStale(new Date("2027-02-01T09:00:00Z"), weekEnding)).toBe(false);
    expect(isLoanRateStale(new Date("2027-02-01T09:00:01Z"), weekEnding)).toBe(true);
  });

  it("shortens the longest personal loan term above 250.000 TL", () => {
    expect(getPersonalLoanMaxMonths(250_000)).toBe(36);
    expect(getPersonalLoanMaxMonths(250_000.01)).toBe(24);
  });
});
