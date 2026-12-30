import unittest

from update_inflation_data import parse_series


def payload(*rows):
    return {"items": [{"Tarih": period, "TP_X": value} for period, value in rows]}


class ParseSeriesTest(unittest.TestCase):
    def test_converts_periods_and_crosses_year_end(self):
        result = parse_series(payload(("2025-12", "10.5"), ("2026-1", "11.0")), "TP.X", "2025-12")
        self.assertEqual(result, {"2025-12": 10.5, "2026-01": 11.0})

    def test_ignores_months_not_published_yet(self):
        result = parse_series(payload(("2026-1", "10"), ("2026-2", None)), "TP.X", "2026-01")
        self.assertEqual(result, {"2026-01": 10.0})

    def test_rejects_unusable_series(self):
        cases = {
            "eksik ay": payload(("2026-1", "10"), ("2026-2", None), ("2026-3", "12")),
            "başı kesik": payload(("2026-2", "10")),
            "boş": payload(),
            "sıfır": payload(("2026-1", "0")),
            "nan": payload(("2026-1", "nan")),
            "metin": payload(("2026-1", "yok")),
        }
        for name, case in cases.items():
            with self.subTest(name), self.assertRaises(ValueError):
                parse_series(case, "TP.X", "2026-01")


if __name__ == "__main__":
    unittest.main()
