import unittest

from update_loan_rates import SERIES, latest_common_week, parse_weekly


def payload(*rows):
    return {"items": [{"Tarih": day, "TP_X": value} for day, value in rows]}


class LoanRatesTest(unittest.TestCase):
    def test_includes_the_deposit_rate_the_savings_plan_starts_from(self):
        self.assertEqual(SERIES["deposit"], "TP.TRY.MT02")

    def test_converts_dates_and_skips_unpublished_weeks(self):
        result = parse_weekly(payload(("18-12-2026", "60.06"), ("25-12-2026", None)), "TP.X")
        self.assertEqual(result, {"2026-12-18": 60.06})

    def test_rejects_unusable_values(self):
        for value in ("0", "-1", "nan", "yok"):
            with self.subTest(value), self.assertRaises(ValueError):
                parse_weekly(payload(("18-12-2026", value)), "TP.X")

    def test_uses_the_last_week_every_series_has(self):
        full = {"2026-12-11": 1.0, "2026-12-18": 2.0}
        self.assertEqual(
            latest_common_week({"a": full, "b": {"2026-12-11": 3.0}}), "2026-12-11"
        )
        with self.assertRaises(ValueError):
            latest_common_week({"a": full, "b": {}})


if __name__ == "__main__":
    unittest.main()
