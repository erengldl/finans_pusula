import inflationData from "@/data/inflation.json";
import { formatNumber } from "@/lib/formatters";

const monthNames = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

const cpi: Record<string, number> = inflationData.series.cpi.values;

export const cpiPeriods = Object.keys(cpi).sort();
export const cpiValues = cpiPeriods.map((period) => cpi[period]);

export function formatPeriod(period: string) {
  const [year, month] = period.split("-").map(Number);

  return `${monthNames[month - 1]} ${year}`;
}

/** "Kasım 2016" için "’da": ek, yılın okunuşundaki son heceye göre değişir. */
export function getYearSuffix(year: number) {
  if (year % 100 === 10 || year % 100 === 30) {
    return "’da";
  }

  return ["’de", "’de", "’de", "’te", "’te", "’te", "’da", "’de", "’de", "’da"][year % 10];
}

/** Paranın bugünkü alım gücü, kenara konduğu ayın fiyatlarıyla. */
export function getPurchasingPower(amount: number, index: number) {
  const share = cpiValues[index] / cpiValues[cpiValues.length - 1];

  return { value: amount * share, share, priceMultiple: 1 / share };
}

export function describePriceChange(priceMultiple: number) {
  if (priceMultiple >= 2) {
    return `${formatNumber(priceMultiple, 1)}\u00a0katına çıktı`;
  }

  return priceMultiple > 1 ? `%${formatNumber((priceMultiple - 1) * 100)} arttı` : "değişmedi";
}
