import { test as base } from "@playwright/test";
import { BaseApiClient } from "../api-clients/base.client";
import { AssistantsClient } from "../api-clients/cnxgpt/assistant.client";
import { ConversationsClient } from "../api-clients/cnxgpt/conversations.client";
import { MessagesClient } from "../api-clients/cnxgpt/messages.client";
import { loginWithout2fa } from "../utils/login-b2c-helper";
import { getEnvProfile } from "../utils/env-helper.js";
import { EndpointsClient } from "../api-clients/cnxgpt/endpoints.client";
import { AccessLevelClient } from "../api-clients/cnxgpt/accessLevel.client";
import * as dotenv from "dotenv";
import { FilesClient } from "../api-clients/cnxgpt/files.client";
import { Assertions } from "../utils/assertions";
import { UserClient } from "../api-clients/cnxgpt/user.client";
import { AssistantLibraryClient } from "../api-clients/cnxgpt/assistantLibrary.client";
import { ModelsClient } from "../api-clients/cnxgpt/models.client.js";
import { FeedbackClient } from "../api-clients/cnxgpt/feedback.client";
import { MemoryClient } from "../api-clients/cnxgpt/memory.client.js";
import { ConfigClient } from "../api-clients/cnxgpt/config.client.js";
dotenv.config();
export const test = base.extend({
  ENV: { ...process.env },

  browserForApi: [
    async ({ browser }, use) => {
      //This runs once per worker
      const context = await browser.newContext();
      const page = await context.newPage();

      try {
        const baseClient = new BaseApiClient();
        await page.goto(baseClient.baseURL);

        const profile = getEnvProfile(baseClient.baseURL);
        if (profile && profile.hasSignInButton) {
          await page.getByTestId("openid").click();
          await loginWithout2fa(page, process.env.email, process.env.password);
        }

        await page.waitForLoadState("networkidle");
        await page.getByTestId("new-conversation-button").waitFor({ state: "visible" });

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

  // Fixture to create an API context using the storage state
  apiContext: async ({ browserForApi }, use) => {
    const baseClient = new BaseApiClient();
    // Use the storage state from the browserForApi fixture to create the API context
    const apiContext = await baseClient.createContext(browserForApi.storageState);
    await use(apiContext);
    await apiContext.dispose();
  },

  // Fixture to provide the AssistantClient with the API context
  assistantClient: async ({ apiContext }, use) => {
    const client = new AssistantsClient(apiContext);
    await use(client);
  },
  conversationsClient: async ({ apiContext }, use) => {
    const client = new ConversationsClient(apiContext);
    await use(client);
  },
  // Fixture to provide the Endpoints with the API context
  endpointsClient: async ({ apiContext }, use) => {
    const client = new EndpointsClient(apiContext);
    await use(client);
  },
  // Fixture to provide the AccessLevelClient with the API context
  accessLevelClient: async ({ apiContext }, use) => {
    const client = new AccessLevelClient(apiContext);
    await use(client);
  },
  messagesClient: async ({ apiContext }, use) => {
    const client = new MessagesClient(apiContext);
    await use(client);
  },
  assert: async ({ page }, use) => {
    const assert = new Assertions(page);
    await use(assert);
  },
  filesClient: async ({ apiContext }, use) => {
    const client = new FilesClient(apiContext);
    await use(client);
  },
  userClient: async ({ apiContext }, use) => {
    const client = new UserClient(apiContext);
    await use(client);
  },
  assistantLibraryClient: async ({ apiContext }, use) => {
    const client = new AssistantLibraryClient(apiContext);
    await use(client);
  },
  modelsClient: async ({ apiContext }, use) => {
    const client = new ModelsClient(apiContext);
    await use(client);
  },
  feedbackClient: async ({ apiContext }, use) => {
    const client = new FeedbackClient(apiContext);
    await use(client);
  },
  memoryClient: async ({ apiContext }, use) => {
    const client = new MemoryClient(apiContext);
    await use(client);
  },
  configClient: async ({ apiContext }, use) => {
    const client = new ConfigClient(apiContext);
    await use(client);
  },
});
export { expect } from "@playwright/test";
