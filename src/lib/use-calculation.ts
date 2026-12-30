"use client";

import { useState } from "react";

const MINIMUM_CALCULATION_DELAY_MS = 300;

/** Formu gönderince hesabı çalıştırır, sonucu ve "hesaplanıyor" durumunu tutar. */
export function useCalculation<TValues, TCalculation>(
  calculate: (values: TValues) => TCalculation,
) {
  const [calculation, setCalculation] = useState<TCalculation | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  async function submit(values: TValues) {
    setIsCalculating(true);

    try {
      const nextCalculation = calculate(values);
      await new Promise((resolve) => setTimeout(resolve, MINIMUM_CALCULATION_DELAY_MS));
      setCalculation(nextCalculation);
    } finally {
      setIsCalculating(false);
    }
  }

  return { calculation, isCalculating, submit, clear: () => setCalculation(null) };
}
