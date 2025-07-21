// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
import { defaultBrowserOptions } from "../config/test-options.js";
import { loginAndGetPage } from "../config/test-setup.js";

export const options = defaultBrowserOptions;

export default async function () {
  const { page, adminPanel } = await loginAndGetPage("Organizations");

  // Start measuring AFTER login is done
  const pageLoadStart = Date.now();

  const organizationsTitle = await adminPanel.goToOrgs();
  const isVisible = await organizationsTitle.isVisible();

  const pageLoadEnd = Date.now();
  console.log(`⏱️ Organizations page load time (excluding login): ${(pageLoadEnd - pageLoadStart) / 1000}s`);

  check(null, {
    "✅ Organizations title is visible": () => {
      if (!isVisible) {
        console.error("❌ Organizations not visible after login");
      }
      return isVisible;
    },
  });

  await page.close();
}
