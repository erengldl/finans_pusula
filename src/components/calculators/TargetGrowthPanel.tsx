"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";

import { CurrencyInput } from "@/components/CurrencyInput";
import { DonutChart } from "@/components/DonutChart";
import { InflationForecastPanel } from "@/components/InflationForecastPanel";
import { InvestmentForecastPanel } from "@/components/InvestmentForecastPanel";
import { MonthlyRoadmap } from "@/components/MonthlyRoadmap";
import { ResultCard } from "@/components/ResultCard";
import { SimpleLineChart } from "@/components/SimpleLineChart";
import { CalculationEmptyState } from "@/components/calculators/CalculationEmptyState";
import { SectionCard } from "@/components/calculators/SectionCard";
import { GrowthPlanForm } from "@/components/calculators/GrowthPlanForm";
import {
  GrowthScenarioCard,
  getSharedRoadmapSummary,
} from "@/components/calculators/GrowthScenarioCard";
import {
  growthConfigs,
  growthDefaults,
  growthResetValues,
} from "@/components/calculators/growth-config";
import {
  calculateTargetGrowth,
  type GrowthKind,
  type TargetGrowthResult,
} from "@/lib/finance";
import { optionalNumberField, toGrowthInput } from "@/lib/form-utils";
import { formatCurrency, formatDurationFromMonths } from "@/lib/formatters";
import { useCalculation } from "@/lib/use-calculation";
import {
  targetGrowthSchema,
  type TargetGrowthFormInput,
  type TargetGrowthFormValues,
} from "@/lib/validation";

export function TargetGrowthPanel({ kind }: { kind: GrowthKind }) {
  const [selectedInstrumentId, setSelectedInstrumentId] = useState<string>();
  const form = useForm<TargetGrowthFormInput, undefined, TargetGrowthFormValues>({
    resolver: zodResolver(targetGrowthSchema),
    defaultValues: growthDefaults,
  });
  const {
    register,
    formState: { errors },
  } = form;
  const { calculation, isCalculating, submit, clear } = useCalculation(
    (values: TargetGrowthFormValues) => ({
      values,
      result: calculateTargetGrowth(kind, toGrowthInput(values)),
      instrumentId: selectedInstrumentId,
    }),
  );

  function onClear() {
    form.reset({ ...growthResetValues, targetAmount: "", currentAmount: "" });
    clear();
    setSelectedInstrumentId(undefined);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <FormProvider {...form}>
        <GrowthPlanForm
          kind={kind}
          title="Hedef planı"
          rateLabel={growthConfigs[kind].rateLabel}
          isCalculating={isCalculating}
          onSubmit={form.handleSubmit(submit)}
          onClear={onClear}
          selectedInstrumentId={selectedInstrumentId}
          onInstrumentChange={setSelectedInstrumentId}
          amountFields={
            <>
              <CurrencyInput
                id="targetAmount"
                label="Ulaşmak istediğin tutar"
                placeholder="1.000.000 TL"
                error={errors.targetAmount?.message}
                {...register("targetAmount", optionalNumberField)}
              />
              <CurrencyInput
                id="currentAmount"
                label="Bugünkü birikimin"
                placeholder="250.000 TL"
                error={errors.currentAmount?.message}
                {...register("currentAmount", optionalNumberField)}
              />
              <CurrencyInput
                id="monthlyContribution"
                label={
                  kind === "investment" ? "Her ay yatiracagin tutar" : "Her ay ekleyecegin tutar"
                }
                placeholder="5.000 TL"
                error={errors.monthlyContribution?.message}
                {...register("monthlyContribution", optionalNumberField)}
              />
            </>
          }
        />
      </FormProvider>

      <div className="flex min-w-0 flex-col gap-6">
        {calculation ? (
          <TargetGrowthResults kind={kind} {...calculation} />
        ) : (
          <CalculationEmptyState />
        )}
      </div>
    </div>
  );
}

function TargetGrowthResults({
  kind,
  values,
  result,
  instrumentId,
}: {
  kind: GrowthKind;
  values: TargetGrowthFormValues;
  result: TargetGrowthResult;
  instrumentId?: string;
}) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <>
      <GrowthScenarioCard values={values} instrumentId={instrumentId} />

      <section className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <ResultCard
          label="Hedefe kalan süre"
          value={formatDurationFromMonths(result.monthsToTarget)}
        />
        <ResultCard label="Bugünün parasıyla hedef" value={formatCurrency(result.targetToday)} />
        <ResultCard
          label="Plan sonu tahmini birikim"
          value={formatCurrency(result.estimatedBalance)}
        />
        <ResultCard
          label="Toplam yatırılan para"
          value={formatCurrency(result.totalContributions)}
        />
        <ResultCard
          label={kind === "investment" ? "Tahmini getiri" : "Tahmini kazanç"}
          value={formatCurrency(result.estimatedProfit)}
          tone={result.estimatedProfit >= 0 ? "positive" : "negative"}
        />
        <ResultCard
          label="Son aylık tutar"
          value={formatCurrency(result.finalMonthlyContribution)}
        />
      </section>

      {!result.reached ? (
        <p className="rounded-lg border border-negative/20 bg-card p-4 text-sm leading-6 text-negative">
          {result.failureMessage ??
            "Bu plan mevcut varsayımlarla hedefe yetmiyor. Aylık tutarı, artış oranını veya getiri varsayımını yeniden dene."}
        </p>
      ) : null}

      <SectionCard title="Paranın dağılımı">
        <DonutChart data={result.chartData} surface="growth" />
      </SectionCard>

      <SectionCard title="Hedefe yaklaşma çizgisi">
        <SimpleLineChart
          data={result.timeline}
          showTarget
          primaryLabel="Tahmini birikim"
          targetLabel={values.includeInflation ? "Enflasyonla büyüyen hedef" : "Hedef tutar"}
          visualTone={kind === "investment" ? "investment" : "growth"}
          xAxisKey="month"
        />
      </SectionCard>

      <InvestmentForecastPanel
        kind={kind}
        mode="target"
        values={values}
        selectedInstrumentId={instrumentId}
      />

      {values.includeInflation ? (
        <InflationForecastPanel surface="investment" kind={kind} mode="target" values={values} />
      ) : null}

      {result.alreadyReached ? (
        <SectionCard title="Aylık takip planı gerekmiyor">
          <p className="text-sm leading-6 text-muted-foreground">
            Bu hedef mevcut birikiminle zaten karşılanıyor. Bu nedenle ek aylık
            takip planı ve PDF oluşturmadık.
          </p>
        </SectionCard>
      ) : (
        <MonthlyRoadmap
          rows={result.timeline}
          summary={{
            ...getSharedRoadmapSummary(
              { values, instrumentId },
              "Özel girişlerle oluşturulmuş hedef planı.",
            ),
            moduleTitle: "Hedef planı",
            targetLabel: "Bugünün parasıyla hedef",
            targetValue: result.targetToday,
            currentAmount: values.currentAmount,
            durationLabel: formatDurationFromMonths(result.monthsToTarget),
            disclaimer:
              "Bu PDF yatırım tavsiyesi değildir; hedef süresi seçilen varsayımlara göre değişir.",
          }}
          isOpen={showDetails}
          onToggle={() => setShowDetails((current) => !current)}
          includeInflation={values.includeInflation}
          pdfFileName={`${kind}-hedef-aylik-birikim-checklisti.pdf`}
          isTargetMode
        />
      )}
    </>
  );
}
