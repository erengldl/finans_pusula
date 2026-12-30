"""Üç enflasyon tahmin yöntemini geçmiş veriyle sınar.

Soru: Her ay "12 ay sonra yıllık TÜFE kaç olur?" diye sorsaydık, yöntemler kaç puan şaşardı?

Kullanım: python scripts/backtest_inflation.py
Girdi: src/data/inflation.json, çıktı: src/data/inflation-backtest.json
"""

import json
import math
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "src" / "data"
DATA_FILE = DATA_DIR / "inflation.json"
RESULT_FILE = DATA_DIR / "inflation-backtest.json"
HORIZON = 12
HIGH_INFLATION = 20


def shift(period, months):
    year, month = map(int, period.split("-"))
    total = year * 12 + month - 1 + months
    return f"{total // 12}-{total % 12 + 1:02d}"


def round2(value):
    # Sitedeki Math.round ile aynı sonucu verir, Python'un round() işlevi yarımları çifte yuvarlar.
    return math.floor(value * 100 + 0.5) / 100


def change(index, period, months):
    """Endeksin yüzde değişimi: months 1 ise aylık, 12 ise yıllık."""
    return round2((index[period] / index[shift(period, -months)] - 1) * 100)


# Tahmin ayında bir önceki ayın TÜFE'si biliniyor. Yöntemler daha yenisini göremez.


def forecast_last_annual(cpi, month):
    return change(cpi, shift(month, -1), 12)


def forecast_trend(cpi, month):
    last_three = [change(cpi, shift(month, -i), 1) for i in (1, 2, 3)]
    annualized = round2(((1 + sum(last_three) / 3 / 100) ** 12 - 1) * 100)
    return round2(0.6 * forecast_last_annual(cpi, month) + 0.4 * annualized)


def mean_absolute_error(errors):
    """Tahmin ortalama kaç puan şaştı? Yönü önemsemez."""
    return sum(abs(error) for error in errors) / len(errors)


def mean_error(errors):
    """Tahmin hangi yöne şaştı? Eksi: düşük tahmin, artı: yüksek tahmin."""
    return sum(errors) / len(errors)


def backtest(cpi, survey):
    """Her tahmin ayı için gerçekleşen TÜFE'yi ve yöntemlerin hatasını (tahmin - gerçekleşen) verir."""
    rows = []
    for month in survey:
        target = shift(month, HORIZON)
        if target not in cpi:
            break
        actual = change(cpi, target, 12)
        forecasts = {
            "lastAnnual": forecast_last_annual(cpi, month),
            "trend": forecast_trend(cpi, month),
            "survey": survey[month],
        }
        errors = {name: forecast - actual for name, forecast in forecasts.items()}
        rows.append(
            {"month": month, "target": target, "actual": actual, "forecasts": forecasts, "errors": errors}
        )
    return rows


def high_inflation_start(cpi):
    """Yıllık TÜFE'nin bir daha %20'nin altına inmediği dönemin ilk ayı."""
    months = [month for month in cpi if shift(month, -12) in cpi]
    return shift(max(m for m in months if change(cpi, m, 12) < HIGH_INFLATION), 1)


def summarize(rows):
    return {
        "firstTarget": rows[0]["target"],
        "lastTarget": rows[-1]["target"],
        "months": len(rows),
        "methods": {
            name: {
                "meanAbsoluteError": round2(mean_absolute_error([r["errors"][name] for r in rows])),
                "meanError": round2(mean_error([r["errors"][name] for r in rows])),
            }
            for name in rows[0]["errors"]
        },
    }


def build_result(data):
    cpi = data["series"]["cpi"]["values"]
    survey = data["series"]["marketExpectation12m"]["values"]
    rows = backtest(cpi, survey)
    start = high_inflation_start(cpi)
    next_month = shift(max(cpi), 1)
    return {
        "periods": {
            "all": summarize(rows),
            "calm": summarize([r for r in rows if r["target"] < start]),
            "high": summarize([r for r in rows if r["target"] >= start]),
        },
        "currentForecasts": {
            "lastAnnual": forecast_last_annual(cpi, next_month),
            "trend": forecast_trend(cpi, next_month),
        },
        # Sitedeki grafik için: tahmin edilen ay, gerçekleşen ve üç tahmin
        "months": [{"target": r["target"], "actual": r["actual"], **r["forecasts"]} for r in rows],
    }


def main():
    result = build_result(json.loads(DATA_FILE.read_text(encoding="utf-8")))
    # Ayların her biri tek satırda dursun, veri değişince fark okunabilsin.
    months = ",\n    ".join(json.dumps(row) for row in result["months"])
    text = json.dumps({**result, "months": []}, indent=2).replace('"months": []', f'"months": [\n    {months}\n  ]')
    RESULT_FILE.write_text(text + "\n", encoding="utf-8", newline="\n")
    for name, period in result["periods"].items():
        print(f"\n{name}: {period['firstTarget']} - {period['lastTarget']}, {period['months']} ay")
        for method, score in period["methods"].items():
            print(f"  {method:<11} MAE {score['meanAbsoluteError']:6.2f}   yön {score['meanError']:+7.2f}")


if __name__ == "__main__":
    main()
