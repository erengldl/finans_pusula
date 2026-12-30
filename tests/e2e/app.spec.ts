import { expect, test, type Page } from "@playwright/test";

import inflation from "../../src/data/inflation.json" with { type: "json" };
import loanRates from "../../src/data/loan-rates.json" with { type: "json" };

const DAY_MS = 24 * 60 * 60 * 1000;
const cpi: Record<string, number> = inflation.series.cpi.values;
const periods = Object.keys(cpi).sort();
const lastPeriod = periods[periods.length - 1];

const pages = [
  ["/", /kenara konan/],
  ["/karne", /puan yanıldı/],
  ["/kredi", "Kredinin taksiti ve gerçek maliyeti"],
  ["/yontem", "Bu sayıları nereden aldık, nasıl hesapladık?"],
] as const;

const lira = (value: number) => `${Math.round(value).toLocaleString("tr-TR")} TL`;
const monthSlider = (page: Page) => page.getByRole("slider", { name: "Paranın kenara konduğu ay" });

test("every page opens directly and is marked in the menu", async ({ page }) => {
  for (const [route, heading] of pages) {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.locator("nav [aria-current=page]")).toHaveAttribute("href", route);
  }
});

test("old calculator addresses lead to the page that replaced them", async ({ page }) => {
  await page.goto("/calculators/loan");
  await expect(page).toHaveURL(/\/kredi$/);

  for (const name of ["compound-interest", "simple-interest", "investment-return"]) {
    await page.goto(`/calculators/${name}`);
    await expect(page).toHaveURL(/\/#birikim$/);
  }
});

test("unknown addresses get a Turkish page with a way back", async ({ page }) => {
  const response = await page.goto("/olmayan-sayfa");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Bu adreste bir sayfa yok" })).toBeVisible();
  await page.getByRole("link", { name: "Paranın değeri sayfasına dön" }).click();
  await expect(monthSlider(page)).toBeVisible();
});

test("the timeline works with the keyboard", async ({ page }) => {
  await page.goto("/");
  const slider = monthSlider(page);

  await slider.focus();
  await page.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /^Ocak 2005,/);
  await expect(page.getByText(lira((10_000 * cpi[periods[0]]) / cpi[lastPeriod]), { exact: true })).toBeVisible();

  await page.keyboard.press("End");
  await expect(page.getByText("10.000 TL", { exact: true })).toBeVisible();
  await expect(page.getByText(/Son veri$/)).toBeVisible();
});

test("the timeline follows the pointer and the typed amount", async ({ page }) => {
  await page.goto("/");
  const slider = monthSlider(page);
  const year = (await page.getByText("2010", { exact: true }).boundingBox())!;
  const y = year.y + year.height / 2;

  await page.mouse.move(year.x + year.width / 2, y);
  await page.mouse.down();
  await expect(slider).toHaveAttribute("aria-valuetext", /(Aralık 2009|Ocak 2010|Şubat 2010),/);
  await page.mouse.move(5, y, { steps: 5 });
  await page.mouse.up();
  await expect(slider).toHaveAttribute("aria-valuetext", /^Ocak 2005,/);

  await page.getByLabel("Kenara konan tutar, TL").fill("250000");
  await expect(page.getByLabel("Kenara konan tutar, TL")).toHaveValue("250.000");
  await expect(
    page.getByText(lira((250_000 * cpi[periods[0]]) / cpi[lastPeriod]), { exact: true }),
  ).toBeVisible();
});

test("an amount with kuruş is not inflated while typing or pasting", async ({ page }) => {
  await page.goto("/");
  const amount = page.getByLabel("Kenara konan tutar, TL");

  await amount.fill("");
  await amount.pressSequentially("1500,50");
  await expect(amount).toHaveValue("1.500,50");
  await amount.fill("10.000,00");
  await expect(amount).toHaveValue("10.000,00");

  await page.getByRole("textbox", { name: "Süre" }).fill("2.5");
  await expect(page.getByText("Süreyi tam yıl olarak yaz.")).toBeVisible();
});

test("the chosen month and amount survive a reload and can be shared", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel("Kenara konan tutar, TL").fill("2500,50");
  await monthSlider(page).press("Home");
  await expect(page).toHaveURL(/\?ay=2005-01&tutar=2500%2C50$/);

  await page.reload();
  await expect(page.getByLabel("Kenara konan tutar, TL")).toHaveValue("2.500,50");
  await expect(monthSlider(page)).toHaveAttribute("aria-valuetext", /^Ocak 2005,/);

  await page.getByRole("button", { name: "Bağlantıyı kopyala" }).click();
  await expect(page.getByText("Bağlantı kopyalandı")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
});

test("a broken shared link falls back to the example", async ({ page }) => {
  await page.goto("/?ay=1999-01&tutar=abc");
  await expect(page.getByLabel("Kenara konan tutar, TL")).toHaveValue("10.000");
  await expect(monthSlider(page)).not.toHaveAttribute("aria-valuetext", /^Ocak 2005,/);
});

test("the home page leads to the report card", async ({ page }) => {
  await page.goto("/");
  await page.locator("main").getByRole("link", { name: /karne/i }).click();
  await expect(page).toHaveURL(/\/karne$/);
});

test("savings plan starts from the TCMB deposit average and warns on long plans", async ({ page }) => {
  await page.goto("/");
  const plan = page.locator("#birikim");
  const rate = page.getByLabel("Yıllık getiri");
  const average = loanRates.rates.deposit.annualEffectiveRate.toLocaleString("tr-TR");
  const longPlan = plan.getByText(/düzeyde kalmayabilir/);

  await expect(rate).toHaveValue(average);
  await expect(plan.getByText(/vergi öncesi.+Kaynak: TCMB, .+ haftası/)).toBeVisible();
  await expect(longPlan).toBeVisible();
  await page.getByRole("textbox", { name: "Süre" }).fill("2");
  await expect(longPlan).toHaveCount(0);

  await rate.fill("20");
  await plan.getByRole("button", { name: "Ortalamayı kullan" }).click();
  await expect(rate).toHaveValue(average);
});

test("loan page warns when a personal loan is longer than the BDDK limit", async ({ page }) => {
  await page.goto("/kredi");
  const warning = page.getByText(/en çok 24 ay/);

  await expect(warning).toHaveCount(0);
  await page.getByLabel("Kredi tutarı").fill("250001");
  await expect(warning).toBeVisible();
  // Sınır yalnızca ihtiyaç kredisi için doğrulandı, hesap yine yapılır.
  await expect(page.getByRole("status").last()).toContainText("36 ay boyunca");
  await page.getByText("Taşıt", { exact: true }).click();
  await expect(warning).toHaveCount(0);
});

test("savings plan starts with an example, reacts to input and explains errors", async ({ page }) => {
  await page.goto("/");
  const result = page.locator("#birikim").getByRole("status").last();
  const duration = page.getByRole("textbox", { name: "Süre" });

  await expect(result).toContainText("5 yıl sonra, bugünün parasıyla");

  // Enflasyon ve getiri sıfırken sonuç, yatırılan paranın kendisidir.
  await page.getByLabel("Yıllık getiri").fill("0");
  await page.getByLabel("Kendi yıllık enflasyon tahminin, yüzde").fill("0");
  await expect(result).toContainText("325.000 TL");

  await duration.fill("");
  await expect(duration).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Sonucu görmek için hatalı alanları düzelt.")).toBeVisible();

  await duration.fill("2");
  await expect(result).toContainText("145.000 TL");
  await page.getByText("Tablo olarak göster").click();
  await expect(page.locator("#birikim").getByRole("table")).toBeVisible();
});

test("savings plan finds when a target is reached", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Hedefe ne zaman?", { exact: true }).click();
  await page.getByLabel("Hedefin, bugünün parasıyla").fill("85000");
  await page.getByLabel("Yıllık getiri").fill("0");
  await page.getByLabel("Kendi yıllık enflasyon tahminin, yüzde").fill("0");
  await expect(page.locator("#birikim").getByRole("status").last()).toContainText("1 yıl");

  await page.getByLabel("Her ay ekleyeceğin tutar").fill("0");
  await expect(page.getByText("Bu planla hedefe ulaşamıyorsun")).toBeVisible();
});

test("loan page uses the TCMB average until the visitor types a rate", async ({ page }) => {
  const monthly = (annual: number) =>
    (Math.round((Math.pow(1 + annual / 100, 1 / 12) - 1) * 10_000) / 100).toLocaleString("tr-TR");
  const { personal, vehicle } = loanRates.rates;

  await page.goto("/kredi");
  const rate = page.getByLabel("Aylık faiz");

  await expect(rate).toHaveValue(monthly(personal.annualEffectiveRate));
  await page.getByText("Taşıt", { exact: true }).click();
  await expect(rate).toHaveValue(monthly(vehicle.annualEffectiveRate));

  await rate.fill("2");
  await page.getByText("Konut", { exact: true }).click();
  await expect(rate).toHaveValue("2");
  // 100.000 TL, 12 ay, aylık %2: 100000 * 0,02 * 1,02^12 / (1,02^12 - 1)
  await page.getByLabel("Kredi tutarı").fill("100000");
  await page.getByLabel("Vade").fill("12");
  await expect(page.getByRole("status").last()).toContainText("9.456 TL");

  await page.getByText("Ay ay ödeme planı").click();
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(13);

  await page.getByRole("button", { name: "Ortalamayı kullan" }).click();
  await expect(rate).toHaveValue(monthly(loanRates.rates.mortgage.annualEffectiveRate));

  await page.getByLabel("Kredi tutarı").fill("");
  await expect(page.getByText("Geçerli bir tutar yaz.")).toBeVisible();
});

test("report card shows the chosen forecast", async ({ page }) => {
  await page.goto("/karne");
  const chart = page.getByRole("figure");

  await expect(chart).toHaveAttribute("aria-label", /TCMB anketi$/);
  await page.getByText("Trend modeli", { exact: true }).first().click();
  await expect(chart).toHaveAttribute("aria-label", /Trend modeli$/);
});

test("mobile pages stay within the screen in both themes", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });

  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });

    for (const [route] of pages) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(overflow, `${route} ${colorScheme}`).toBeLessThanOrEqual(0);
    }
  }
});

test("a very large amount does not push the layout sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByLabel("Kenara konan tutar, TL").fill("9999999999");
  await monthSlider(page).press("End");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );

  expect(overflow).toBeLessThanOrEqual(0);
});

test("loan page dates the TCMB rate and warns once it gets old", async ({ page }) => {
  const weekEnding = new Date(`${loanRates.weekEnding}T12:00:00+03:00`);
  const warning = page.getByText("Bu oran güncel olmayabilir.");

  await page.clock.setFixedTime(new Date(weekEnding.getTime() + 45 * DAY_MS));
  await page.goto("/kredi");
  await expect(page.getByText(/Kaynak: TCMB, .+ haftası/)).toBeVisible();
  await expect(warning).toHaveCount(0);

  await page.clock.setFixedTime(new Date(weekEnding.getTime() + 46 * DAY_MS));
  await page.reload();
  await expect(warning).toBeVisible();
});

test("savings plan warns once the inflation data gets old", async ({ page }) => {
  const [year, month] = lastPeriod.split("-").map(Number);
  const warning = page.getByText(/Bu veri güncel olmayabilir/);

  await page.clock.setFixedTime(new Date(Date.UTC(year, month + 1, 9)));
  await page.goto("/");
  await expect(page.getByText("Gelecek yıllarda enflasyon")).toBeVisible();
  await expect(warning).toHaveCount(0);

  await page.clock.setFixedTime(new Date(Date.UTC(year, month + 1, 10)));
  await page.reload();
  await expect(warning).toBeVisible();
});

test("share image renders as a png", async ({ request }) => {
  const response = await request.get("/opengraph-image");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
  expect((await response.body()).byteLength).toBeGreaterThan(1000);
});
