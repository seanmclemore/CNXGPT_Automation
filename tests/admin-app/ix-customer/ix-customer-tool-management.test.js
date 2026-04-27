/**
 * Admin Center — IX Customer: Tool Management
 *
 * Tests for the iXHello IX Customer Tools section on the Team Configurations page.
 * This section is rendered only when IxhCustomerConfigs.Enabled is true in the deployment.
 *
 * Automation Story: IXHS-6833
 *
 * Test Cases Covered:
 *   - IXHS-2822: [IxCustomer][AdminCenter] Verify there is an "Add Tool" button
 *   - IXHS-2823: [IxCustomer][AdminCenter] Verify there is a "Delete Selected Tool" button
 *   - IXHS-2820: [IxCustomer][Admin Center] Verify user is able to assign team to a tool
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center — IX Customer: Tool Management",
  { tag: ["@adminCenterRegression", "@feature=IxCustomer", "@IXHS-6833"] },
  () => {
    test.describe.configure({ mode: "serial" });

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("teams-configuration-nav-link", "Team Configurations");
    });

    test(
      "IXHS-2822: Verify there is an 'Add Tool' button",
      { tag: ["@IXHS-6833"] },
      async ({ teamConfigurationsPage, assert }) => {
        await teamConfigurationsPage.selectFirstTeam();

        const sectionVisible = await teamConfigurationsPage.isIxCustomerToolsSectionVisible();
        await assert.assertTrue(
          sectionVisible,
          "IX Customer Tools section must be visible — verify IxhCustomerConfigs.Enabled is true in this environment"
        );

        console.log("➡ Verifying 'Add Tool(s)' button is present...");
        await assert.assertElementVisible(teamConfigurationsPage.addToolButton);
        console.log("✅ IXHS-2822: 'Add Tool(s)' button is visible on the Tool Management section");
      }
    );

    test(
      "IXHS-2823: Verify there is a 'Delete Selected Tool' button",
      { tag: ["@IXHS-6833"] },
      async ({ teamConfigurationsPage, assert }) => {
        await teamConfigurationsPage.selectFirstTeam();

        const sectionVisible = await teamConfigurationsPage.isIxCustomerToolsSectionVisible();
        await assert.assertTrue(
          sectionVisible,
          "IX Customer Tools section must be visible — verify IxhCustomerConfigs.Enabled is true in this environment"
        );

        console.log("➡ Verifying 'Delete Selected Tool' button is present...");
        await assert.assertElementVisible(teamConfigurationsPage.deleteToolButton);
        console.log("✅ IXHS-2823: 'Delete Selected Tool' button is visible on the Tool Management section");
      }
    );

    test(
      "IXHS-2820: Verify user is able to assign team to a tool",
      { tag: ["@IXHS-6833"], retries: 1 },
      async ({ teamConfigurationsPage, assert }) => {
        await teamConfigurationsPage.selectFirstTeam();

        const sectionVisible = await teamConfigurationsPage.isIxCustomerToolsSectionVisible();
        await assert.assertTrue(
          sectionVisible,
          "IX Customer Tools section must be visible — verify IxhCustomerConfigs.Enabled is true in this environment"
        );

        const countBefore = await teamConfigurationsPage.getAssignedIxCustomerToolCount();
        console.log(`➡ Assigned tool count before: ${countBefore}`);

        console.log("➡ Opening 'Add Tool(s)' modal...");
        await teamConfigurationsPage.openAddToolModal();
        await assert.assertElementVisible(teamConfigurationsPage.addToolModalTitle);

        const hasTools = await teamConfigurationsPage.hasAssignableToolsInModal();
        await assert.assertTrue(
          hasTools,
          "At least one assignable tool must be available in the modal — all tools may already be assigned to this team"
        );

        let toolAssigned = false;
        try {
          console.log("➡ Selecting first available tool...");
          await teamConfigurationsPage.selectIxCustomerToolAtIndex(0);

          console.log("➡ Confirming tool assignment...");
          await teamConfigurationsPage.confirmToolAssignment();
          toolAssigned = true;
          await teamConfigurationsPage.waitForIxCustomerGridUpdate(countBefore);

          const countAfter = await teamConfigurationsPage.getAssignedIxCustomerToolCount();
          console.log(`➡ Assigned tool count after: ${countAfter}`);

          await assert.assertTrue(
            countAfter > countBefore,
            `Tool count should increase after assignment. Before: ${countBefore}, After: ${countAfter}`
          );
          console.log("✅ IXHS-2820: Tool successfully assigned to team");
        } finally {
          if (toolAssigned) {
            await teamConfigurationsPage.deleteIxCustomerToolAtIndex(0).catch((e) => {
              console.warn(`Cleanup: could not delete assigned tool: ${e.message}`);
            });
          }
        }
      }
    );
  }
);
