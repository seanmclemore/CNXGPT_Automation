// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
import { defaultBrowserOptions } from "../config/test-options.js";
import { loginAndGetPage } from "../config/test-setup.js";

export const options = defaultBrowserOptions;

export default async function () {
  const { page, adminPanel } = await loginAndGetPage("team-configurations");

  // Start measuring AFTER login is done
  const pageLoadStart = Date.now();

  const addIpRangeBtn = await adminPanel.goToTeamConfigurationsPage();
  const isVisible = await addIpRangeBtn.isVisible();

  const pageLoadEnd = Date.now();
  console.log(`⏱️ Team Configurations page load time (excluding login): ${(pageLoadEnd - pageLoadStart) / 1000}s`);

  check(null, {
    "✅ Team configuration IP Range button is visible": () => {
      if (!isVisible) {
        console.error("❌ IP Range button not visible after login");
      }
      return isVisible;
    },
  });

  await page.close();
}
