"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";

import { CurrencyInput } from "@/components/CurrencyInput";
import { DonutChart } from "@/components/DonutChart";
import { DurationInput } from "@/components/DurationInput";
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
  calculateRegularGrowth,
  type GrowthKind,
  type RegularGrowthResult,
} from "@/lib/finance";
import { optionalNumberField, toGrowthInput } from "@/lib/form-utils";
import { formatCurrency, formatDurationFromMonths } from "@/lib/formatters";
import { useCalculation } from "@/lib/use-calculation";
import {
  regularGrowthSchema,
  type RegularGrowthFormInput,
  type RegularGrowthFormValues,
} from "@/lib/validation";

export function RegularGrowthPanel({ kind }: { kind: GrowthKind }) {
  const config = growthConfigs[kind];
  const [selectedInstrumentId, setSelectedInstrumentId] = useState<string>();
  const form = useForm<RegularGrowthFormInput, undefined, RegularGrowthFormValues>({
    resolver: zodResolver(regularGrowthSchema),
    defaultValues: growthDefaults,
  });
  const {
    register,
    formState: { errors },
  } = form;
  const { calculation, isCalculating, submit, clear } = useCalculation(
    (values: RegularGrowthFormValues) => ({
      values,
      result: calculateRegularGrowth(kind, toGrowthInput(values)),
      instrumentId: selectedInstrumentId,
    }),
  );

  function onClear() {
    form.reset({ ...growthResetValues, initialAmount: "", years: "" });
    clear();
    setSelectedInstrumentId(undefined);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <FormProvider {...form}>
        <GrowthPlanForm
          kind={kind}
          title={config.formTitle}
          rateLabel={config.rateLabel}
          isCalculating={isCalculating}
          onSubmit={form.handleSubmit(submit)}
          onClear={onClear}
          selectedInstrumentId={selectedInstrumentId}
          onInstrumentChange={setSelectedInstrumentId}
          amountFields={
            <>
              <CurrencyInput
                id="initialAmount"
                label={config.initialLabel}
                placeholder="25.000 TL"
                error={errors.initialAmount?.message}
                {...register("initialAmount", optionalNumberField)}
              />
              <CurrencyInput
                id="monthlyContribution"
                label={config.monthlyLabel}
                placeholder="5.000 TL"
                error={errors.monthlyContribution?.message}
                {...register("monthlyContribution", optionalNumberField)}
              />
            </>
          }
          durationField={
            <DurationInput
              id="years"
              label="Plan süresi"
              unit="yıl"
              placeholder="5"
              error={errors.years?.message}
              {...register("years", optionalNumberField)}
            />
          }
        />
      </FormProvider>

      <div className="flex min-w-0 flex-col gap-6">
        {calculation ? (
          <RegularGrowthResults kind={kind} {...calculation} />
        ) : (
          <CalculationEmptyState />
        )}
      </div>
    </div>
  );
}

function RegularGrowthResults({
  kind,
  values,
  result,
  instrumentId,
}: {
  kind: GrowthKind;
  values: RegularGrowthFormValues;
  result: RegularGrowthResult;
  instrumentId?: string;
}) {
  const config = growthConfigs[kind];
  const [showDetails, setShowDetails] = useState(false);

  return (
    <>
      <GrowthScenarioCard values={values} instrumentId={instrumentId} />

      <section className="grid min-w-0 gap-4 sm:grid-cols-2">
        <ResultCard label={config.totalValueLabel} value={formatCurrency(result.futureValue)} />
        <ResultCard
          label="Toplam yatırılan para"
          value={formatCurrency(result.totalContributions)}
        />
        <ResultCard
          label={config.profitLabel}
          value={formatCurrency(result.profit)}
          tone={result.profit >= 0 ? "positive" : "negative"}
        />
        {values.includeInflation ? (
          <ResultCard
            label="Bugünün parasıyla değer"
            value={formatCurrency(result.realValue ?? result.futureValue)}
          />
        ) : null}
      </section>

      <SectionCard title="Paranın dağılımı">
        <DonutChart data={result.chartData} surface="growth" />
      </SectionCard>

      <SectionCard title="Yıllara göre gidişat">
        <SimpleLineChart
          data={result.yearly}
          showRealValue={values.includeInflation}
          showContributions
          primaryLabel={config.totalValueLabel}
          visualTone={kind === "investment" ? "investment" : "growth"}
        />
      </SectionCard>

      <InvestmentForecastPanel
        kind={kind}
        mode="regular"
        values={values}
        selectedInstrumentId={instrumentId}
      />

      {values.includeInflation ? (
        <InflationForecastPanel surface="investment" kind={kind} mode="regular" values={values} />
      ) : null}

      <MonthlyRoadmap
        rows={result.monthly}
        summary={{
          ...getSharedRoadmapSummary(
            { values, instrumentId },
            "Özel girişlerle oluşturulmuş hesaplama.",
          ),
          moduleTitle: config.title,
          targetLabel: "Plan sonu tahmini değer",
          targetValue: result.futureValue,
          currentAmount: values.initialAmount,
          durationLabel: formatDurationFromMonths(result.monthly.length),
          disclaimer: "Bu PDF yatırım tavsiyesi değildir; seçilen varsayımlara göre üretilir.",
        }}
        isOpen={showDetails}
        onToggle={() => setShowDetails((current) => !current)}
        includeInflation={values.includeInflation}
        pdfFileName={`${kind}-aylik-birikim-checklisti.pdf`}
      />
    </>
  );
}
