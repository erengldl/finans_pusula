"use client";

import { useState } from "react";
import type { ZodError } from "zod";

import { AverageRateHint } from "@/components/AverageRateHint";
import {
  defaultInflationSelection,
  getSelectedInflationRate,
  InflationChoice,
} from "@/components/InflationChoice";
import { NumberField } from "@/components/NumberField";
import { parseTurkishNumber } from "@/components/NumberInput";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SelectInput } from "@/components/SelectInput";
import { TrendChart } from "@/components/TrendChart";
import {
  calculateRegularGrowth,
  calculateTargetGrowth,
  getRealContributions,
  type ContributionIncreaseType,
  type ContributionTiming,
  type GrowthKind,
} from "@/lib/finance";
import { getFieldErrors, toGrowthInput } from "@/lib/form-utils";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDurationFromMonths,
  formatNumber,
} from "@/lib/formatters";
import { averageDepositRate } from "@/lib/loan-market-data";
import { formatPeriod } from "@/lib/purchasing-power";
import { useIsClient } from "@/lib/use-is-client";
import { regularGrowthSchema, targetGrowthSchema } from "@/lib/validation";

type Mode = "regular" | "target";

const modes = [
  { value: "regular", label: "Ne kadar birikir?" },
  { value: "target", label: "Hedefe ne zaman?" },
] as const;

const NOMINAL = { key: "totalValue", label: "Hesapta görünen", color: "var(--chart-1)" };
const REAL = { key: "realValue", label: "Bugünün parasıyla", color: "var(--chart-2)" };
const PAID_LABEL = "Yatırdığın";
const TARGET = { key: "goal", label: "Hedefin", color: "var(--foreground)", dash: "7 5" };

const AVERAGE_RATE = formatNumber(averageDepositRate, 2);
const LONG_PLAN_MONTHS = 24;

/** Bu aydan başlayan 12 ay, "2026-12" biçiminde. */
function getUpcomingMonths(now: Date) {
  return Array.from({ length: 12 }, (_, offset) => {
    const month = now.getMonth() + offset;

    return `${now.getFullYear() + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;
  });
}

export function SavingsPlanner() {
  const [mode, setMode] = useState<Mode>("regular");
  const [initialAmount, setInitialAmount] = useState("25.000");
  const [monthlyContribution, setMonthlyContribution] = useState("5.000");
  const [targetAmount, setTargetAmount] = useState("250.000");
  const [annualRate, setAnnualRate] = useState(AVERAGE_RATE);
  const [years, setYears] = useState("5");
  const [inflation, setInflation] = useState(defaultInflationSelection);
  const [kind, setKind] = useState<GrowthKind>("compound");
  const [timing, setTiming] = useState<ContributionTiming>("end");
  const [increaseType, setIncreaseType] = useState<ContributionIncreaseType>("none");
  const [increaseRate, setIncreaseRate] = useState("10");
  const [startChoice, setStartChoice] = useState<string>();
  // Sayfa önceden üretiliyor. Bugünün tarihi yalnızca tarayıcıda okunur.
  const months = useIsClient() ? getUpcomingMonths(new Date()) : [];
  const start = startChoice ?? months[0] ?? "2026-01";
  const inflationRate = getSelectedInflationRate(inflation);

  const shared = {
    monthlyContribution: parseTurkishNumber(monthlyContribution),
    annualRate: parseTurkishNumber(annualRate),
    startYear: Number(start.slice(0, 4)),
    startMonth: Number(start.slice(5)),
    contributionTiming: timing,
    contributionIncreaseType: increaseType,
    contributionIncreaseRate: parseTurkishNumber(increaseRate),
    includeInflation: true,
    inflationRate,
  };
  const regular = regularGrowthSchema.safeParse({
    ...shared,
    initialAmount: parseTurkishNumber(initialAmount),
    years: parseTurkishNumber(years),
  });
  const target = targetGrowthSchema.safeParse({
    ...shared,
    currentAmount: parseTurkishNumber(initialAmount),
    targetAmount: parseTurkishNumber(targetAmount),
  });
  const errors = getFieldErrors((mode === "regular" ? regular : target).error as ZodError | undefined);

  return (
    <section id="birikim" aria-labelledby="birikim-baslik" className="wrap scroll-mt-6 pt-16 sm:pt-20">
      <h2 id="birikim-baslik" className="text-[clamp(1.875rem,4vw,2.75rem)] leading-tight font-bold">
        Bundan sonra biriktirirsen ne olur?
      </h2>
      <p className="mt-2 text-lg">Aşağıdaki değerler örnektir. Kendi sayılarını yaz, sonuç hemen değişir.</p>
      <SegmentedControl
        label="Hesap türü"
        name="savings-mode"
        options={modes}
        value={mode}
        onValueChange={setMode}
        className="mt-6"
      />
      <div className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          {mode === "target" ? (
            <NumberField
              id="targetAmount"
              label="Hedefin, bugünün parasıyla"
              unit="TL"
              value={targetAmount}
              onValueChange={setTargetAmount}
              error={errors.targetAmount}
            />
          ) : null}
          <NumberField
            id="initialAmount"
            label="Şu an elindeki birikim"
            unit="TL"
            value={initialAmount}
            onValueChange={setInitialAmount}
            error={errors.initialAmount ?? errors.currentAmount}
          />
          <NumberField
            id="monthlyContribution"
            label="Her ay ekleyeceğin tutar"
            unit="TL"
            value={monthlyContribution}
            onValueChange={setMonthlyContribution}
            error={errors.monthlyContribution}
          />
          <NumberField
            id="annualRate"
            label="Yıllık getiri"
            unit="%"
            decimals={2}
            value={annualRate}
            onValueChange={setAnnualRate}
            error={errors.annualRate}
            hint={
              <AverageRateHint
                isAverage={annualRate === AVERAGE_RATE}
                onUseAverage={() => setAnnualRate(AVERAGE_RATE)}
              >
                Bankaların 3 aya kadar mevduat ortalaması %{AVERAGE_RATE}, vergi öncesi. Eline geçen
                net oran daha düşüktür, biliyorsan onu yaz.
              </AverageRateHint>
            }
          />
          {mode === "regular" ? (
            <NumberField
              id="years"
              label="Süre"
              unit="yıl"
              decimals={2}
              value={years}
              onValueChange={setYears}
              error={errors.years}
            />
          ) : null}
          <InflationChoice
            name="savings-inflation"
            value={inflation}
            onValueChange={setInflation}
            error={errors.inflationRate}
          />
          <details className="group">
            <summary className="min-h-11 cursor-pointer py-2 font-medium underline underline-offset-4">
              Ayrıntılı ayarlar
            </summary>
            <div className="flex flex-col gap-5 pt-3">
              <SelectInput
                id="kind"
                label="Getiri türü"
                value={kind}
                onValueChange={(value) => setKind(value as GrowthKind)}
                options={[
                  ["compound", "Bileşik, getiri de getiri kazanır"],
                  ["simple", "Basit, yalnızca ana para kazanır"],
                ]}
              />
              <SelectInput
                id="timing"
                label="Para ne zaman eklensin?"
                value={timing}
                onValueChange={(value) => setTiming(value as ContributionTiming)}
                options={[
                  ["end", "Ay sonunda"],
                  ["beginning", "Ay başında"],
                ]}
              />
              <SelectInput
                id="increaseType"
                label="Aylık tutar artsın mı?"
                value={increaseType}
                onValueChange={(value) => setIncreaseType(value as ContributionIncreaseType)}
                options={[
                  ["none", "Sabit kalsın"],
                  ["annual_february", "Her şubatta artsın"],
                  ["semiannual_february_july", "Şubat ve temmuzda artsın"],
                ]}
              />
              {increaseType === "none" ? null : (
                <>
                  <NumberField
                    id="increaseRate"
                    label="Her artışta"
                    unit="%"
                    decimals={2}
                    value={increaseRate}
                    onValueChange={setIncreaseRate}
                    error={errors.contributionIncreaseRate}
                  />
                  <SelectInput
                    id="start"
                    label="Plan ne zaman başlasın?"
                    value={start}
                    onValueChange={setStartChoice}
                    options={months.map((period) => [period, formatPeriod(period)])}
                  />
                </>
              )}
            </div>
          </details>
        </div>

        <div className="min-w-0">
          {mode === "regular" && regular.success ? (
            <RegularResult
              input={toGrowthInput(regular.data)}
              kind={kind}
            />
          ) : mode === "target" && target.success ? (
            <TargetResult input={toGrowthInput(target.data)} kind={kind} />
          ) : (
            <p className="text-lg">Sonucu görmek için hatalı alanları düzelt.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function RegularResult({
  input,
  kind,
}: {
  input: Parameters<typeof calculateRegularGrowth>[1];
  kind: GrowthKind;
}) {
  const result = calculateRegularGrowth(kind, input);
  const isShort = input.years < 3;
  const points = isShort ? result.monthly : result.yearly;
  const unit = isShort ? "ay" : "yıl";
  const realValue = result.realValue ?? result.futureValue;
  const realPaid = getRealContributions(result, input.initialAmount, input.inflation.annualRate);
  const realGain = realValue - realPaid;

  return (
    <>
      <div role="status">
        <p className="text-lg">
          {formatDurationFromMonths(result.monthly.length)} sonra, bugünün parasıyla
        </p>
        <p className="font-display text-[clamp(2.75rem,7vw,5rem)] leading-none font-bold tracking-[-0.03em]">
          {formatCurrency(realValue)}
        </p>
      </div>
      <p className="mt-4 max-w-[38rem] text-lg">
        Yatırdıkların da bugünün parasıyla <strong>{formatCurrency(realPaid)}</strong> ediyor.
        Enflasyon düşülünce {realGain < 0 ? "kaybın" : "kazancın"}{" "}
        <strong>{formatCurrency(Math.abs(realGain))}</strong>.
      </p>
      <p className="mt-2 max-w-[38rem] text-muted-foreground">
        Hesapta {formatCurrency(result.futureValue)} görürsün, bunun{" "}
        {formatCurrency(result.totalContributions)} kadarını sen yatırmış olursun.
      </p>
      <LongPlanNote months={result.monthly.length} />
      <div className="mt-8">
        <TrendChart
          label="Birikimin yıllara göre gidişi"
          data={points}
          xKey={isShort ? "month" : "year"}
          series={[NOMINAL, REAL]}
          formatX={(value) => `${value}. ${unit}`}
          formatY={formatCompactCurrency}
          formatValue={formatCurrency}
        />
      </div>
      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-2 font-medium underline underline-offset-4">
          Tablo olarak göster
        </summary>
        <GrowthTable
          unit={isShort ? "Ay" : "Yıl"}
          rows={points.map((point) => ({
            key: "month" in point ? point.month : point.year,
            values: [point.totalValue, point.realValue ?? point.totalValue, point.totalContributions],
          }))}
          heads={[NOMINAL.label, REAL.label, PAID_LABEL]}
        />
      </details>
    </>
  );
}

function TargetResult({
  input,
  kind,
}: {
  input: Parameters<typeof calculateTargetGrowth>[1];
  kind: GrowthKind;
}) {
  const result = calculateTargetGrowth(kind, input);

  if (!result.reached) {
    return (
      <>
        <p className="font-display text-[clamp(2rem,5vw,3.25rem)] leading-tight font-bold">
          Bu planla hedefe ulaşamıyorsun
        </p>
        <p className="mt-3 max-w-[38rem] text-lg">{result.failureMessage}</p>
      </>
    );
  }

  if (result.alreadyReached) {
    return (
      <p className="font-display text-[clamp(2rem,5vw,3.25rem)] leading-tight font-bold">
        Elindeki birikim hedefine zaten yetiyor
      </p>
    );
  }

  const yearTicks = result.timeline.filter(({ month }) => month % 12 === 0).map(({ month }) => month);

  return (
    <>
      <div role="status">
        <p className="text-lg">Hedefine ulaşman için gereken süre</p>
        <p className="font-display text-[clamp(2.75rem,7vw,5rem)] leading-none font-bold tracking-[-0.03em]">
          {formatDurationFromMonths(result.monthsToTarget)}
        </p>
      </div>
      <p className="mt-4 max-w-[38rem] text-lg">
        Fiyatlar arttığı için o gün hesabında <strong>{formatCurrency(result.nominalTarget)}</strong>{" "}
        olması gerekiyor. Kendi cebinden koyacağın toplam{" "}
        <strong>{formatCurrency(result.totalContributions)}</strong>.
      </p>
      <LongPlanNote months={result.monthsToTarget ?? 0} />
      <div className="mt-8">
        <TrendChart
          label="Birikimin bugünün parasıyla hedefe yaklaşması"
          data={result.timeline.map((point) => ({ ...point, goal: result.targetToday }))}
          xKey="month"
          ticks={yearTicks.length > 1 ? yearTicks : undefined}
          series={[{ ...REAL, label: "Birikimin, bugünün parasıyla" }, TARGET]}
          formatX={(value) =>
            yearTicks.length > 1 ? `${Number(value) / 12}. yıl` : `${value}. ay`
          }
          formatXLong={(value) => `${value}. ay`}
          formatY={formatCompactCurrency}
          formatValue={formatCurrency}
        />
      </div>
      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-2 font-medium underline underline-offset-4">
          Tablo olarak göster
        </summary>
        <GrowthTable
          unit="Ay"
          rows={result.yearly.map((point) => ({
            key: point.month,
            values: [point.totalValue, point.realValue, point.totalContributions],
          }))}
          heads={[NOMINAL.label, REAL.label, PAID_LABEL]}
        />
      </details>
    </>
  );
}

function LongPlanNote({ months }: { months: number }) {
  return months > LONG_PLAN_MONTHS ? (
    <p className="mt-2 max-w-[38rem] text-muted-foreground">
      Hesap, getirinin hep aynı kalacağını varsayar. Faiz bu kadar uzun süre aynı düzeyde
      kalmayabilir, daha düşük bir oranla da dene.
    </p>
  ) : null;
}

function GrowthTable({
  unit,
  heads,
  rows,
}: {
  unit: string;
  heads: string[];
  rows: Array<{ key: number; values: number[] }>;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">{unit}</th>
            {heads.map((head) => (
              <th key={head} scope="col">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, values }) => (
            <tr key={key}>
              <th scope="row">{key}</th>
              {values.map((value, index) => (
                <td key={heads[index]}>{formatCurrency(value)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
