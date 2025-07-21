// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
import { defaultBrowserOptions } from "../config/test-options.js";
import { loginAndGetPage } from "../config/test-setup.js";

export const options = defaultBrowserOptions;

export default async function () {
  const { page, adminPanel } = await loginAndGetPage("analytics");

  // Start measuring AFTER login
  const pageLoadStart = Date.now();

  const analyticsTableTitle = await adminPanel.goToAnalyticsPage();
  const isVisible = await analyticsTableTitle.isVisible();

  const pageLoadEnd = Date.now();
  console.log(`⏱️ Analytics page load time (excluding login): ${(pageLoadEnd - pageLoadStart) / 1000}s`);

  check(null, {
    "✅ Analytics table title is visible": () => {
      if (!isVisible) {
        console.error("❌ IP Range button not visible after login");
      }
      return isVisible;
    },
  });

  await page.close();
}
