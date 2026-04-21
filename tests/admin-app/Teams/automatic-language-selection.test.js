import { test, expect, chromium } from "@playwright/test";
import "dotenv/config";

import { HeaderComponent } from "../../../components/admin-center/header.component";
import { AdminCenterLoginPage } from "../../../pages/admin-center/admin-center-login-page";

const cases = [
  // Original 4 languages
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
  // New languages added by IXHS-7748
  {
    name: "Portuguese (Brazil)",
    chromeLang: "pt-BR",
    locale: "pt-BR",
    acceptLanguage: "pt-BR,pt;q=0.9",
    expected: "pt-br",
  },
  {
    name: "Japanese",
    chromeLang: "ja-JP",
    locale: "ja-JP",
    acceptLanguage: "ja-JP,ja;q=0.9",
    expected: "ja-jp",
  },
  {
    name: "Korean",
    chromeLang: "ko-KR",
    locale: "ko-KR",
    acceptLanguage: "ko-KR,ko;q=0.9",
    expected: "ko-kr",
  },
  {
    name: "Chinese Simplified",
    chromeLang: "zh-CN",
    locale: "zh-CN",
    acceptLanguage: "zh-CN,zh;q=0.9",
    expected: "zh-hans",
  },
  {
    name: "Italian",
    chromeLang: "it-IT",
    locale: "it-IT",
    acceptLanguage: "it-IT,it;q=0.9",
    expected: "it-it",
  },
  {
    name: "Dutch",
    chromeLang: "nl-NL",
    locale: "nl-NL",
    acceptLanguage: "nl-NL,nl;q=0.9",
    expected: "nl-nl",
  },
  {
    name: "Turkish",
    chromeLang: "tr-TR",
    locale: "tr-TR",
    acceptLanguage: "tr-TR,tr;q=0.9",
    expected: "tr-tr",
  },
  {
    name: "Arabic (Saudi Arabia)",
    chromeLang: "ar-SA",
    locale: "ar-SA",
    acceptLanguage: "ar-SA,ar;q=0.9",
    expected: "ar-sa",
  },
  {
    name: "Polish",
    chromeLang: "pl-PL",
    locale: "pl-PL",
    acceptLanguage: "pl-PL,pl;q=0.9",
    expected: "pl-pl",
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

      /** @type {HeaderComponent} */
      let headerComponent;

      test.beforeEach(async () => {
        browser = await chromium.launch({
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

        // 60 s to absorb CI cold-start latency: Blazor Server renders components
        // asynchronously via SignalR after domcontentloaded, so the select can appear
        // well after the initial DOM load event fires.
        await headerComponent.languageSelect.waitFor({ state: "attached", timeout: 60000 });
      });

      test.afterEach(async () => {
        // browser.close() with headless:false can hang waiting for a clean
        // CDP shutdown that never arrives. Race it against a 5s timeout so
        // the next test's beforeEach is not blocked indefinitely.
        await Promise.race([browser?.close(), new Promise((resolve) => setTimeout(resolve, 5000))]);
      });

      test(
        `IXHS-4872: Preferred language auto-selected -> ${c.expected}`,
        { tag: ["@IXHS-7748", "@IXHS-4872", "@IXHS-6824"] },
        async () => {
          await expect
            .poll(async () => await headerComponent.languageSelect.inputValue(), { timeout: 30000 })
            .toBe(c.expected);
        }
      );
    });
  }
});
