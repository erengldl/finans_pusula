# Finans Pusula

Türkçe, mobil uyumlu finans hesaplama uygulaması. Kredi, birikim, yatırım ve enflasyon etkisini sade ekranlarla gösterir; kaynak ve metodolojiyi açık tutar.

## Canlı Demo

- Production deployment Vercel üzerinde çalışır.
- Canonical/base URL `NEXT_PUBLIC_SITE_URL` ile belirlenir.
- Ortalama kredi faizi TCMB verisidir. Banka kartlarındaki oranlar örnektir ve UI içinde böyle belirtilir.

## Ekran Görüntüleri

Önerilen ekranlar:

- Ana sayfa
- Kredi hesaplayıcı
- Birikim / yatırım hesaplayıcısı
- Aylık yol haritası ve PDF çıktı

İstersen bu görselleri `docs/screenshots/` altında tutabilirsin.

## Özellikler

- Bileşik faiz, basit faiz, yatırım getirisi ve kredi hesaplayıcıları
- Düzenli plan ve hedefe ulaşma modu
- Katkı zamanlaması seçimi
- Şubat / Temmuz artış modeli
- Enflasyon etkisini bugünün parasıyla gösterme
- Kredi için nominal ödeme, nominal toplam maliyet ve bugünkü değer karşılaştırması
- Ay bazlı yol haritası ve PDF checklist
- TCMB EVDS ve banka partner feed entegrasyonları
- Upstash Redis tabanlı production storage
- Vercel Analytics ile gizlilik dostu event tracking
- SEO, canonical, Open Graph, Twitter card, sitemap, robots ve manifest desteği

## Mimari

- `src/lib/finance.ts`: finans motoru ve limitler
- `src/lib/validation.ts`: Zod şemaları
- `src/lib/server/loan-market-store.ts`: snapshot akışı ve refresh mantığı
- `src/lib/server/loan-market-storage.ts`: memory / Redis / read-only seed adapter seçimi
- `src/app/`: App Router sayfaları, metadata ve özel route dosyaları
- `src/components/`: hesaplayıcılar, paneller ve ortak UI bileşenleri

## Ortam Değişkenleri

`.env.example` içindeki temel alanlar:

- `NEXT_PUBLIC_SITE_URL`
- `TCMB_EVDS_API_KEY`
- `TCMB_EVDS_SERIES_ENDPOINT_TEMPLATE`
- `TCMB_EVDS_SERIES_PERSONAL`
- `TCMB_EVDS_SERIES_PERSONAL_FIELD`
- `TCMB_EVDS_SERIES_VEHICLE`
- `TCMB_EVDS_SERIES_VEHICLE_FIELD`
- `TCMB_EVDS_SERIES_MORTGAGE`
- `TCMB_EVDS_SERIES_MORTGAGE_FIELD`
- `LOAN_MARKET_AUTO_REFRESH`
- `LOAN_MARKET_REFRESH_HOURS`
- `LOAN_MARKET_REFRESH_TOKEN`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `LOAN_BANK_FEED_<BANKA>_URL`
- `LOAN_BANK_FEED_<BANKA>_TOKEN`

Production ortamında `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN` yoksa uygulama kalıcı storage yerine read-only seed snapshot kullanır.

## Enflasyon Verisi

`src/data/inflation.json` dosyasındaki dört aylık seri TCMB EVDS'den gelir. TÜFE ve çekirdek B endekslerini TÜİK, 12 ay sonrası enflasyon beklentilerini TCMB yayımlar.

Veriyi güncellemek için [EVDS](https://evds3.tcmb.gov.tr/) hesabından alınan anahtarı `.env.local` dosyasına `TCMB_EVDS_API_KEY=` satırıyla ekle ve çalıştır:

```bash
python scripts/update_inflation_data.py
```

Betik ek paket istemez (Python 3.10+). Eksik ay, geçersiz değer veya kaybolan geçmiş veri görürse dosyayı değiştirmez.

## Kredi Faizi Verisi

`src/data/loan-rates.json`, TCMB'nin haftalık [Kredi Faiz Oranları](https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Faiz+Istatistikleri/Haftalik/Kredi+Faiz+Oranlari/) istatistiğindeki son haftayı tutar. Aynı anahtarla güncellenir:

```bash
python scripts/update_loan_rates.py
```

| Kredi | EVDS serisi | Yıllık efektif | Aylık karşılığı |
|---|---|---|---|
| İhtiyaç | `TP.KTF10` | %60,06 | %4,00 |
| Taşıt | `TP.KTF11` | %44,79 | %3,13 |
| Konut | `TP.KTF12` | %41,44 | %2,93 |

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

- Vitest: efektif yıllık oran dönüşümü, katkı timing'i, Şubat / Temmuz artışları, yıl geçişi, limitler, hedefe ulaşamama nedenleri, kredi taksit yuvarlama ve bugünkü değer
- Playwright: ana sayfa, dört route, kredi tipi değişimi, validation hataları, ödeme planı, PDF indirme, doğrudan route açılışı, mobil yatay taşma ve eskiyen kredi faizi uyarısı

## Deployment

- Uygulama Vercel üzerinde Node.js runtime ile deploy edilir.
- `@upstash/redis` Marketplace entegrasyonu production storage için tercih edilir.
- `@vercel/analytics` client tarafında hafif event tracking için kullanılır.
- `manifest.webmanifest`, `robots.txt`, `sitemap.xml` ve Open Graph image App Router özel dosyaları üzerinden üretilir.

## Sınırlamalar

- Bu uygulama finansal tavsiye vermez.
- Kredi oranları, masraflar ve banka teklifleri yalnızca karşılaştırma amaçlıdır.
- Upstash Redis bağlantısı yoksa production ortamında kalıcı snapshot saklanmaz; uygulama seed snapshot ile çalışır.
- Banka partner feed'leri tanımlı değilse ilgili kartlar link-out snapshot olarak gösterilir.
- Enflasyon ve getiri varsayımları kullanıcı girdisine veya referans veri setine dayanır.
