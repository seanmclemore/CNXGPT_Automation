// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
import { defaultBrowserOptions } from "../config/test-options.js";
import { loginAndGetPage } from "../config/test-setup.js";

export const options = defaultBrowserOptions;

export default async function () {
  const { page, adminPanel } = await loginAndGetPage("accesscontrol");

  // Start measuring AFTER login is done
  const pageLoadStart = Date.now();

  const tokenRequestsTitle = await adminPanel.goToAccessControl();
  const isVisible = await tokenRequestsTitle.isVisible();

  const pageLoadEnd = Date.now();
  console.log(`⏱️ Token Requests page load time (excluding login): ${(pageLoadEnd - pageLoadStart) / 1000}s`);

  check(null, {
    "✅ Access control title is visible": () => {
      if (!isVisible) {
        console.error("❌ Access control title not visible after login");
      }
      return isVisible;
    },
  });

  await page.close();
}
