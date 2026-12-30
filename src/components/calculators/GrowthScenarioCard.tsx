import type { ChecklistSummary } from "@/components/SavingsChecklistPdf";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateTimeLabel, formatPercent } from "@/lib/formatters";
import {
  getInvestmentReferenceInstrument,
  referenceSnapshotMeta,
} from "@/lib/reference-data";
import type { RegularGrowthFormValues, TargetGrowthFormValues } from "@/lib/validation";

type GrowthScenario = {
  values: RegularGrowthFormValues | TargetGrowthFormValues;
  instrumentId?: string;
};

function getContributionModelLabel({ values }: GrowthScenario) {
  const rate = formatPercent(values.contributionIncreaseRate ?? 0);

  if (values.contributionIncreaseType === "annual_february") {
    return `Yılda 1 kez ${rate} artış`;
  }

  if (values.contributionIncreaseType === "semiannual_february_july") {
    return `Yılda 2 kez ${rate} artış`;
  }

  return "Aylık tutar sabit";
}

function getContributionTimingLabel({ values }: GrowthScenario) {
  return values.contributionTiming === "beginning" ? "Ay başında" : "Ay sonunda";
}

function getScenarioLabel({ instrumentId }: GrowthScenario) {
  return instrumentId ? "Örnek hesaplama" : "Senin hesaplaman";
}

/** Aylık takip planı ve PDF için iki modda da aynı olan alanlar. */
export function getSharedRoadmapSummary(scenario: GrowthScenario, customScenarioDetail: string) {
  const { values, instrumentId } = scenario;
  const instrument = getInvestmentReferenceInstrument(instrumentId);

  return {
    firstMonthlyContribution: values.monthlyContribution,
    annualRate: values.annualRate,
    inflationEnabled: values.includeInflation,
    inflationRate: values.inflationRate,
    contributionTimingLabel: getContributionTimingLabel(scenario),
    contributionModel: getContributionModelLabel(scenario),
    scenarioLabel: getScenarioLabel(scenario),
    scenarioDetail: instrument
      ? `${instrument.label} referans varsayımı`
      : customScenarioDetail,
    referenceSource: referenceSnapshotMeta.snapshotLabel,
    generatedAtLabel: formatDateTimeLabel(referenceSnapshotMeta.generatedAt),
  } satisfies Partial<ChecklistSummary>;
}

export function GrowthScenarioCard(scenario: GrowthScenario) {
  const { values, instrumentId } = scenario;
  const instrument = getInvestmentReferenceInstrument(instrumentId);

  return (
    <Card className="border-primary/20 bg-secondary/35">
      <CardHeader>
        <CardTitle>{getScenarioLabel(scenario)}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm leading-6 text-muted-foreground">
        <p>
          {instrumentId
            ? "Bir referans enstrüman seçildiği için sonuç örnek veriyle gösteriliyor."
            : "Sonuç doğrudan senin girdiğin oran ve tutarlardan üretiliyor."}
        </p>
        <p>Katkı zamanı: {getContributionTimingLabel(scenario)}</p>
        <p>
          Aylık katkı modeli:{" "}
          {getContributionModelLabel(scenario)}
        </p>
        <p>
          Enflasyon varsayımı:{" "}
          {values.includeInflation ? formatPercent(values.inflationRate ?? 0) : "Kapalı"}
        </p>
        {instrument ? <p>Referans enstrüman: {instrument.label}</p> : null}
      </CardContent>
    </Card>
  );
}
