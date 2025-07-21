// eslint-disable-next-line import/no-unresolved
import { check } from "k6";
import { defaultBrowserOptions } from "../config/test-options.js";
import { loginAndGetPage } from "../config/test-setup.js";

export const options = defaultBrowserOptions;

export default async function () {
  const { page, adminPanel } = await loginAndGetPage("");
  //Start measuring AFTER login is done
  const pageLoadStart = Date.now();

  const addTeamBtn = await adminPanel.goToTeamsPage();
  const isVisible = await addTeamBtn.isVisible();
  const pageLoadEnd = Date.now();
  console.log(`⏱️ Teams page load time (excluding login): ${(pageLoadEnd - pageLoadStart) / 1000}s`);
  check(null, {
    "✅ Add Team button is visible": () => {
      if (!isVisible) {
        console.error("❌ Add Team button not visible after login");
      }
      return isVisible;
    },
  });

  await page.close();
}
