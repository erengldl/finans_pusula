"use client";

import { useState } from "react";

import { ModeToggle } from "@/components/ModeToggle";
import { RegularGrowthPanel } from "@/components/calculators/RegularGrowthPanel";
import { TargetGrowthPanel } from "@/components/calculators/TargetGrowthPanel";
import type { GrowthKind } from "@/lib/finance";

export function GrowthCalculator({ kind }: { kind: GrowthKind }) {
  const [mode, setMode] = useState<"regular" | "target">("regular");

  return (
    <div className="flex flex-col gap-6">
      <ModeToggle value={mode} onValueChange={setMode} />
      {mode === "regular" ? <RegularGrowthPanel kind={kind} /> : <TargetGrowthPanel kind={kind} />}
    </div>
  );
}
