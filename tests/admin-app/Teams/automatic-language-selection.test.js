import { test, expect, chromium } from "@playwright/test";
import "dotenv/config";

import { HeaderComponent } from "../../../components/admin-center/header.component";
import { AdminCenterLoginPage } from "../../../pages/admin-center/admin-center-login-page";

const cases = [
  {
    name: "English (US)",
    chromeLang: "en-US",
    locale: "en-US",
    acceptLanguage: "en-US,en;q=0.9",
    expected: "en-us",
  },
  {
    name: "Spanish (Spain)",
    chromeLang: "es-ES",
    locale: "es-ES",
    acceptLanguage: "es-ES,es;q=0.9",
    expected: "es-es",
  },
  {
    name: "French (France)",
    chromeLang: "fr-FR",
    locale: "fr-FR",
    acceptLanguage: "fr-FR,fr;q=0.9",
    expected: "fr-fr",
  },
  {
    name: "German (Germany)",
    chromeLang: "de-DE",
    locale: "de-DE",
    acceptLanguage: "de-DE,de;q=0.9",
    expected: "de-de",
  },
];

test.describe("Admin Center - Header - Automatic language selection", () => {
  const adminURL = process.env.ADMIN_URL;
  if (!adminURL) {
    throw new Error("ADMIN_URL is undefined. Make sure ADMIN_URL is set in your .env file.");
  }

  for (const c of cases) {
    test.describe(`${c.name}`, () => {
      /** @type {import('@playwright/test').Browser} */
      let browser;
      /** @type {import('@playwright/test').BrowserContext} */
      let context;
      /** @type {import('@playwright/test').Page} */
      let page;

      /** @type {import('@playwright/test').Locator} */
      let languageSelect;
      /** @type {HeaderComponent} */
      let headerComponent;

      test.beforeEach(async () => {
        browser = await chromium.launch({
          headless: false,
          args: [`--lang=${c.chromeLang}`],
        });

        context = await browser.newContext({
          locale: c.locale,
          extraHTTPHeaders: { "Accept-Language": c.acceptLanguage },
        });

        page = await context.newPage();

        const loginPage = new AdminCenterLoginPage(page, adminURL);
        headerComponent = new HeaderComponent(page);

        await loginPage.navigateToAdminLogin();

        await page.waitForLoadState("domcontentloaded");

        languageSelect = page.locator("select.form-select.form-select-sm");
        await languageSelect.waitFor({ state: "attached", timeout: 30000 });
      });

      test.afterEach(async () => {
        await context?.close();
        await browser?.close();
      });

      test(`Preferred language -> dropdown ${c.expected}`, async () => {
        await expect.poll(async () => await languageSelect.inputValue(), { timeout: 30000 }).toBe(c.expected);

        const selected = await headerComponent.getSelectedLanguage();
        await expect(selected).toBe(c.expected);
      });
    });
  }
});
