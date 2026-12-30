"use client";

import { useState } from "react";

import {
  defaultInflationSelection,
  getSelectedInflationRate,
  InflationChoice,
} from "@/components/InflationChoice";
import { NumberField } from "@/components/NumberField";
import { parseTurkishNumber } from "@/components/NumberInput";
import { SegmentedControl } from "@/components/SegmentedControl";
import { calculateLoan, type LoanResult, type LoanType } from "@/lib/finance";
import { getFieldErrors, toLoanInput } from "@/lib/form-utils";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/formatters";
import { getSeedLoanReferenceRate, isLoanRateStale, loanRateWeekLabel } from "@/lib/loan-market-data";
import { useIsClient } from "@/lib/use-is-client";
import { loanSchema } from "@/lib/validation";

const loanTypes = [
  { value: "personal", label: "İhtiyaç" },
  { value: "vehicle", label: "Taşıt" },
  { value: "mortgage", label: "Konut" },
] as const;

function averageRateText(loanType: LoanType) {
  return formatNumber(getSeedLoanReferenceRate(loanType).averageMonthlyRate, 2);
}

export function LoanPlanner() {
  const [loanType, setLoanType] = useState<LoanType>("personal");
  const [principal, setPrincipal] = useState("250.000");
  const [months, setMonths] = useState("36");
  const [monthlyRate, setMonthlyRate] = useState(averageRateText("personal"));
  const [extraFees, setExtraFees] = useState("0");
  const [inflation, setInflation] = useState(defaultInflationSelection);
  const isStale = useIsClient() && isLoanRateStale(new Date());
  const average = averageRateText(loanType);
  const form = loanSchema.safeParse({
    loanType,
    principal: parseTurkishNumber(principal),
    months: parseTurkishNumber(months),
    monthlyRate: parseTurkishNumber(monthlyRate),
    extraFees: parseTurkishNumber(extraFees),
    includeInflation: true,
    inflationRate: getSelectedInflationRate(inflation),
  });
  const errors = getFieldErrors(form.error);

  function changeLoanType(next: LoanType) {
    // Elle yazılan oran korunur, dokunulmamış ortalama yeni türün ortalamasına geçer.
    if (monthlyRate === average) {
      setMonthlyRate(averageRateText(next));
    }

    setLoanType(next);
  }

  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <SegmentedControl
          label="Kredi türü"
          name="loan-type"
          options={loanTypes}
          value={loanType}
          onValueChange={changeLoanType}
          />
        <NumberField
          id="principal"
          label="Kredi tutarı"
          unit="TL"
          value={principal}
          onValueChange={setPrincipal}
          error={errors.principal}
        />
        <NumberField
          id="months"
          label="Vade"
          unit="ay"
          value={months}
          onValueChange={setMonths}
          error={errors.months}
        />
        <NumberField
          id="monthlyRate"
          label="Aylık faiz"
          unit="%"
          decimals={2}
          value={monthlyRate}
          onValueChange={setMonthlyRate}
          error={errors.monthlyRate}
          hint={
            <>
              Bankaların ortalaması %{average}. Kaynak: TCMB, {loanRateWeekLabel}.
              {isStale ? (
                <span role="status" className="block font-medium text-negative">
                  Bu oran güncel olmayabilir.
                </span>
              ) : null}
              {monthlyRate === average ? null : (
                <button
                  type="button"
                  onClick={() => setMonthlyRate(average)}
                  className="block min-h-11 cursor-pointer font-medium text-foreground underline underline-offset-4"
                >
                  Ortalamayı kullan
                </button>
              )}
            </>
          }
        />
        <NumberField
          id="extraFees"
          label="Masraf ve sigorta"
          unit="TL"
          value={extraFees}
          onValueChange={setExtraFees}
          error={errors.extraFees}
          hint="Bankanın teklifinde yazar. Bilmiyorsan 0 bırak."
        />
        <InflationChoice
          name="loan-inflation"
          value={inflation}
          onValueChange={setInflation}
          error={errors.inflationRate}
        />
      </div>

      <div className="min-w-0">
        {form.success ? (
          <LoanResultView
            principal={form.data.principal}
            months={form.data.months}
            extraFees={form.data.extraFees}
            result={calculateLoan(toLoanInput(form.data))}
          />
        ) : (
          <p className="text-lg">Sonucu görmek için hatalı alanları düzelt.</p>
        )}
      </div>
    </div>
  );
}

function LoanResultView({
  principal,
  months,
  extraFees,
  result,
}: {
  principal: number;
  months: number;
  extraFees: number;
  result: LoanResult;
}) {
  const realCost = result.presentValueTotalCost ?? result.totalCost;
  const scale = Math.max(principal, result.totalCost);
  const bars = [
    { label: "Aldığın para", total: principal, parts: [[principal, "var(--chart-1)"]] },
    {
      label: "Geri ödeyeceğin toplam",
      total: result.totalCost,
      parts: [
        [principal, "var(--chart-1)"],
        [result.totalCost - principal, "var(--chart-2)"],
      ],
    },
    {
      label: "Aynı ödeme, bugünün parasıyla",
      total: realCost,
      parts: [
        [Math.min(principal, realCost), "var(--chart-1)"],
        [Math.max(0, realCost - principal), "var(--chart-2)"],
      ],
    },
  ] as const;

  return (
    <>
      <div role="status">
        <p className="text-lg">{months} ay boyunca her ay</p>
        <p className="font-display text-[clamp(2.75rem,7vw,5rem)] leading-none font-bold tracking-[-0.03em]">
          {formatCurrency(result.monthlyPayment)}
        </p>
      </div>
      <p className="mt-4 max-w-[38rem] text-lg">
        Aldığın paranın üstüne <strong>{formatCurrency(result.totalInterest)}</strong> faiz
        {extraFees > 0 ? ` ve ${formatCurrency(extraFees)} masraf` : ""} ödersin. Taksitler sabit
        kaldığı için enflasyon son taksitleri hafifletir.
      </p>

      <h2 className="mt-10 mb-5 text-2xl font-bold">Kredi gerçekte kaça gelir?</h2>
      <dl className="flex flex-col gap-5">
        {bars.map(({ label, total, parts }) => (
          <div key={label}>
            <div className="flex flex-wrap justify-between gap-x-4">
              <dt>{label}</dt>
              <dd className="font-semibold">{formatCurrency(total)}</dd>
            </div>
            <div className="mt-1.5 flex h-6 gap-0.5" aria-hidden>
              {parts.map(([value, color]) =>
                value > 0 ? (
                  <span
                    key={color}
                    className="last:rounded-r"
                    style={{ width: `${(value / scale) * 100}%`, background: color }}
                  />
                ) : null,
              )}
            </div>
          </div>
        ))}
      </dl>
      <ul className="mt-4 flex flex-wrap gap-x-6 text-base">
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-xs bg-(--chart-1)" aria-hidden /> Aldığın kadarı
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-xs bg-(--chart-2)" aria-hidden /> Üstüne ödediğin
        </li>
      </ul>
      <p className="mt-4 max-w-[42rem] text-base text-muted-foreground">
        Bugünün parasıyla hesap, enflasyon her yıl{" "}
        {formatPercent(result.usedAnnualInflationRate ?? 0)} olursa geçerlidir. Faizden alınan
        vergiler dahil değildir, bankanın teklifi daha yüksek çıkabilir.
      </p>

      <details className="mt-6">
        <summary className="min-h-11 cursor-pointer py-2 font-medium underline underline-offset-4">
          Ay ay ödeme planı
        </summary>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Ay</th>
                <th scope="col">Taksit</th>
                <th scope="col">Faiz</th>
                <th scope="col">Anapara</th>
                <th scope="col">Kalan borç</th>
              </tr>
            </thead>
            <tbody>
              {result.schedule.map((row) => (
                <tr key={row.month}>
                  <th scope="row">{row.month}</th>
                  <td>{formatCurrency(row.installment)}</td>
                  <td>{formatCurrency(row.interest)}</td>
                  <td>{formatCurrency(row.principal)}</td>
                  <td>{formatCurrency(row.remainingBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
