// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
import { defaultBrowserOptions } from "../config/test-options.js";
import { loginAndGetPage } from "../config/test-setup.js";

export const options = defaultBrowserOptions;

export default async function () {
  const { page, adminPanel } = await loginAndGetPage("team-assistants");

  // Start measuring AFTER login is done
  const pageLoadStart = Date.now();

  const totalAssistantsTitle = await adminPanel.goToTeamAssistantsPage();
  const isVisible = await totalAssistantsTitle.isVisible();

  const pageLoadEnd = Date.now();
  console.log(`⏱️ Team Assistants page load time (excluding login): ${(pageLoadEnd - pageLoadStart) / 1000}s`);

  check(null, {
    "✅ Add Team assistant button is visible": () => {
      if (!isVisible) {
        console.error("❌ Add Team assistant button not visible after login");
      }
      return isVisible;
    },
  });

  await page.close();
}
