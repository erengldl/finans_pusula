"use client";

import { NumberInput, parseTurkishNumber } from "@/components/NumberInput";
import { formatNumber, formatPercent } from "@/lib/formatters";
import {
  inflationEstimates,
  isInflationDataStale,
  turkeyInflationSnapshot,
} from "@/lib/inflation-engine";
import { useIsClient } from "@/lib/use-is-client";

const CUSTOM = "custom";

export type InflationSelection = { id: string; customRate: string };

/** Sitenin varsayılanı trend modeli olarak duruyor. */
export const defaultInflationSelection: InflationSelection = { id: "smoothed-trend", customRate: "" };

export function getSelectedInflationRate({ id, customRate }: InflationSelection) {
  return id === CUSTOM
    ? parseTurkishNumber(customRate)
    : inflationEstimates.find((estimate) => estimate.id === id)?.annualRate;
}

type InflationChoiceProps = {
  name: string;
  value: InflationSelection;
  onValueChange: (value: InflationSelection) => void;
  error?: string;
};

export function InflationChoice({ name, value, onValueChange, error }: InflationChoiceProps) {
  const isStale = useIsClient() && isInflationDataStale(new Date());
  const rowClass =
    "flex cursor-pointer items-center gap-3 border-b border-border py-2.5 has-focus-visible:outline-3 has-focus-visible:outline-ring";
  const radioClass = "size-5 shrink-0 accent-(--primary)";

  return (
    <fieldset>
      <legend className="mb-1 font-medium">Gelecek yıllarda enflasyon</legend>
      {inflationEstimates.map((estimate) => (
        <label key={estimate.id} className={rowClass}>
          <input
            type="radio"
            name={name}
            className={radioClass}
            checked={value.id === estimate.id}
            onChange={() => onValueChange({ ...value, id: estimate.id })}
          />
          <span className="flex-1 leading-snug">
            {estimate.label}
            <span className="block text-base text-muted-foreground">
              Ortalama hatası {formatNumber(estimate.meanAbsoluteError, 1, 1)} puan
            </span>
          </span>
          <strong className="font-semibold">{formatPercent(estimate.annualRate)}</strong>
        </label>
      ))}
      <div className={rowClass}>
        <label className="flex flex-1 cursor-pointer items-center gap-3">
          <input
            type="radio"
            name={name}
            className={radioClass}
            checked={value.id === CUSTOM}
            onChange={() => onValueChange({ ...value, id: CUSTOM })}
          />
          Kendi tahminim
        </label>
        <span className="flex items-center gap-1">
          %
          <NumberInput
            aria-label="Kendi yıllık enflasyon tahminin, yüzde"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${name}-error` : undefined}
            decimals={2}
            maxLength={6}
            value={value.customRate}
            onValueChange={(customRate) => onValueChange({ id: CUSTOM, customRate })}
            className="h-10 w-20 rounded-md border-2 border-input bg-card px-2 text-right font-semibold text-card-foreground aria-invalid:border-negative"
          />
        </span>
      </div>
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-base font-medium text-negative">
          {error}
        </p>
      ) : null}
      {isStale ? (
        <p role="status" className="mt-2 text-base font-medium text-negative">
          Bu veri güncel olmayabilir. Son TÜFE ayı {turkeyInflationSnapshot.cpiPeriodLabel}.
        </p>
      ) : null}
    </fieldset>
  );
}
