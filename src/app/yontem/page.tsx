import type { Metadata } from "next";
import type { ReactNode } from "react";

import backtest from "@/data/inflation-backtest.json";
import inflationData from "@/data/inflation.json";
import loanRates from "@/data/loan-rates.json";
import { formatDateLabel } from "@/lib/formatters";
import { loanRateWeekLabel } from "@/lib/loan-market-data";
import { cpiPeriods, formatPeriod } from "@/lib/purchasing-power";

export const metadata: Metadata = {
  title: "Veri ve yöntem",
  description:
    "Enflasyon Karnesi hangi veriyi kullanır, nasıl hesaplar, nerede yanılabilir? Kaynaklar, tarihler, formüller ve sınırlar.",
  alternates: { canonical: "/yontem" },
};

const lastSurvey = Object.keys(inflationData.series.marketExpectation12m.values).sort().at(-1)!;

const sources = [
  ["Tüketici fiyatları (TÜFE)", "TÜİK", formatPeriod(cpiPeriods[cpiPeriods.length - 1])],
  ["12 ay sonrası enflasyon beklentisi", "TCMB Piyasa Katılımcıları Anketi", formatPeriod(lastSurvey)],
  ["Ortalama kredi faizi", "TCMB, bankaların o hafta açtığı krediler", loanRateWeekLabel],
  ["Ortalama mevduat faizi", "TCMB, 3 aya kadar vadeli TL mevduat", loanRateWeekLabel],
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-8 md:grid md:grid-cols-[16rem_minmax(0,42rem)] md:gap-x-12">
      <h2 className="mb-3 text-2xl leading-tight font-bold">{title}</h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

export default function MethodPage() {
  return (
    <div className="wrap pt-10 sm:pt-14">
      <h1 className="mb-10 max-w-[18em] text-[clamp(2rem,5.2vw,3.75rem)] leading-[1.08] font-bold tracking-[-0.02em]">
        Bu sayıları nereden aldık, nasıl hesapladık?
      </h1>

      <Section title="Veri">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Seri</th>
              <th scope="col">Son veri</th>
            </tr>
          </thead>
          <tbody>
            {sources.map(([name, publisher, period]) => (
              <tr key={name}>
                <th scope="row">
                  {name}
                  <span className="block text-base text-muted-foreground">{publisher}</span>
                </th>
                <td className="align-top">{period}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Hepsi{" "}
          <a href={inflationData.sourceUrl} className="underline underline-offset-4">
            TCMB EVDS
          </a>{" "}
          üzerinden alındı. Enflasyon verisi {formatDateLabel(inflationData.updatedAt)}, kredi ve mevduat
          faizi{" "}
          {formatDateLabel(loanRates.updatedAt)} tarihinde indirildi.
        </p>
      </Section>

      <Section title="Paranın değeri">
        <p>
          Tutar, paranın kenara konduğu ayın TÜFE’si ile son ayın TÜFE’sine oranlanır. Sonuç, bugünkü
          alım gücünü o günün fiyatlarıyla gösterir. Paranın faizde durmadığı varsayılır.
        </p>
        <p>
          Raftaki paketler gerçek bir ürün değildir. Fiyatı TÜFE kadar artan hayali bir üründen, o gün
          100 tane alan paranın bugün kaç tane aldığını gösterir.
        </p>
      </Section>

      <Section title="Tahminler">
        <p>
          <strong>TCMB anketi:</strong> Piyasa katılımcılarının 12 ay sonrası için yıllık enflasyon
          beklentisi.
        </p>
        <p>
          <strong>Son bir yıl aynen sürerse:</strong> Bilinen son yıllık TÜFE’nin 12 ay sonra da aynı
          kalacağı varsayımı.
        </p>
        <p>
          <strong>Trend modeli:</strong> Son yıllık TÜFE’nin 0,6’sı ile son üç ayın yıllığa çevrilmiş
          hızının 0,4’ü toplanır. Ağırlıklar veriyle ayarlanmadı, olduğu gibi sınandı.
        </p>
        <p>
          Sınama {formatPeriod(backtest.periods.all.firstTarget)} ile{" "}
          {formatPeriod(backtest.periods.all.lastTarget)} arasındaki {backtest.periods.all.months} ayı
          kapsar. Yöntemler yalnızca tahmin ayından önceki TÜFE’yi görür. “Ortalama kaç puan yanıldı”,
          tahmin ile gerçekleşen arasındaki farkın yönüne bakılmadan alınan ortalamasıdır.
        </p>
      </Section>

      <Section title="Birikim ve kredi">
        <p>
          Yıllık getiri bileşik kabul edilir ve aylığa çevrilir. Başlangıçtaki oran, TCMB’nin yıllık
          bileşik yayımladığı ortalama mevduat faizidir. Seçtiğin enflasyon her yıl aynı kalırsa paranın
          bugünkü karşılığı hesaplanır.
        </p>
        <p>
          Kredi eşit taksitli hesaplanır. TCMB faizi yıllık bileşik yayımlar, burada aylık karşılığı
          kullanılır.
        </p>
        <p>
          İhtiyaç kredisinde vade uyarısı BDDK’nın 17 Aralık 2026 tarihli 11620 sayılı kararına dayanır:
          250.000 TL’ye kadar en çok 36 ay, üstünde 24 ay. Taşıt ve konut kredisinin vade sınırı
          gösterilmez.
        </p>
      </Section>

      <Section title="Sınırlar">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>TÜFE ortalama bir sepettir. Senin harcaman farklıysa enflasyonun da farklıdır.</li>
          <li>Kredi faizi ortalamadır, bankanın sana vereceği teklif değildir.</li>
          <li>Kredi hesabına faizden alınan vergiler dahil değildir.</li>
          <li>Ortalama mevduat faizi vergi öncesidir. Birikim hesabı stopajı düşmez, net oranı yazman gerekir.</li>
          <li>Enflasyon her yıl aynı kalmaz. Uzun vadeli sonuçlar kabaca yön gösterir.</li>
        </ul>
      </Section>
    </div>
  );
}
