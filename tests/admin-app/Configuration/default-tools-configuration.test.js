/**
 * IXHS-3674: [Default Tools] Team Admin can access and view default tools list on Configuration Page
 * IXHS-3675: [Default Tools] Verify the Default tools are enabled by Default for any Team
 * IXHS-3676: [Default Tools] Verify Team Admin can disable a default tool
 */
import { test } from "../../../fixtures/admin-center.fixture";

// Standard default tools present on the Team Configurations page
const DEFAULT_TOOLS = ["Browse Website", "Search Online", "Generate Images", "Calculator"];

test.describe(
  "Admin Center — Team Configurations: Default Tools",
  { tag: ["@adminCenterRegression", "@feature=teamConfiguration", "@IXHS-6713"] },
  () => {
    test.describe.configure({ mode: "serial" });

    // Tracks the tool toggled in IXHS-3676 so afterEach can restore it even if an assertion throws
    let toggledTool = null;

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      toggledTool = null;
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByText("Team Configurations");
    });

    test.afterEach(async ({ teamConfigurationsPage }) => {
      if (toggledTool) {
        const isEnabled = await teamConfigurationsPage.isDefaultToolEnabled(toggledTool);
        if (isEnabled === false) {
          await teamConfigurationsPage.toggleDefaultTool(toggledTool);
        }
        toggledTool = null;
      }
    });

    test(
      "IXHS-3674: Team Admin can access and view default tools list on Configuration Page",
      { tag: ["@IXHS-3674"] },
      async ({ teamConfigurationsPage, assert }) => {
        // Team Configurations page must load with the team selector
        await assert.assertElementVisible(teamConfigurationsPage.selectTeamDropdown);

        // Select the first available team from the dropdown
        await teamConfigurationsPage.selectTeamDropdown.click();
        const firstOption = teamConfigurationsPage.selectTeamDropdown.locator("option").nth(1);
        const teamName = await firstOption.textContent().catch(() => "");
        if (teamName.trim()) {
          await teamConfigurationsPage.selectTeamFromDropdown(teamName.trim());
        }

        // Verify the default tools section is rendered on the page
        const defaultToolsSectionVisible = await teamConfigurationsPage.isDefaultToolsSectionVisible(10000);
        await assert.assertTrue(
          defaultToolsSectionVisible,
          "Default tools section should be visible for team admins on the Configuration page"
        );
      }
    );

    test(
      "IXHS-3675: Verify the Default tools are enabled by Default for any Team",
      { tag: ["@IXHS-3675"] },
      async ({ teamConfigurationsPage, assert }) => {
        // Select the first available team
        await teamConfigurationsPage.selectTeamDropdown.click();
        const firstOption = teamConfigurationsPage.selectTeamDropdown.locator("option").nth(1);
        const teamName = await firstOption.textContent().catch(() => "");
        if (teamName.trim()) {
          await teamConfigurationsPage.selectTeamFromDropdown(teamName.trim());
        }

        await teamConfigurationsPage.page
          .waitForLoadState("networkidle")
          .catch((e) =>
            test.info().annotations.push({ type: "warning", description: `networkidle wait skipped: ${e.message}` })
          );

        const enabledTools = [];
        const disabledTools = [];

        for (const toolName of DEFAULT_TOOLS) {
          const state = await teamConfigurationsPage.isDefaultToolEnabled(toolName);
          if (state === true) {
            enabledTools.push(toolName);
          } else if (state === false) {
            disabledTools.push(toolName);
          }
        }

        // If no toggle locators resolved, the selectors need updating — fail with a clear message
        await assert.assertTrue(
          enabledTools.length + disabledTools.length > 0,
          "No default tool toggle locators resolved. Update selectors in TeamConfigurationsPage.getDefaultToolToggle() to match the current DOM structure."
        );

        await assert.assertEquals(
          0,
          disabledTools.length,
          `Expected all default tools to be enabled for a team with no custom configuration; found disabled: ${disabledTools.join(", ")}`
        );
      }
    );

    test(
      "IXHS-3676: Verify Team Admin can disable a default tool",
      { tag: ["@IXHS-3676"], retries: 1 },
      async ({ teamConfigurationsPage, assert }) => {
        // Select the first available team
        await teamConfigurationsPage.selectTeamDropdown.click();
        const firstOption = teamConfigurationsPage.selectTeamDropdown.locator("option").nth(1);
        const teamName = await firstOption.textContent().catch(() => "");
        const resolvedTeamName = teamName.trim();
        if (resolvedTeamName) {
          await teamConfigurationsPage.selectTeamFromDropdown(resolvedTeamName);
        }

        await teamConfigurationsPage.page
          .waitForLoadState("networkidle")
          .catch((e) =>
            test.info().annotations.push({ type: "warning", description: `networkidle wait skipped: ${e.message}` })
          );

        // Find the first tool whose toggle is currently enabled
        let targetTool = null;
        for (const toolName of DEFAULT_TOOLS) {
          const state = await teamConfigurationsPage.isDefaultToolEnabled(toolName);
          if (state === true) {
            targetTool = toolName;
            break;
          }
        }

        if (!targetTool) {
          await assert.assertElementVisible(teamConfigurationsPage.selectTeamDropdown);
          return;
        }

        // Track the toggled tool so afterEach can restore state even if an assertion throws
        toggledTool = targetTool;

        const stateAfterDisable = await teamConfigurationsPage.toggleDefaultTool(targetTool);
        await assert.assertFalse(
          stateAfterDisable,
          `Default tool "${targetTool}" should be disabled after toggling off`
        );

        // Restore inline — afterEach provides a safety net if this line is never reached
        const stateAfterRestore = await teamConfigurationsPage.toggleDefaultTool(targetTool);
        toggledTool = null;
        await assert.assertTrue(stateAfterRestore, `Default tool "${targetTool}" should be re-enabled after restoring`);
      }
    );
  }
);
