"use client";

import { useState, type CSSProperties } from "react";

import { NumberInput, parseTurkishNumber } from "@/components/NumberInput";
import { formatCurrency } from "@/lib/formatters";
import {
  cpiPeriods,
  cpiValues,
  describePriceChange,
  formatPeriod,
  getPurchasingPower,
  getYearSuffix,
} from "@/lib/purchasing-power";

const last = cpiValues.length - 1;
const TEN_YEARS = 120;
const PACKS = 100;
const PACKS_PER_ROW = 20;

const curvePath = `M0 100${cpiValues
  .map((value, index) => `L${index} ${(100 - (100 * value) / cpiValues[last]).toFixed(2)}`)
  .join("")}V100Z`;

const yearLabels = cpiPeriods.flatMap((period, index) =>
  period.endsWith("-01") && Number(period.slice(0, 4)) % 2 === 0
    ? [{ year: Number(period.slice(0, 4)), at: index / last }]
    : [],
);

/** Raf alt sıranın solundan dolar, kalan paketler kolay sayılır. */
const packOrder = Array.from({ length: PACKS }, (_, index) => {
  const rowFromBottom = PACKS / PACKS_PER_ROW - 1 - Math.floor(index / PACKS_PER_ROW);

  return rowFromBottom * PACKS_PER_ROW + (index % PACKS_PER_ROW);
});

export function TimeValue() {
  const [index, setIndex] = useState(last - TEN_YEARS);
  const [amountText, setAmountText] = useState("10.000");
  const amount = parseTurkishNumber(amountText) ?? 0;
  const { value, share, priceMultiple } = getPurchasingPower(amount, index);
  const date = formatPeriod(cpiPeriods[index]);
  const year = Number(cpiPeriods[index].slice(0, 4));
  const packsLeft = Math.round(share * PACKS);
  const valueText = formatCurrency(value, value > 0 && value < 100 ? 2 : 0);
  const priceChange = describePriceChange(priceMultiple);

  return (
    <section
      className="time-value"
      style={{ "--p": index / last, "--h": share, "--first": cpiValues[0] / cpiValues[last] } as CSSProperties}
      aria-label="Paranın yıllar içindeki değeri"
    >
      <div className="wrap relative z-[3] grid gap-x-16 gap-y-8 pt-6 pb-8 pointer-events-none *:pointer-events-auto sm:pt-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div>
          <h1 className="max-w-[22em] text-[clamp(1.375rem,2.4vw,1.875rem)] leading-[1.4] font-medium">
            {date}
            {getYearSuffix(year)} kenara konan{" "}
            <span className="whitespace-nowrap">
              <NumberInput
                aria-label="Kenara konan tutar, TL"
                value={amountText}
                onValueChange={setAmountText}
                style={{ width: `${Math.max(5, amountText.length) + 1.2}ch` }}
                className="rounded-md border-2 border-input bg-card px-1 text-center font-bold text-card-foreground"
              />{" "}
              TL,
            </span>{" "}
            bugün o günün parasıyla
          </h1>
          <p
            className="font-display mt-3 leading-[0.95] font-bold tracking-[-0.035em] whitespace-nowrap"
            style={{
              fontSize: `min(clamp(4.25rem, 11vw, 9.5rem), calc(88vw / ${valueText.length * 0.56}))`,
            }}
          >
            {valueText}
          </p>
          <p className="mt-3 text-lg">değerinde.</p>
        </div>

        <div className="lg:pt-2">
          <div className="shelf max-w-[32rem]" aria-hidden>
            {packOrder.map((order) => (
              <i key={order} data-sold={order >= packsLeft ? "" : undefined} />
            ))}
          </div>
          <p className="mt-3">
            O gün 100 paket alan para bugün <strong>{packsLeft}</strong> alıyor.
          </p>
        </div>
      </div>

      <div className="relative">
        <div className="curve">
          <svg viewBox={`0 0 ${last} 100`} preserveAspectRatio="none" aria-hidden>
            <clipPath id="after-date">
              <rect x={index} y="0" width={last - index} height="100" />
            </clipPath>
            <path d={curvePath} fill="var(--curve-past)" />
            <path d={curvePath} fill="var(--curve)" clipPath="url(#after-date)" />
          </svg>
          <p className="pointer-events-none absolute top-[38%] right-[27%] hidden text-right text-base leading-snug text-muted-foreground sm:block">
            <strong className="block font-semibold text-foreground">Fiyat düzeyi (TÜFE)</strong>
            {formatPeriod(cpiPeriods[0])}
            {getYearSuffix(Number(cpiPeriods[0].slice(0, 4)))}n beri{" "}
            {describePriceChange(getPurchasingPower(1, 0).priceMultiple)}
          </p>
          <span className="curve-stem" />
        </div>
        <input
          type="range"
          className="time-range"
          min={0}
          max={last}
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
          aria-label="Paranın kenara konduğu ay"
          aria-valuetext={`${date}, bugünkü değeri o günün parasıyla ${valueText}`}
        />
        <div className="years">
          {yearLabels.map(({ year: label, at }, labelIndex) => (
            <span
              key={label}
              className={labelIndex % 2 ? "max-md:hidden" : undefined}
              style={{ "--at": at } as CSSProperties}
              aria-hidden
            >
              {label}
            </span>
          ))}
          <div className="tag-arrow" />
          <div className="price-tag" aria-hidden>
            <strong>{date}</strong>
            {priceMultiple === 1 ? "Son veri" : `Fiyatlar ${priceChange}`}
          </div>
        </div>
      </div>
      <div className="bg-(--strip) pb-6 text-(--strip-foreground)">
        <p className="wrap text-base">
          Sarı etiketi kaydır veya bir yıla dokun. Kaynak: TÜİK TÜFE, TCMB EVDS üzerinden, son veri{" "}
          {formatPeriod(cpiPeriods[last])}.
        </p>
      </div>
    </section>
  );
}
