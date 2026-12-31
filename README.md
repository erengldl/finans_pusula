# Enflasyon Karnesi

Kenara konan para bugün ne kadar eder, enflasyon tahminleri ne kadar tuttu, kredi gerçekte kaça gelir? Sorulara TÜİK ve TCMB verisiyle cevap veren Türkçe web sitesi. Eski adı Finans Pusula.

## Canlı Demo

- Production deployment Vercel üzerinde çalışır.
- Canonical/base URL `NEXT_PUBLIC_SITE_URL` ile belirlenir.
- Ortalama kredi ve mevduat faizi TCMB verisidir.

## Sayfalar

| Sayfa | Cevapladığı soru |
|---|---|
| Paranın değeri `/` | Seçilen ayda kenara konan para bugün o günün parasıyla ne kadar eder? Altındaki planlayıcı birikimi bugünün parasıyla gösterir. |
| Karne `/karne` | Üç enflasyon tahmini 12 ay sonrasını kaç puan ıskaladı? |
| Kredi `/kredi` | Taksit ne kadar, toplam ödeme bugünün parasıyla kaça gelir? |
| Yöntem `/yontem` | Veri nereden geldi, nasıl hesaplandı, nerede yanılabilir? |

Eski `/calculators/...` adresleri yeni sayfalara yönlenir. Site açık ve koyu temada, mobilde ve klavyeyle kullanılır.

## Mimari

- `src/lib/finance.ts`: finans motoru ve limitler
- `src/lib/purchasing-power.ts`: TÜFE ile alım gücü hesabı
- `src/lib/validation.ts`: Zod şemaları
- `src/app/`: App Router sayfaları, metadata ve özel route dosyaları
- `src/components/`: zaman çizgisi, planlayıcılar, grafik ve form alanları
- `src/app/globals.css`: açık ve koyu temanın renkleri

## Ortam Değişkenleri

- `NEXT_PUBLIC_SITE_URL`: sitenin adresi
- `TCMB_EVDS_API_KEY`: yalnızca veri betikleri kullanır, sitenin çalışması için gerekmez

## Enflasyon Verisi

`src/data/inflation.json` dosyasındaki dört aylık seri TCMB EVDS'den gelir. TÜFE ve çekirdek B endekslerini TÜİK, 12 ay sonrası enflasyon beklentilerini TCMB yayımlar.

Veriyi güncellemek için [EVDS](https://evds3.tcmb.gov.tr/) hesabından alınan anahtarı `.env.local` dosyasına `TCMB_EVDS_API_KEY=` satırıyla ekle ve çalıştır:

```bash
python scripts/update_inflation_data.py
```

Betik ek paket istemez (Python 3.10+). Eksik ay, geçersiz değer veya kaybolan geçmiş veri görürse dosyayı değiştirmez.

`.github/workflows/veri-guncelle.yml` her ayın 6'sında iki veri betiğini de çalıştırır. Yeni veri varsa pull request açar, birleştirme elle yapılır. Çalışması için depoda `TCMB_EVDS_API_KEY` gizli değeri ve Actions ayarlarında pull request açma izni gerekir.

## Kredi ve Mevduat Faizi Verisi

`src/data/loan-rates.json`, TCMB'nin haftalık [Kredi Faiz Oranları](https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Faiz+Istatistikleri/Haftalik/Kredi+Faiz+Oranlari/) ve [Mevduat Faiz Oranları](https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Faiz+Istatistikleri/Haftalik/Mevduat+Faiz+Oranlari/) istatistiklerindeki son ortak haftayı tutar. Aynı anahtarla güncellenir:

```bash
python scripts/update_loan_rates.py
```

| Faiz | EVDS serisi | Yıllık efektif | Aylık karşılığı |
|---|---|---|---|
| İhtiyaç | `TP.KTF10` | %60,06 | %4,00 |
| Taşıt | `TP.KTF11` | %44,79 | %3,13 |
| Konut | `TP.KTF12` | %41,44 | %2,93 |
| Mevduat, 3 aya kadar vadeli | `TP.TRY.MT02` | %44,97 | |

Tablo 18 Aralık 2026 haftasına aittir. TCMB oranları yıllık efektif yayımlar, bu yüzden aylık karşılık 12'ye bölerek değil `(1 + yıllık)^(1/12) - 1` ile bulunur.

- Oran bankaların o hafta açtığı kredilerin ortalamasıdır, kişiye özel teklif değildir.
- Efektif oran yalnızca faiz ve anapara ödemelerinden hesaplanır. Vergi ve masraf dahil değildir.
- Haftadan haftaya oynayabilir. Taşıt kredisi 6 Kasım - 18 Aralık 2026 arasında %39,16 ile %47,79 arasında gezdi.

## Tahminler Ne Kadar Tuttu?

`scripts/backtest_inflation.py` her ay "12 ay sonra yıllık TÜFE kaç olur?" sorusunu üç yöntemle yanıtlar ve gerçekleşenle karşılaştırır. Yöntemler yalnızca tahmin ayından önceki TÜFE'yi görür.

30 Aralık 2026 verisiyle ortalama mutlak hata, puan. Parantez içi ortalama yön: eksi, tahminin düşük kaldığını gösterir.

| Yöntem | Tümü (155 ay) | Ocak 2014 - Ekim 2021 (94 ay) | Kasım 2021 - Kasım 2026 (61 ay) |
|---|---|---|---|
| Son yıllık TÜFE aynen devam eder | 12,11 (-1,99) | 3,98 (-1,28) | 24,64 (-3,09) |
| Trend modeli (0,6 / 0,4) | 12,73 (-1,16) | 4,30 (-1,09) | 25,71 (-1,25) |
| TCMB Piyasa Katılımcıları Anketi | 11,39 (-10,72) | 4,06 (-2,96) | 22,69 (-22,69) |

- Aylar tahmin edilen aya göredir. İkinci dönem, yıllık TÜFE'nin bir daha %20'nin altına inmediği ilk ayda başlar.
- Art arda gelen tahminler aynı ayları paylaşır. 155 ay, 155 bağımsız gözlem değildir ve küçük farklar rastlantı olabilir.
- Trend modelinin ağırlıkları bu veriyle ayarlanmadı, olduğu gibi sınandı.

## Geliştirme

Gereksinim:

- Node.js 20.9+

Kurulum ve geliştirme:

```bash
npm ci
npm run dev
```

Varsayılan adres:

```bash
http://localhost:3000
```

## Doğrulama

Çalıştırılacak komutlar:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

Test kapsamı:

- Vitest: alım gücü, Türkçe sayı girişi, efektif yıllık oran dönüşümü, katkı timing'i, Şubat / Temmuz artışları, yıl geçişi, limitler, hedefe ulaşamama nedenleri, kredi taksit yuvarlama ve bugünkü değer
- Playwright: dört sayfa ve eski adresler, zaman çizgisinin fare ve klavyeyle kullanımı, birikim ve hedef planı, kredi hesabı, hatalı giriş, iki temada mobil taşma ve eskiyen veri uyarıları

## Deployment

- Uygulama Vercel üzerinde Node.js runtime ile deploy edilir.
- `@vercel/analytics` client tarafında hafif event tracking için kullanılır.
- `manifest.webmanifest`, `robots.txt`, `sitemap.xml` ve Open Graph image App Router özel dosyaları üzerinden üretilir.

## Sınırlamalar

- Bu uygulama finansal tavsiye vermez.
- Kredi oranları ve masraflar yalnızca karşılaştırma amaçlıdır.
- Enflasyon ve getiri varsayımları kullanıcı girdisine veya referans veri setine dayanır.
