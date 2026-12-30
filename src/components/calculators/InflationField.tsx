"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";

import { InflationReferencePanel } from "@/components/InflationReferencePanel";
import { InflationToggle } from "@/components/InflationToggle";
import { PercentInput } from "@/components/PercentInput";
import { optionalNumberField } from "@/lib/form-utils";
import type { LoanFormInput } from "@/lib/validation";

type InflationFormInput = Pick<LoanFormInput, "includeInflation" | "inflationRate">;

export function InflationField() {
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = useFormContext<InflationFormInput>();
  const inflationRate = useWatch({ control, name: "inflationRate" });

  function applyRate(annualRate: number) {
    setValue("inflationRate", annualRate, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <Controller
      control={control}
      name="includeInflation"
      render={({ field }) => (
        <InflationToggle
          checked={field.value}
          onCheckedChange={field.onChange}
          preview={
            <InflationReferencePanel
              checked={field.value}
              activeRate={Number(inflationRate ?? 0)}
              onApplyPreset={applyRate}
              onEnableAndApply={(annualRate) => {
                field.onChange(true);
                applyRate(annualRate);
              }}
            />
          }
        >
          <PercentInput
            id="inflationRate"
            label="Yıllık enflasyon varsayımı"
            placeholder="30"
            error={errors.inflationRate?.message}
            {...register("inflationRate", optionalNumberField)}
          />
        </InflationToggle>
      )}
    />
  );
}
