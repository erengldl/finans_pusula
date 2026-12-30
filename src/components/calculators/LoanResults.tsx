"use client";

import { useState } from "react";

import { DonutChart } from "@/components/DonutChart";
import { InflationForecastPanel } from "@/components/InflationForecastPanel";
import { LoanBankOffersPanel } from "@/components/LoanBankOffersPanel";
import { LoanForecastPanel } from "@/components/LoanForecastPanel";
import { PaymentScheduleTable } from "@/components/PaymentScheduleTable";
import { ResultCard } from "@/components/ResultCard";
import { SectionCard } from "@/components/calculators/SectionCard";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { LoanResult } from "@/lib/finance";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import type { LoanReferenceRate } from "@/lib/reference-data";
import type { LoanFormValues } from "@/lib/validation";

type LoanResultsProps = {
  values: LoanFormValues;
  result: LoanResult;
  referenceRate: LoanReferenceRate;
};

export function LoanResults({ values, result, referenceRate }: LoanResultsProps) {
  const [showSchedule, setShowSchedule] = useState(false);
  const isExample =
    values.monthlyRate === referenceRate.averageMonthlyRate &&
    values.extraFees === referenceRate.typicalFees;

  return (
    <>
      <Card className="border-primary/20 bg-secondary/35">
        <CardHeader>
          <CardTitle>{isExample ? "Örnek hesaplama" : "Senin hesaplaman"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-6 text-muted-foreground">
          <p>
            {isExample
              ? "TCMB ortalama faizi ve örnek masraf kullanılıyor."
              : "Aylık faiz veya masraf manuel olarak değiştirilmiş."}
          </p>
          <p>
            TCMB ortalaması: aylık {formatPercent(referenceRate.averageMonthlyRate)} / örnek masraf:{" "}
            {formatCurrency(referenceRate.typicalFees)}
          </p>
          <p>
            Enflasyon:{" "}
            {values.includeInflation
              ? `${formatPercent(result.usedAnnualInflationRate ?? 0)} yıllık, ${formatPercent(
                  result.usedMonthlyInflationRate ?? 0,
                )} aylık`
              : "Kapalı"}
          </p>
          <p className="text-xs leading-5 text-muted-foreground">
            Kaynak: {referenceRate.sourceLabel}. Vergi içermez.
          </p>
        </CardContent>
      </Card>

      <section className="grid min-w-0 gap-4 sm:grid-cols-2">
        <ResultCard
          label="Nominal aylık taksit"
          value={formatCurrency(result.nominalMonthlyPayment)}
          helper="Vade boyunca değişmeden hesaplanan taksit."
        />
        <ResultCard
          label="Nominal toplam ödeme"
          value={formatCurrency(result.nominalTotalPayment)}
        />
        <ResultCard
          label="Faiz yükü"
          value={formatCurrency(result.totalInterest)}
          tone="negative"
        />
        <ResultCard
          label="Nominal toplam maliyet"
          value={formatCurrency(result.nominalTotalCost)}
        />
        <ResultCard
          label="Bugünün parasıyla tahmini maliyet"
          value={formatCurrency(result.presentValueTotalCost ?? result.totalCost)}
          helper={
            result.usedAnnualInflationRate === undefined
              ? "Enflasyon kapalı."
              : `Yıllık ${formatPercent(result.usedAnnualInflationRate)} / aylık ${formatPercent(
                  result.usedMonthlyInflationRate ?? 0,
                )}`
          }
        />
      </section>

      <SectionCard title="Toplamın dağılımı">
        <DonutChart data={result.chartData} surface="loan" />
      </SectionCard>

      <LoanBankOffersPanel values={values} />

      <LoanForecastPanel values={values} />

      {values.includeInflation ? <InflationForecastPanel surface="loan" values={values} /> : null}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1.5">
              <CardTitle>Ay ay ödeme planı</CardTitle>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowSchedule((current) => !current)}
            >
              {showSchedule ? "Tabloyu kapat" : "Tabloyu aç"}
            </Button>
          </div>
        </CardHeader>
        {showSchedule ? (
          <CardContent>
            <PaymentScheduleTable data={result.schedule} />
          </CardContent>
        ) : null}
      </Card>
    </>
  );
}
