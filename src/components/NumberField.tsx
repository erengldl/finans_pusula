import type { ReactNode } from "react";

import { NumberInput } from "@/components/NumberInput";
import { cn } from "@/lib/utils";

type NumberFieldProps = {
  id: string;
  label: string;
  unit: string;
  value: string;
  onValueChange: (value: string) => void;
  decimals?: number;
  error?: string;
  hint?: ReactNode;
};

export function NumberField({
  id,
  label,
  unit,
  value,
  onValueChange,
  decimals,
  error,
  hint,
}: NumberFieldProps) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div
        className={cn(
          "flex h-12 items-center rounded-md border-2 border-input bg-card pr-3.5 text-card-foreground focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ring",
          error && "border-negative",
        )}
      >
        <NumberInput
          id={id}
          value={value}
          onValueChange={onValueChange}
          decimals={decimals}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className="h-full w-full min-w-0 bg-transparent px-3.5 text-lg font-semibold outline-none"
        />
        <span className="shrink-0 text-muted-foreground">{unit}</span>
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-base font-medium text-negative">
          {error}
        </p>
      ) : null}
      {hint ? (
        <div id={`${id}-hint`} className="mt-1.5 text-base leading-snug text-muted-foreground">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
