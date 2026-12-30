export function parseOptionalNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === "number") {
    return Number.isNaN(value) ? undefined : value;
  }

  const parsedValue = Number(value);

  return Number.isNaN(parsedValue) ? undefined : parsedValue;
}

export const optionalNumberField = {
  setValueAs: parseOptionalNumber,
};

type InflationFormValues = { includeInflation: boolean; inflationRate?: number };

/** Doğrulanmış kredi formunu hesap fonksiyonunun beklediği biçime çevirir. */
export function toLoanInput<T extends InflationFormValues>({
  includeInflation,
  inflationRate,
  ...values
}: T) {
  return { ...values, inflation: { enabled: includeInflation, annualRate: inflationRate } };
}

/** Doğrulanmış birikim formunu hesap fonksiyonunun beklediği biçime çevirir. */
export function toGrowthInput<T extends InflationFormValues & { contributionIncreaseRate?: number }>(
  values: T,
) {
  return {
    ...toLoanInput(values),
    contributionIncreaseRate: values.contributionIncreaseRate ?? 0,
  };
}
