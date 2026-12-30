import loanRates from "@/data/loan-rates.json";
import { annualEffectiveRateToMonthlyRate, type LoanType } from "@/lib/finance";
import { formatDateLabel } from "@/lib/formatters";

export type LoanReferenceRate = {
  loanType: LoanType;
  label: string;
  annualEffectiveRate: number;
  averageMonthlyRate: number;
  typicalFees: number;
  updatedAt: string;
  sourceLabel: string;
  sourceUrl?: string;
  note: string;
  seriesCode?: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const loanRateDate = `${loanRates.weekEnding}T12:00:00+03:00`;

export const loanRateWeekLabel = `${formatDateLabel(loanRateDate)} haftası`;

/** Üç aya kadar vadeli TL mevduatın ortalaması. TCMB bunu da yıllık bileşik ve vergi öncesi yayımlar. */
export const averageDepositRate = loanRates.rates.deposit.annualEffectiveRate;

/** BDDK'nın 17.12.2026 tarihli 11620 sayılı kararı. Taşıt ve konut kredisinin sınırı burada yok. */
export function getPersonalLoanMaxMonths(principal: number) {
  return principal <= 250_000 ? 36 : 24;
}

/** 45 gün, ayda bir güncellemeye ve TCMB'nin bir haftalık yayın gecikmesine yeter. */
export function isLoanRateStale(now: Date, rateDate = loanRateDate) {
  return now.getTime() - new Date(rateDate).getTime() > 45 * DAY_MS;
}

/** TCMB oranı yıllık efektif yayımlar. 12'ye bölmek aylık faizi yüksek gösterirdi. */
function getTcmbRate(loanType: LoanType) {
  const { code, annualEffectiveRate } = loanRates.rates[loanType];

  return {
    annualEffectiveRate,
    averageMonthlyRate:
      Math.round(annualEffectiveRateToMonthlyRate(annualEffectiveRate) * 10_000) / 100,
    updatedAt: loanRateDate,
    sourceLabel: `TCMB, ${loanRateWeekLabel}`,
    sourceUrl: loanRates.sourceUrl,
    seriesCode: code,
  };
}

export const loanReferenceRatesSeed: LoanReferenceRate[] = [
  {
    loanType: "personal",
    label: "İhtiyaç Kredisi",
    ...getTcmbRate("personal"),
    typicalFees: 3500,
    note: "Hızlı karşılaştırma için kullanılır; bankadan bankaya değişebilir.",
  },
  {
    loanType: "vehicle",
    label: "Taşıt Kredisi",
    ...getTcmbRate("vehicle"),
    typicalFees: 4200,
    note: "Ekspertiz, kasko ve ek masraflar ayrıca değişebilir.",
  },
  {
    loanType: "mortgage",
    label: "Konut Kredisi",
    ...getTcmbRate("mortgage"),
    typicalFees: 7500,
    note: "Ekspertiz, tapu ve bankaya özel ek koşullar dahil olmayabilir.",
  },
];

export function getSeedLoanReferenceRate(loanType: LoanType) {
  return loanReferenceRatesSeed.find((item) => item.loanType === loanType) ?? loanReferenceRatesSeed[0];
}
