"use client";

import type { FormEventHandler, ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { InvestmentPresetPanel } from "@/components/InvestmentPresetPanel";
import { PercentInput } from "@/components/PercentInput";
import { SelectField } from "@/components/SelectField";
import { CalculatorFormCard } from "@/components/calculators/CalculatorFormCard";
import { InflationField } from "@/components/calculators/InflationField";
import { FieldGroup } from "@/components/ui/field";
import type { ContributionIncreaseType, GrowthKind } from "@/lib/finance";
import { optionalNumberField } from "@/lib/form-utils";
import type { RegularGrowthFormInput } from "@/lib/validation";

type SharedGrowthFormInput = Pick<
  RegularGrowthFormInput,
  | "startMonth"
  | "startYear"
  | "contributionTiming"
  | "contributionIncreaseType"
  | "contributionIncreaseRate"
  | "annualRate"
>;

const monthOptions = [
  { value: 1, label: "Ocak" },
  { value: 2, label: "Şubat" },
  { value: 3, label: "Mart" },
  { value: 4, label: "Nisan" },
  { value: 5, label: "Mayıs" },
  { value: 6, label: "Haziran" },
  { value: 7, label: "Temmuz" },
  { value: 8, label: "Ağustos" },
  { value: 9, label: "Eylül" },
  { value: 10, label: "Ekim" },
  { value: 11, label: "Kasım" },
  { value: 12, label: "Aralık" },
];

const contributionIncreaseOptions = [
  { value: "none", label: "Hayır, sabit kalsın" },
  { value: "annual_february", label: "Evet, yılda 1 kez artsın" },
  { value: "semiannual_february_july", label: "Evet, yılda 2 kez artsın" },
];

const contributionTimingOptions = [
  { value: "end", label: "Ay sonunda eklensin" },
  { value: "beginning", label: "Ay başında eklensin" },
];

const increaseRateLabels: Record<ContributionIncreaseType, string | null> = {
  none: null,
  annual_february: "Yıllık artışta aylık tutar yüzde kaç artsın?",
  semiannual_february_july: "Her artışta aylık tutar yüzde kaç artsın?",
};

type GrowthPlanFormProps = {
  kind: GrowthKind;
  title: string;
  rateLabel: string;
  amountFields: ReactNode;
  durationField?: ReactNode;
  isCalculating: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClear: () => void;
  selectedInstrumentId?: string;
  onInstrumentChange: (instrumentId?: string) => void;
};

/** Düzenli plan ve hedef planı formlarının ortak gövdesi. */
export function GrowthPlanForm({
  kind,
  title,
  rateLabel,
  amountFields,
  durationField,
  isCalculating,
  onSubmit,
  onClear,
  selectedInstrumentId,
  onInstrumentChange,
}: GrowthPlanFormProps) {
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = useFormContext<SharedGrowthFormInput>();
  const increaseType = useWatch({ control, name: "contributionIncreaseType" });
  const increaseRateLabel = increaseRateLabels[increaseType];

  return (
    <CalculatorFormCard
      title={title}
      isCalculating={isCalculating}
      onSubmit={onSubmit}
      onClear={onClear}
    >
      <input type="hidden" {...register("startYear", optionalNumberField)} />
      <FieldGroup>
        {amountFields}
        <SelectField
          id="startMonth"
          label="Başlangıç ayı"
          options={monthOptions}
          registration={register("startMonth", { valueAsNumber: true })}
          error={errors.startMonth?.message}
        />
        <SelectField
          id="contributionTiming"
          label="Aylık katkı ne zaman eklensin?"
          options={contributionTimingOptions}
          registration={register("contributionTiming")}
          error={errors.contributionTiming?.message}
        />
        <SelectField
          id="contributionIncreaseType"
          label="Aylık tutar zamanla artsın mı?"
          options={contributionIncreaseOptions}
          registration={register("contributionIncreaseType")}
          error={errors.contributionIncreaseType?.message}
        />
        {increaseRateLabel ? (
          <PercentInput
            id="contributionIncreaseRate"
            label={increaseRateLabel}
            placeholder="10"
            error={errors.contributionIncreaseRate?.message}
            {...register("contributionIncreaseRate", optionalNumberField)}
          />
        ) : null}
        <PercentInput
          id="annualRate"
          label={rateLabel}
          placeholder="30"
          error={errors.annualRate?.message}
          {...register("annualRate", {
            ...optionalNumberField,
            onChange: () => onInstrumentChange(undefined),
          })}
        />
        {durationField}
        <InflationField />
        {kind === "investment" ? (
          <InvestmentPresetPanel
            selectedInstrumentId={selectedInstrumentId}
            onApply={(instrumentId, annualRate) => {
              onInstrumentChange(instrumentId);
              setValue("annualRate", annualRate, { shouldDirty: true, shouldValidate: true });
            }}
          />
        ) : null}
      </FieldGroup>
    </CalculatorFormCard>
  );
}
