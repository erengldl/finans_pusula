import type { Metadata } from "next";

import { CalculatorLayout } from "@/components/CalculatorLayout";
import { LoanCalculator } from "@/components/calculators/LoanCalculator";

export const metadata: Metadata = {
  title: "Kredi Planı",
  description:
    "İhtiyaç, taşıt ve konut kredisi için aylık ödemeyi, toplam maliyeti ve banka karşılaştırmasını görebilirsin.",
  alternates: {
    canonical: "/calculators/loan",
  },
  openGraph: {
    title: "Kredi Planı | Finans Pusula",
    description:
      "İhtiyaç, taşıt ve konut kredisi için aylık ödemeyi, toplam maliyeti ve banka karşılaştırmasını gör.",
    url: "/calculators/loan",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kredi Planı | Finans Pusula",
    description:
      "İhtiyaç, taşıt ve konut kredisi için aylık ödemeyi, toplam maliyeti ve banka karşılaştırmasını gör.",
    images: ["/opengraph-image"],
  },
};

export default function LoanPage() {
  return (
    <CalculatorLayout
      title="Kredi Planı"
      description="İhtiyaç, taşıt ve konut kredisi için aylık ödemeyi, toplam maliyeti ve banka farklarını kolayca gör."
      note="Ortalama faiz TCMB verisidir. Banka kartlarındaki oranlar örnektir, kesin teklif bankada netleşir."
    >
      <LoanCalculator />
    </CalculatorLayout>
  );
}
