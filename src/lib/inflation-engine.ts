import backtest from "@/data/inflation-backtest.json";
import inflationData from "@/data/inflation.json";
import { annualEffectiveRateToMonthlyRate } from "@/lib/finance";
import { formatNumber } from "@/lib/formatters";

type MonthlySeries = Record<string, number>;

export type InflationModelFamily =
  | "official_cpi"
  | "expectation"
  | "smoothing"
  | "hybrid";

export type InflationModelDefinition = {
  id: string;
  label: string;
  shortLabel: string;
  family: InflationModelFamily;
  annualRate: number;
  monthlyEquivalentRate: number;
  formulaLabel: string;
  sourceLabel: string;
  sourceUrl: string;
  updatedAt: string;
  description: string;
  pastErrorLabel: string;
};

const roundToTwo = (value: number) => Math.round(value * 100) / 100;

function annualizeMonthlyRate(monthlyRate: number) {
  return roundToTwo((Math.pow(1 + monthlyRate / 100, 12) - 1) * 100);
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function blendRates(primary: number, secondary: number, primaryWeight: number) {
  return roundToTwo(primary * primaryWeight + secondary * (1 - primaryWeight));
}

function shiftPeriod(period: string, months: number) {
  const [year, month] = period.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1 + months, 1)).toISOString().slice(0, 7);
}

function getLatestPeriod(series: MonthlySeries) {
  return Object.keys(series).sort().at(-1)!;
}

function formatPeriod(period: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${period}-01T00:00:00Z`));
}

/** Endeksin verilen aydaki yüzde değişimi: months 1 ise aylık, 12 ise yıllık. */
export function getIndexChange(series: MonthlySeries, period: string, months: number) {
  return roundToTwo((series[period] / series[shiftPeriod(period, -months)] - 1) * 100);
}

const cpi: MonthlySeries = inflationData.series.cpi.values;
const coreB: MonthlySeries = inflationData.series.coreB.values;
const marketExpectation: MonthlySeries = inflationData.series.marketExpectation12m.values;
const realSectorExpectation: MonthlySeries = inflationData.series.realSectorExpectation12m.values;

const cpiPeriod = getLatestPeriod(cpi);
const marketPeriod = getLatestPeriod(marketExpectation);
const realSectorPeriod = getLatestPeriod(realSectorExpectation);

export const turkeyInflationSnapshot = {
  capturedAt: inflationData.updatedAt,
  sourceLabel: inflationData.source,
  cpiPeriodLabel: formatPeriod(cpiPeriod),
  officialReleaseLabel: `TÜİK ${formatPeriod(cpiPeriod)} TÜFE`,
  officialMonthlyRate: getIndexChange(cpi, cpiPeriod, 1),
  officialAnnualRate: getIndexChange(cpi, cpiPeriod, 12),
  coreBAnnualRate: getIndexChange(coreB, getLatestPeriod(coreB), 12),
  marketExpectation12m: marketExpectation[marketPeriod],
  realSectorExpectation12m: realSectorExpectation[realSectorPeriod],
};

/** TÜİK bir ayın TÜFE'sini sonraki ayın başında yayımlar, ayın 10'una kadar güncelleme payı var. */
export function isInflationDataStale(now: Date, latestPeriod = cpiPeriod) {
  const currentPeriod = now.toISOString().slice(0, 7);
  const expectedPeriod = shiftPeriod(currentPeriod, now.getUTCDate() >= 10 ? -1 : -2);

  return latestPeriod < expectedPeriod;
}

function getPastErrorLabel(method: keyof typeof backtest.periods.all.methods) {
  const { firstTarget, lastTarget, methods } = backtest.periods.all;

  return `Geçmişte 12 ay sonrasını ortalama ${formatNumber(methods[method].meanAbsoluteError, 1)} puan ıskaladı (${formatPeriod(firstTarget)} - ${formatPeriod(lastTarget)})`;
}

export function getInflationModelCatalog(): InflationModelDefinition[] {
  const recentThreeMonthMonthlyAverage = average(
    [0, -1, -2].map((offset) => getIndexChange(cpi, shiftPeriod(cpiPeriod, offset), 1)),
  );
  const recentThreeMonthAnnualized = annualizeMonthlyRate(
    recentThreeMonthMonthlyAverage,
  );
  const officialAnnual = turkeyInflationSnapshot.officialAnnualRate;
  const smoothedTrendAnnual = blendRates(officialAnnual, recentThreeMonthAnnualized, 0.6);

  return [
    {
      id: "market-expectation",
      label: "TCMB piyasa beklentisi",
      shortLabel: "Beklenti",
      family: "expectation",
      annualRate: turkeyInflationSnapshot.marketExpectation12m,
      monthlyEquivalentRate: roundToTwo(
        annualEffectiveRateToMonthlyRate(
          turkeyInflationSnapshot.marketExpectation12m,
        ) * 100,
      ),
      formulaLabel: "12 ay sonrası piyasa katılımcıları beklentisi",
      sourceLabel: `TCMB Piyasa Katılımcıları Anketi, ${formatPeriod(marketPeriod)}`,
      sourceUrl:
        "https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB%2BTR/Main%2BMenu/Istatistikler/Egilim%2BAnketleri/Piyasa%2BKatilimcilari%2BAnketi/",
      updatedAt: turkeyInflationSnapshot.capturedAt,
      description:
        "Kısa ve orta vadede daha hızlı normalleşme bekleyen baz dışı yumuşama senaryosu.",
      pastErrorLabel: getPastErrorLabel("survey"),
    },
    {
      id: "official-cpi",
      label: "Son gerçekleşen resmi TÜFE",
      shortLabel: "Resmi TÜFE",
      family: "official_cpi",
      annualRate: officialAnnual,
      monthlyEquivalentRate: roundToTwo(annualEffectiveRateToMonthlyRate(officialAnnual) * 100),
      formulaLabel: "Son gerçekleşen yıllık TÜFE",
      sourceLabel: `TÜİK TÜFE, ${formatPeriod(cpiPeriod)}`,
      sourceUrl: inflationData.sourceUrl,
      updatedAt: turkeyInflationSnapshot.capturedAt,
      description:
        "En son yayımlanan resmi yıllık TÜFE oranını doğrudan baz alan referans katman.",
      pastErrorLabel: getPastErrorLabel("lastAnnual"),
    },
    {
      id: "smoothed-trend",
      label: "Düzgünleştirilmiş trend",
      shortLabel: "Trend",
      family: "smoothing",
      annualRate: smoothedTrendAnnual,
      monthlyEquivalentRate: roundToTwo(
        annualEffectiveRateToMonthlyRate(smoothedTrendAnnual) * 100,
      ),
      formulaLabel: "0,6 x yıllık TÜFE + 0,4 x 3 aylık yıllıklandırılmış trend",
      sourceLabel: `TÜİK TÜFE + trend modeli, ${formatPeriod(cpiPeriod)}`,
      sourceUrl: inflationData.sourceUrl,
      updatedAt: turkeyInflationSnapshot.capturedAt,
      description:
        "Son resmi oranla yakın dönem aylık ivmeyi birlikte okuyarak daha dengeli orta senaryo üretir.",
      pastErrorLabel: getPastErrorLabel("trend"),
    },
    {
      id: "sticky-sector",
      label: "Katı fiyatlama stresi",
      shortLabel: "Stres",
      family: "hybrid",
      annualRate: turkeyInflationSnapshot.realSectorExpectation12m,
      monthlyEquivalentRate: roundToTwo(
        annualEffectiveRateToMonthlyRate(
          turkeyInflationSnapshot.realSectorExpectation12m,
        ) * 100,
      ),
      formulaLabel: "12 ay sonrası reel sektör enflasyon beklentisi",
      sourceLabel: `TCMB Sektörel Enflasyon Beklentileri, ${formatPeriod(realSectorPeriod)}`,
      sourceUrl:
        "https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB%2BTR/Main%2BMenu/Istatistikler/Egilim%2BAnketleri/Sektorel%2BEnflasyon%2BBeklentileri/",
      updatedAt: turkeyInflationSnapshot.capturedAt,
      description:
        "Fiyatlama davranışının daha katı kaldığı ve hedeflerin nominal olarak daha hızlı büyüdüğü üst bant.",
      pastErrorLabel: "Geçmiş hatası henüz ölçülmedi",
    },
  ];
}

const backtestMethods = [
  { id: "smoothed-trend", method: "trend", label: "Trend modeli" },
  { id: "official-cpi", method: "lastAnnual", label: "Son bir yıl aynen sürerse" },
  { id: "market-expectation", method: "survey", label: "TCMB anketi" },
] as const;

/** Geçmiş hatası ölçülmüş üç tahmin. Arayüz yalnızca bunları önerir. */
export const inflationEstimates = backtestMethods.map(({ id, method, label }) => ({
  id: id as string,
  method,
  label,
  annualRate: getInflationModelById(id)!.annualRate,
  meanAbsoluteError: backtest.periods.all.methods[method].meanAbsoluteError,
}));

export function getInflationModelById(id: string) {
  return getInflationModelCatalog().find((item) => item.id === id);
}

export function getDefaultTurkeyInflationRate() {
  return getInflationModelById("smoothed-trend")?.annualRate ?? turkeyInflationSnapshot.officialAnnualRate;
}

export function getInflationReferenceHeadline() {
  return `${turkeyInflationSnapshot.officialReleaseLabel}: aylık %${turkeyInflationSnapshot.officialMonthlyRate.toFixed(2).replace(".", ",")} / yıllık %${turkeyInflationSnapshot.officialAnnualRate.toFixed(2).replace(".", ",")}`;
}

export function getInflationModelSummaryLine() {
  return `${getInflationReferenceHeadline()}. Karşılaştırma bandı TCMB ${formatPeriod(marketPeriod)} beklentileri ve son 3 aylık TÜFE trendi ile üretilir.`;
}
