import type { Metadata } from "next";

import { ForecastChart } from "@/components/ForecastChart";
import backtest from "@/data/inflation-backtest.json";
import { formatNumber, formatPercent } from "@/lib/formatters";
import { inflationEstimates } from "@/lib/inflation-engine";
import { formatPeriod, getYearSuffix } from "@/lib/purchasing-power";

export const metadata: Metadata = {
  title: "Tahminlerin karnesi",
  description:
    "Enflasyon tahminleri 12 ay sonrasını kaç puan ıskaladı? TCMB anketi, trend modeli ve son yıllık TÜFE'nin geçmiş hatası.",
  alternates: { canonical: "/karne" },
};

const { calm, high } = backtest.periods;
const rows = [...inflationEstimates].sort(
  (a, b) => high.methods[a.method].meanAbsoluteError - high.methods[b.method].meanAbsoluteError,
);
const bestError = high.methods[rows[0].method].meanAbsoluteError;
const highYear = Number(high.firstTarget.slice(0, 4));

function periodRange({ firstTarget, lastTarget }: { firstTarget: string; lastTarget: string }) {
  return `${formatPeriod(firstTarget)} – ${formatPeriod(lastTarget)}`;
}

export default function ReportCardPage() {
  return (
    <div className="wrap pt-10 sm:pt-14">
      <h1 className="max-w-[17em] text-[clamp(2rem,5.2vw,3.75rem)] leading-[1.08] font-bold tracking-[-0.02em]">
        {formatPeriod(high.firstTarget)}
        {getYearSuffix(highYear)}n beri en iyi tahmin bile ortalama{" "}
        {formatNumber(bestError, 1)} puan yanıldı
      </h1>
      <p className="mt-5 max-w-[42rem] text-lg">
        Her ay aynı soruyu sorduk: 12 ay sonra yıllık enflasyon kaç olur? Üç tahmini, o gün bilinen
        veriyle yapıp gerçekleşen TÜFE ile karşılaştırdık.
      </p>

      <section aria-labelledby="grafik-baslik" className="pt-14">
        <h2 id="grafik-baslik" className="mb-3 text-3xl font-bold">
          Tahmin nerede koptu?
        </h2>
        <ForecastChart />
      </section>

      <section aria-labelledby="tablo-baslik" className="pt-16">
        <h2 id="tablo-baslik" className="mb-4 text-3xl font-bold">
          Ortalama kaç puan yanıldılar?
        </h2>
        <table className="data-table max-w-[54rem]">
          <thead>
            <tr>
              <th scope="col">Tahmin</th>
              <th scope="col">{periodRange(calm)}</th>
              <th scope="col">{periodRange(high)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, method, label }) => (
              <tr key={id}>
                <th scope="row">{label}</th>
                <td className="text-xl font-semibold">
                  {formatNumber(calm.methods[method].meanAbsoluteError, 1, 1)}
                </td>
                <td className="text-xl font-semibold">
                  {formatNumber(high.methods[method].meanAbsoluteError, 1, 1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 max-w-[42rem] text-base text-muted-foreground">
          Yüksek enflasyon dönemi, yıllık TÜFE’nin bir daha %20’nin altına inmediği ilk ayda başlar.
          Art arda gelen aylar birbirine benzer, bu yüzden küçük farklar rastlantı olabilir.
        </p>
      </section>

      <section aria-labelledby="simdi-baslik" className="pt-16">
        <h2 id="simdi-baslik" className="mb-2 text-3xl font-bold">
          Şimdi ne diyorlar?
        </h2>
        <p className="mb-6">12 ay sonrası için yıllık enflasyon tahminleri</p>
        <dl className="flex flex-wrap gap-x-14 gap-y-6">
          {rows.map(({ id, label, annualRate }) => (
            <div key={id} className="flex flex-col-reverse">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-display text-4xl font-bold tracking-tight">
                {formatPercent(annualRate)}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
