/**
 * VNext E2E test fixtures.
 * Extends the base fixture with VNext-specific API clients and helpers.
 * Wires existing domain clients (AssistantsClient, ModelsClient) alongside VNextChatClient.
 */
import { test as baseTest } from "./base.fixture.js";
import { BaseApiClient } from "../api-clients/base.client.js";
import { VNextChatClient } from "../api-clients/cnxgpt/vnext-chat.client.js";
import { AssistantsClient } from "../api-clients/cnxgpt/assistant.client.js";
import { ModelsClient } from "../api-clients/cnxgpt/models.client.js";
import { FilesClient } from "../api-clients/cnxgpt/files.client.js";
import { loginWithout2fa } from "../utils/login-b2c-helper.js";
import { getEnvProfile, shouldSkipSessionFile } from "../utils/env-helper.js";
import * as dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
dotenv.config();

const SESSION_PATH = path.resolve("./sessions/browser-session.json");

export const test = baseTest.extend({
  /**
   * Worker-scoped authenticated browser context for API tests.
   * Reuses the saved global-setup session when available; falls back to fresh login.
   */
  browserForApi: [
    async ({ browser }, use) => {
      const hasSession = !shouldSkipSessionFile() && fs.existsSync(SESSION_PATH);
      const context = await browser.newContext(hasSession ? { storageState: SESSION_PATH } : {});
      const page = await context.newPage();
      try {
        const baseClient = new BaseApiClient();
        await page.goto(baseClient.baseURL);

        // Verify the loaded session is still valid — login page means it expired
        const loginBtn = page.getByTestId("openid");
        const sessionExpired = await loginBtn.isVisible({ timeout: 5000 }).catch(() => false);

        if (!hasSession || sessionExpired) {
          const profile = getEnvProfile(baseClient.baseURL);
          if (profile?.hasSignInButton) {
            if (sessionExpired) {
              console.log("Session expired in browserForApi — performing fresh login.");
              await loginBtn.click();
            } else {
              await page.getByTestId("openid").click();
            }
            await loginWithout2fa(page, process.env.email, process.env.password);
            // Persist refreshed session for other workers and subsequent runs
            await context.storageState({ path: SESSION_PATH });
          }
        }

        await page.waitForLoadState("networkidle");
        await page.getByTestId("new-conversation-button").waitFor({ state: "visible" });
        const storageState = await context.storageState();
        await use({ context, storageState });
      } catch (error) {
        console.error("Error in VNext API browser setup:", error);
        throw error;
      }
    },
    { scope: "worker" },
  ],

  /**
   * Base URL for the CNXChat app — sourced from API_BASE_URL in .env.
   * Use this in tests instead of instantiating BaseApiClient just for the URL.
   */
  // eslint-disable-next-line no-empty-pattern
  baseUrl: async ({}, use) => {
    await use(new BaseApiClient().baseURL);
  },

  /**
   * Authenticated API context for VNext API tests.
   */
  apiContext: async ({ browserForApi }, use) => {
    const baseClient = new BaseApiClient();
    const apiContext = await baseClient.createContext(browserForApi.storageState);
    await use(apiContext);
    await apiContext.dispose();
  },

  /**
   * VNext Chat client — SSE streaming and abort only.
   */
  vnextChatClient: async ({ apiContext }, use) => {
    const client = new VNextChatClient(apiContext);
    await use(client);
  },

  /**
   * Assistants client for CRUD operations (list, create, update, delete).
   */
  assistantClient: async ({ apiContext }, use) => {
    const client = new AssistantsClient(apiContext);
    await use(client);
  },

  /**
   * Models client for fetching available models.
   */
  modelsClient: async ({ apiContext }, use) => {
    const client = new ModelsClient(apiContext);
    await use(client);
  },

  /**
   * Files client for upload/download operations (code interpreter / File Manager).
   */
  filesClient: async ({ apiContext }, use) => {
    const client = new FilesClient(apiContext);
    await use(client);
  },

  /**
   * Pre-fetched VNext runtime models list.
   */
  vnextModels: async ({ modelsClient }, use) => {
    const response = await modelsClient.getModels();
    const raw = response.data?.vnextRuntime || [];
    const models = raw.map((m) => (typeof m === "string" ? m : m.value || m.id || m));
    await use(models);
  },

  /**
   * Resolved assistant ID for VNext testing.
   * Uses the first available assistant — most tests only need a valid ID.
   * Claude-specific tests have a separate vnextModels skip guard.
   */
  vnextAssistantId: async ({ assistantClient }, use) => {
    const response = await assistantClient.listAssistants();
    let assistantId;
    if (response.status === 200 && response.data) {
      const raw = response.data;
      const assistants = Array.isArray(raw) ? raw : raw?.data || raw?.assistants || raw?.items || raw?.results || [];
      if (assistants.length > 0) {
        assistantId = assistants[0].id;
      }
    }
    await use(assistantId);
  },
});

export { expect } from "@playwright/test";
