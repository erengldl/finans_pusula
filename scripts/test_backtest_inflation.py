import json
import unittest

from backtest_inflation import (
    DATA_FILE,
    RESULT_FILE,
    backtest,
    build_result,
    change,
    forecast_last_annual,
    forecast_trend,
    mean_absolute_error,
    mean_error,
    shift,
)


def steady_index(first, months, monthly_rate):
    return {shift(first, i): 100 * (1 + monthly_rate) ** i for i in range(months)}


class BacktestTest(unittest.TestCase):
    def test_error_measures(self):
        self.assertEqual(mean_absolute_error([-10, 4, 0, -2]), 4)
        self.assertEqual(mean_error([-10, 4, 0, -2]), -2)

    def test_shift_crosses_years(self):
        self.assertEqual(shift("2025-12", 1), "2026-01")
        self.assertEqual(shift("2026-01", -13), "2024-12")

    def test_steady_inflation_has_no_error(self):
        cpi = steady_index("2020-01", 48, 0.02)
        rows = backtest(cpi, {"2022-06": change(cpi, "2023-06", 12)})
        self.assertEqual(rows[0]["target"], "2023-06")
        for error in rows[0]["errors"].values():
            self.assertAlmostEqual(error, 0, delta=0.02)

    def test_forecasts_cannot_see_the_forecast_month(self):
        cpi = steady_index("2020-01", 48, 0.02)
        changed = {m: value * 5 if m >= "2022-06" else value for m, value in cpi.items()}
        for forecast in (forecast_last_annual, forecast_trend):
            self.assertEqual(forecast(cpi, "2022-06"), forecast(changed, "2022-06"))

    def test_saved_result_matches_current_data(self):
        saved = json.loads(RESULT_FILE.read_text(encoding="utf-8"))
        current = build_result(json.loads(DATA_FILE.read_text(encoding="utf-8")))
        self.assertEqual(saved, current, "python scripts/backtest_inflation.py çalıştır")


if __name__ == "__main__":
    unittest.main()
