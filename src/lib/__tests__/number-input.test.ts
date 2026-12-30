import { describe, expect, it } from "vitest";

import { formatNumberInput, parseTurkishNumber } from "@/components/NumberInput";
import { formatCompactCurrency } from "@/lib/formatters";

describe("Turkish number input", () => {
  it("groups thousands while typing and reads them back", () => {
    expect(formatNumberInput("1250000")).toBe("1.250.000");
    expect(formatNumberInput("1.250.0005")).toBe("12.500.005");
    expect(formatNumberInput("007")).toBe("7");
    expect(formatNumberInput("-5a")).toBe("5");
    expect(parseTurkishNumber("1.250.000")).toBe(1_250_000);
  });

  it("keeps the kuruş of an amount instead of multiplying it", () => {
    expect(formatNumberInput("10.000,00")).toBe("10.000,00");
    expect(formatNumberInput("1500,505")).toBe("1.500,50");
    expect(formatNumberInput(",5")).toBe("0,5");
    expect(parseTurkishNumber("1.500,50")).toBe(1500.5);

    // Tuş tuş yazarken virgül kaybolursa kuruş liraya karışır.
    const typed = [..."1500,50"].reduce((text, key) => formatNumberInput(text + key), "");
    expect(typed).toBe("1.500,50");
  });

  it("accepts a comma or the keyboard's dot as the decimal mark", () => {
    expect(formatNumberInput("4,253", 2)).toBe("4,25");
    expect(formatNumberInput("4.2", 2)).toBe("4,2");
    expect(formatNumberInput(",5", 2)).toBe("0,5");
    expect(parseTurkishNumber("4,25")).toBe(4.25);
    expect(parseTurkishNumber("4,")).toBe(4);
  });

  it("treats an empty field as missing, not zero", () => {
    expect(formatNumberInput("")).toBe("");
    expect(parseTurkishNumber("")).toBeUndefined();
  });

  it("writes axis labels with unambiguous units", () => {
    expect([0, 950, 800_000, 1_200_000, 3_000_000_000].map(formatCompactCurrency)).toEqual([
      "0\u00a0TL",
      "950\u00a0TL",
      "800 bin\u00a0TL",
      "1,2 mn\u00a0TL",
      "3 mr\u00a0TL",
    ]);
  });
});
