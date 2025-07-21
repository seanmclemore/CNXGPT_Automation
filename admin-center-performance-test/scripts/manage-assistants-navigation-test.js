// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
import { defaultBrowserOptions } from "../config/test-options.js";
import { loginAndGetPage } from "../config/test-setup.js";

export const options = defaultBrowserOptions;

export default async function () {
  const { page, adminPanel } = await loginAndGetPage("manageassistants");

  // Start measuring AFTER login is done
  const pageLoadStart = Date.now();

  const addTeamBtn = await adminPanel.goToManageAssistantsPage();
  const isVisible = await addTeamBtn.isVisible();

  const pageLoadEnd = Date.now();
  console.log(`⏱️ Manage Assistants page load time (excluding login): ${(pageLoadEnd - pageLoadStart) / 1000}s`);

  check(null, {
    "✅ Add Assistants button is visible": () => {
      if (!isVisible) {
        console.error("❌ Add Assistants button not visible after login");
      }
      return isVisible;
    },
  });

  await page.close();
}
