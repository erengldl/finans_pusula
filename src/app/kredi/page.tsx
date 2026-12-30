import type { Metadata } from "next";

import { LoanPlanner } from "@/components/LoanPlanner";

export const metadata: Metadata = {
  title: "Kredi gerçekte kaça gelir?",
  description:
    "İhtiyaç, taşıt ve konut kredisinin taksitini, toplam ödemesini ve bugünün parasıyla maliyetini TCMB ortalama faiziyle hesapla.",
  alternates: { canonical: "/kredi" },
};

export default function LoanPage() {
  return (
    <div className="wrap pt-10 sm:pt-14">
      <h1 className="text-[clamp(2rem,5.2vw,3.75rem)] leading-[1.08] font-bold tracking-[-0.02em]">
        Kredinin taksiti ve gerçek maliyeti
      </h1>
      <p className="mt-4 mb-8 max-w-[42rem] text-lg">
        Aşağıdaki değerler örnektir. Kendi tutarını yaz, sonuç hemen değişir.
      </p>
      <LoanPlanner />
    </div>
  );
}
