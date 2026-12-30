"""TCMB'nin haftalık ortalama kredi ve mevduat faizlerini çeker ve src/data/loan-rates.json dosyasına yazar.

Oranlar yıllık efektiftir ve yalnızca faizi kapsar, vergi ile masraf içermez.

Kullanım: python scripts/update_loan_rates.py
Anahtar: TCMB_EVDS_API_KEY ortam değişkeni veya .env.local dosyası.
"""

import json
import math
import sys
from datetime import datetime, timedelta

from update_inflation_data import ROOT, fetch, read_api_key

DATA_FILE = ROOT / "src" / "data" / "loan-rates.json"

SERIES = {
    "personal": "TP.KTF10",
    "vehicle": "TP.KTF11",
    "mortgage": "TP.KTF12",
    "deposit": "TP.TRY.MT02",  # 3 aya kadar vadeli TL mevduat
}


def parse_weekly(payload, code):
    """EVDS cevabını {"2026-12-18": 60.06, ...} biçimine çevirir."""
    values = {}
    for item in payload["items"]:
        raw = item[code.replace(".", "_")]
        if raw is None:
            continue
        value = float(raw)
        if not math.isfinite(value) or value <= 0:
            raise ValueError(f"{item['Tarih']} için geçersiz değer {raw}")
        values[datetime.strptime(item["Tarih"], "%d-%m-%Y").date().isoformat()] = value
    return values


def latest_common_week(series):
    """Bütün serilerin yayımlandığı son haftayı verir."""
    weeks = set.intersection(*(set(values) for values in series.values()))
    if not weeks:
        raise ValueError("serilerin ortak haftası yok")
    return max(weeks)


def main():
    api_key = read_api_key()
    first_month = (datetime.now() - timedelta(days=90)).strftime("%Y-%m")
    try:
        series = {
            name: parse_weekly(fetch(code, first_month, api_key), code)
            for name, code in SERIES.items()
        }
        week = latest_common_week(series)
    except (OSError, KeyError, ValueError) as error:
        sys.exit(f"Faizler alınamadı veya bozuk, dosya değişmedi. {error}")

    rates = {
        name: {"code": code, "annualEffectiveRate": series[name][week]}
        for name, code in SERIES.items()
    }
    print(week, {name: item["annualEffectiveRate"] for name, item in rates.items()})

    old = json.loads(DATA_FILE.read_text(encoding="utf-8")) if DATA_FILE.exists() else {}
    if old.get("weekEnding", "") > week:
        sys.exit(f"Kayıtlı hafta {old['weekEnding']} daha yeni, dosya değişmedi.")
    if old.get("weekEnding") == week and old.get("rates") == rates:
        print("Yeni veri yok, dosya değişmedi.")
        return

    data = {
        "updatedAt": datetime.now().astimezone().isoformat(timespec="seconds"),
        "source": "TCMB, EVDS üzerinden",
        "sourceUrl": "https://evds3.tcmb.gov.tr/",
        "weekEnding": week,
        "rates": rates,
    }
    DATA_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    print(f"Yazıldı: {DATA_FILE.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
