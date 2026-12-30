import type { Metadata } from "next";

import { SavingsPlanner } from "@/components/SavingsPlanner";
import { TimeValue } from "@/components/TimeValue";

export const metadata: Metadata = {
  title: { absolute: "Enflasyon Karnesi: Kenara koyduğun para bugün ne kadar eder?" },
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <TimeValue />
      <SavingsPlanner />
    </>
  );
}
