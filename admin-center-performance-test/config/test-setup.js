// eslint-disable-next-line import/no-unresolved
import { browser } from "k6/browser";
import { AdminPanel } from "../pages/admin-panel.js";

/**
 * Logs in to the admin panel using provided environment variables and returns the page and AdminPanel instance.
 *
 * @param {string} pageName - The route or path to navigate to after login (e.g., "teams", "analytics").
 * @returns {Promise<{ page: import('playwright').Page, adminPanel: AdminPanel }>}
 * An object containing the current Playwright `page` and an initialized `AdminPanel`.
 * @author Sean McLemore
 */
export async function loginAndGetPage(pageName) {
  const baseUrl = __ENV.ADMIN_URL;
  const username = __ENV.email;
  const password = __ENV.password;

  const context = await browser.newContext();
  const page = await context.newPage();

  const adminPanel = new AdminPanel(page, baseUrl);
  await adminPanel.login(username, password, pageName);

  return { page, adminPanel };
}
export const GLOBAL_TIMEOUT = 60000;
