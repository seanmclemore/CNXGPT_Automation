import { test as base } from "@playwright/test";
import { BaseApiClient } from "../api-clients/base.client";
import { AssistantsClient } from "../api-clients/assistant.client";
import { loginWithout2fa } from "../utils/login-b2c-helper";
import * as dotenv from "dotenv";
dotenv.config();

export const test = base.extend({
  ENV: { ...process.env },
  browserForApi: [
    async ({ browser }, use) => {
      // This runs once per worker
      const context = await browser.newContext();
      const page = await context.newPage();

      try {
        const baseClient = new BaseApiClient();
        await page.goto(baseClient.baseURL);
        await page.getByTestId("openid").click();
        await loginWithout2fa(page, process.env.email, process.env.password);
        await page.waitForLoadState("networkidle");
        await page.getByTestId("presets-button").waitFor({ state: "visible" });

        // Store the authenticated context for reuse
        const storageState = await context.storageState();

        await use({ context, storageState });
      } catch (error) {
        console.error("Error in API browser setup:", error);
        throw error;
      }
    },
    { scope: "worker" },
  ],

  apiContext: async ({ browserForApi }, use) => {
    const baseClient = new BaseApiClient();
    const apiContext = await baseClient.createContext(browserForApi.storageState);
    await use(apiContext);
    await apiContext.dispose();
  },

  assistantClient: async ({ apiContext }, use) => {
    const client = new AssistantsClient(apiContext);
    await use(client);
  },
});

export { expect } from "@playwright/test";
