// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
import { defaultBrowserOptions } from "../config/test-options.js";
import { loginAndGetPage } from "../config/test-setup.js";

export const options = defaultBrowserOptions;

export default async function () {
  const { page, adminPanel } = await loginAndGetPage("RedisCacheManagement");

  // Start measuring AFTER login is done
  const pageLoadStart = Date.now();

  const redisCacheTitle = await adminPanel.goToRedisCache();
  const isVisible = await redisCacheTitle.isVisible();

  const pageLoadEnd = Date.now();
  console.log(`⏱️ Redis Cache page load time (excluding login): ${(pageLoadEnd - pageLoadStart) / 1000}s`);

  check(null, {
    "✅ Redis cache title is visible": () => {
      if (!isVisible) {
        console.error("❌ Redis cache title not visible after login");
      }
      return isVisible;
    },
  });

  await page.close();
}
