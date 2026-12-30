"use client";

import type { ReactNode } from "react";

import { isLoanRateStale, loanRateWeekLabel } from "@/lib/loan-market-data";
import { useIsClient } from "@/lib/use-is-client";

type AverageRateHintProps = {
  children: ReactNode;
  isAverage: boolean;
  onUseAverage: () => void;
};

/** TCMB ortalamasının kaynağını, yaşını ve ona dönüş düğmesini gösterir. */
export function AverageRateHint({ children, isAverage, onUseAverage }: AverageRateHintProps) {
  const isStale = useIsClient() && isLoanRateStale(new Date());

  return (
    <>
      {children} Kaynak: TCMB, {loanRateWeekLabel}.
      {isStale ? (
        <span role="status" className="block font-medium text-negative">
          Bu oran güncel olmayabilir.
        </span>
      ) : null}
      {isAverage ? null : (
        <button
          type="button"
          onClick={onUseAverage}
          className="block min-h-11 cursor-pointer font-medium text-foreground underline underline-offset-4"
        >
          Ortalamayı kullan
        </button>
      )}
    </>
  );
}
