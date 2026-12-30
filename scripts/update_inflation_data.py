"""TCMB EVDS'den enflasyon serilerini çeker, doğrular ve src/data/inflation.json dosyasına yazar.

Kullanım: python scripts/update_inflation_data.py
Anahtar: TCMB_EVDS_API_KEY ortam değişkeni veya .env.local dosyası.
"""

import json
import math
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

import backtest_inflation

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "src" / "data" / "inflation.json"
API_URL = "https://evds3.tcmb.gov.tr/igmevdsms-dis/"

# Ad: (EVDS seri kodu, serinin ilk ayı)
SERIES = {
    # 2003=100 serisi (TP.GENENDEKS.T1) 2026'da yayımlanan oranlardan 0,01 puan sapabiliyor.
    "cpi": ("TP.TUKFIY2025.GENEL", "2005-01"),
    "coreB": ("TP.FE25.OKTG03", "2005-01"),
    "marketExpectation12m": ("TP.PKAUO.S01.E.U", "2013-01"),
    "realSectorExpectation12m": ("TP.ENFBEK.IYA12ENF", "2015-01"),
}


def read_api_key():
    key = os.environ.get("TCMB_EVDS_API_KEY", "")
    env_file = ROOT / ".env.local"
    if not key and env_file.exists():
        for line in env_file.read_text(encoding="utf-8-sig").splitlines():
            name, _, value = line.partition("=")
            if name.strip() == "TCMB_EVDS_API_KEY":
                key = value.strip()
    if not key:
        sys.exit("TCMB_EVDS_API_KEY bulunamadı. .env.local dosyasına ekle.")
    return key


def fetch(code, first_month, api_key):
    year, month = first_month.split("-")
    # shortcut: EVDS istek başına 1000 gözlem veriyor, aylık seri 83 yılda dolar
    url = (
        f"{API_URL}series={code}&startDate=01-{month}-{year}"
        f"&endDate=31-12-{datetime.now().year}&type=json"
    )
    request = urllib.request.Request(url, headers={"key": api_key})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def parse_series(payload, code, first_month):
    """EVDS cevabını {"2003-01": 94.77, ...} biçimine çevirir, eksik ay varsa hata verir."""
    values = {}
    for item in payload["items"]:
        raw = item[code.replace(".", "_")]
        if raw is None:
            continue
        value = float(raw)
        if not math.isfinite(value) or value <= 0:
            raise ValueError(f"{code}: {item['Tarih']} için geçersiz değer {raw}")
        year, month = item["Tarih"].split("-")
        values[f"{year}-{int(month):02d}"] = value

    if not values:
        raise ValueError(f"{code}: hiç veri gelmedi")

    year, month = map(int, first_month.split("-"))
    for period in values:
        expected = f"{year}-{month:02d}"
        if period != expected:
            raise ValueError(f"{code}: {expected} bekleniyordu, {period} geldi")
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)
    return values


def main():
    api_key = read_api_key()
    series = {}
    for name, (code, first_month) in SERIES.items():
        try:
            values = parse_series(fetch(code, first_month, api_key), code, first_month)
        except urllib.error.HTTPError as error:
            hint = " Anahtar kabul edilmedi." if error.code in (401, 403) else ""
            sys.exit(f"{code}: EVDS {error.code} döndürdü.{hint}")
        except (urllib.error.URLError, TimeoutError, KeyError, ValueError) as error:
            sys.exit(f"{code}: veri alınamadı veya bozuk. {error}")
        series[name] = {"code": code, "values": values}
        print(f"{name}: {len(values)} ay, son {max(values)} = {values[max(values)]}")

    old = json.loads(DATA_FILE.read_text(encoding="utf-8")) if DATA_FILE.exists() else {}
    if old.get("series") == series:
        print("Yeni veri yok, dosya değişmedi.")
        return

    for name, item in old.get("series", {}).items():
        new_values = series.get(name, {}).get("values", {})
        for period, value in item["values"].items():
            if period not in new_values:
                sys.exit(f"{name}: kayıtlı {period} verisi yeni cevapta yok, dosya değişmedi.")
            if new_values[period] != value:
                print(f"Düzeltilmiş veri: {name} {period} {value} -> {new_values[period]}")

    data = {
        "updatedAt": datetime.now().astimezone().isoformat(timespec="seconds"),
        "source": "TÜİK ve TCMB, EVDS üzerinden",
        "sourceUrl": "https://evds3.tcmb.gov.tr/",
        "series": series,
    }
    DATA_FILE.parent.mkdir(exist_ok=True)
    DATA_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    print(f"Yazıldı: {DATA_FILE.relative_to(ROOT)}")
    backtest_inflation.main()


if __name__ == "__main__":
    main()
