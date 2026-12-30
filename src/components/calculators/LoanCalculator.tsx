"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, useWatch, type DefaultValues } from "react-hook-form";

import { CurrencyInput } from "@/components/CurrencyInput";
import { DurationInput } from "@/components/DurationInput";
import { PercentInput } from "@/components/PercentInput";
import { CalculationEmptyState } from "@/components/calculators/CalculationEmptyState";
import { CalculatorFormCard } from "@/components/calculators/CalculatorFormCard";
import { InflationField } from "@/components/calculators/InflationField";
import { LoanResults } from "@/components/calculators/LoanResults";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { calculateLoan, type LoanType } from "@/lib/finance";
import { optionalNumberField, toLoanInput } from "@/lib/form-utils";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import { isLoanRateStale } from "@/lib/loan-market-data";
import { getLoanReferenceRate } from "@/lib/reference-data";
import { useCalculation } from "@/lib/use-calculation";
import { useIsClient } from "@/lib/use-is-client";
import { loanSchema, type LoanFormInput, type LoanFormValues } from "@/lib/validation";

const loanTypeLabels: Record<LoanType, string> = {
  personal: "İhtiyaç Kredisi",
  vehicle: "Taşıt Kredisi",
  mortgage: "Konut Kredisi",
};

const DEFAULT_LOAN_TYPE: LoanType = "personal";

const loanDefaults: DefaultValues<LoanFormInput> = {
  loanType: DEFAULT_LOAN_TYPE,
  principal: undefined,
  months: undefined,
  monthlyRate: undefined,
  extraFees: undefined,
  includeInflation: false,
  inflationRate: undefined,
};

const loanResetValues: DefaultValues<LoanFormInput> = {
  ...loanDefaults,
  principal: "",
  months: "",
  monthlyRate: "",
  extraFees: "",
  inflationRate: "",
};

export function LoanCalculator() {
  const form = useForm<LoanFormInput, undefined, LoanFormValues>({
    resolver: zodResolver(loanSchema),
    defaultValues: loanDefaults,
  });
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  const { calculation, isCalculating, submit, clear } = useCalculation(
    (values: LoanFormValues) => ({ values, result: calculateLoan(toLoanInput(values)) }),
  );
  const loanType = useWatch({ control, name: "loanType" });
  const selectedLoanType = (loanType as LoanType | undefined) ?? DEFAULT_LOAN_TYPE;
  const referenceRate = getLoanReferenceRate(selectedLoanType);
  const isStale = useIsClient() && isLoanRateStale(new Date());

  function applyReferenceValues() {
    setValue("monthlyRate", referenceRate.averageMonthlyRate, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue("extraFees", referenceRate.typicalFees, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function onClear() {
    form.reset(loanResetValues);
    clear();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <FormProvider {...form}>
        <CalculatorFormCard
          title="Kredi planı"
          className="gap-4"
          isCalculating={isCalculating}
          onSubmit={form.handleSubmit(submit)}
          onClear={onClear}
        >
          <Tabs
            value={selectedLoanType}
            onValueChange={(value) => {
              const nextLoanType = value as LoanType;

              setValue("loanType", nextLoanType, {
                shouldDirty: true,
                shouldValidate: true,
              });
            }}
          >
            <TabsList aria-label="Kredi tipi">
              {(Object.keys(loanTypeLabels) as LoanType[]).map((type) => (
                <TabsTrigger key={type} value={type}>
                  {loanTypeLabels[type]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="rounded-xl border border-border bg-muted px-4 py-3">
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <p>
                Ortalama {referenceRate.label.toLocaleLowerCase("tr-TR")} faizi:{" "}
                <span className="font-medium text-foreground">
                  aylık {formatPercent(referenceRate.averageMonthlyRate)}
                </span>
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={applyReferenceValues}
              >
                Güncel oranı kullan
              </Button>
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Kaynak: {referenceRate.sourceLabel}. Yıllık bileşik oran{" "}
              {formatPercent(referenceRate.annualEffectiveRate)}. Vergi ve masraf içermez.
              Düğme, masraf alanına örnek olarak {formatCurrency(referenceRate.typicalFees)} yazar.
            </p>
            {isStale && (
              <p role="status" className="mt-2 text-xs font-medium leading-5 text-negative">
                Bu oran güncel olmayabilir.
              </p>
            )}
          </div>
          <FieldGroup>
            <CurrencyInput
              id="principal"
              label="Kredi tutarı"
              placeholder="250.000 TL"
              error={errors.principal?.message}
              {...register("principal", optionalNumberField)}
            />
            <DurationInput
              id="months"
              label="Vade"
              unit="ay"
              placeholder="36"
              error={errors.months?.message}
              {...register("months", optionalNumberField)}
            />
            <PercentInput
              id="monthlyRate"
              label="Aylık faiz oranı"
              placeholder="3,29"
              error={errors.monthlyRate?.message}
              {...register("monthlyRate", optionalNumberField)}
            />
            <CurrencyInput
              id="extraFees"
              label="Masraf / sigorta"
              placeholder="3.500 TL"
              error={errors.extraFees?.message}
              {...register("extraFees", optionalNumberField)}
            />
            <InflationField />
          </FieldGroup>
        </CalculatorFormCard>
      </FormProvider>

      <div className="flex min-w-0 flex-col gap-6">
        {calculation ? (
          <LoanResults
            {...calculation}
            referenceRate={getLoanReferenceRate(calculation.values.loanType)}
          />
        ) : (
          <CalculationEmptyState />
        )}
      </div>
    </div>
  );
}
