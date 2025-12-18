import { test as base } from "@playwright/test";
import { BaseApiClient } from "../api-clients/base.client";
import { TeamsClient } from "../api-clients/admin-center/teams.client";

export const test = base.extend({
  // eslint-disable-next-line no-empty-pattern
  adminApiContext: async ({}, use) => {
    const baseClient = new BaseApiClient();

    const context = await baseClient.createTokenContext({
      token: process.env.ADMIN_API_TOKEN,
      baseURL: process.env.API_BASE_URL,
    });

    await use(context);
    await context.dispose();
  },

  teamsClient: async ({ adminApiContext }, use) => {
    const client = new TeamsClient(adminApiContext);
    await use(client);
  },
});

export { expect } from "@playwright/test";
