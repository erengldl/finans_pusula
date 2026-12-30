import type { GrowthKind } from "@/lib/finance";

export type GrowthCalculatorConfig = {
  title: string;
  formTitle: string;
  initialLabel: string;
  monthlyLabel: string;
  rateLabel: string;
  totalValueLabel: string;
  profitLabel: string;
};

export const growthConfigs: Record<GrowthKind, GrowthCalculatorConfig> = {
  compound: {
    title: "Faizli birikim",
    formTitle: "Birikim planı",
    initialLabel: "Başlangıç birikimi",
    monthlyLabel: "Her ay eklenecek tutar",
    rateLabel: "Yıllık getiri oranı",
    totalValueLabel: "Plan sonu toplam",
    profitLabel: "Kazanılan getiri",
  },
  simple: {
    title: "Basit faiz",
    formTitle: "Basit faiz planı",
    initialLabel: "Başlangıç birikimi",
    monthlyLabel: "Her ay eklenecek tutar",
    rateLabel: "Yıllık basit faiz oranı",
    totalValueLabel: "Plan sonu toplam",
    profitLabel: "Kazanılan faiz",
  },
  investment: {
    title: "Yatırım planı",
    formTitle: "Yatırım planı",
    initialLabel: "Başlangıç yatırımı",
    monthlyLabel: "Her ay yatırılacak tutar",
    rateLabel: "Yıllık getiri varsayımı",
    totalValueLabel: "Plan sonu tahmini toplam",
    profitLabel: "Tahmini getiri",
  },
};

/** İki birikim formunun ortak başlangıç değerleri. */
export const growthDefaults = {
  startMonth: new Date().getMonth() + 1,
  startYear: new Date().getFullYear(),
  contributionTiming: "end",
  contributionIncreaseType: "none",
  includeInflation: false,
} as const;

export const growthResetValues = {
  ...growthDefaults,
  monthlyContribution: "",
  annualRate: "",
  contributionIncreaseRate: "",
  inflationRate: "",
} as const;
