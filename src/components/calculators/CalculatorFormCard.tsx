import type { FormEventHandler, ReactNode } from "react";

import { CalculationSubmitButton } from "@/components/calculators/CalculationSubmitButton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type CalculatorFormCardProps = {
  title: string;
  isCalculating: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClear: () => void;
  className?: string;
  children: ReactNode;
};

export function CalculatorFormCard({
  title,
  isCalculating,
  onSubmit,
  onClear,
  className,
  children,
}: CalculatorFormCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit} className={cn("flex flex-col gap-5", className)}>
          {children}
          <div className="flex flex-col gap-3 sm:flex-row">
            <CalculationSubmitButton
              isCalculating={isCalculating}
              className="min-w-[11rem] justify-center sm:flex-1"
            />
            <Button type="button" variant="outline" onClick={onClear} disabled={isCalculating}>
              Sıfırla
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
