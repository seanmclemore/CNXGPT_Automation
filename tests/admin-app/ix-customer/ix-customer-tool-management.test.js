/**
 * Admin Center — IX Customer: Tool Management
 *
 * Tests for the iXHello IX Customer Tools section on the Team Configurations page.
 * This section is rendered only when IxhCustomerConfigs.Enabled is true in the deployment.
 *
 * Automation Story: IXHS-6833 VoiceWorx Tool Management
 * Automation Story: IXHS-6840 VoiceWorx Tool Association
 *
 * Test Cases Covered:
 *   - IXHS-2822: [VoiceWorx][AdminCenter] Verify there is an "Add Tool" button
 *   - IXHS-2823: [VoiceWorx][AdminCenter] Verify there is a "Delete Selected Tool" button
 *   - IXHS-2820: [VoiceWorx][Admin Center] Verify user is able to assign team to a tool
 *   - IXHS-2882: [VoiceWorx][AdminCenter] Verify Org Admin user can associate/unassociate VWX tools with teams
 *   - IXHS-2883: [VoiceWorx][Admin Center] Verify Admin Center can retrieve a list of VWX tools
 */
import { test } from "../../../fixtures/admin-center.fixture";

// ---------------------------------------------------------------------------
// IXHS-6833 — Tool Management (Super Admin)
// ---------------------------------------------------------------------------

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

    test(
      "IXHS-2883: Verify Admin Center can retrieve a list of IX Customer tools",
      { tag: ["@IXHS-6840"] },
      async ({ teamConfigurationsPage, assert }) => {
        await teamConfigurationsPage.selectFirstTeam();

        const sectionVisible = await teamConfigurationsPage.isIxCustomerToolsSectionVisible();
        await assert.assertTrue(
          sectionVisible,
          "IX Customer Tools section must be visible — verify IxhCustomerConfigs.Enabled is true in this environment"
        );

        console.log("➡ Opening 'Add Tools' modal to retrieve IX Customer tools list...");
        await teamConfigurationsPage.openAddToolModal();
        await assert.assertElementVisible(teamConfigurationsPage.addToolModalTitle);

        const toolCount = await teamConfigurationsPage.getAssignableToolCountInModal();
        console.log(`➡ IX Customer tools retrieved from Admin Center: ${toolCount}`);

        await assert.assertTrue(
          toolCount > 0,
          "Admin Center should display a non-empty list of IX Customer tools. If empty, all tools may already be assigned to this team or the IX Customer service is unreachable."
        );

        await teamConfigurationsPage.closeAddToolModal();
        console.log(`✅ IXHS-2883: Admin Center successfully retrieved ${toolCount} IX Customer tool(s)`);
      }
    );
  }
);

// ---------------------------------------------------------------------------
// IXHS-6840 — Tool Association (Org Admin)
// Requires ORG_ADMIN_EMAIL (and optionally ORG_ADMIN_PASSWORD) in .env
// ---------------------------------------------------------------------------

test.describe(
  "Admin Center — IX Customer: Tool Association (Org Admin)",
  { tag: ["@adminCenterRegression", "@feature=IxCustomer", "@IXHS-6840"] },
  () => {
    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel, context }) => {
      const orgAdminEmail = process.env.ORG_ADMIN_EMAIL;
      test.skip(
        !orgAdminEmail,
        "ORG_ADMIN_EMAIL not set — add it to .env to run these tests with an Org Admin account"
      );
      if (!orgAdminEmail) {
        return;
      }
      const orgAdminPassword = process.env.ORG_ADMIN_PASSWORD || process.env.password;
      await context.clearCookies();
      await adminCenterLoginPage.navigateToAdminLogin({ email: orgAdminEmail, password: orgAdminPassword });
      await adminCenterLeftPanel.navigateToMenuByTestId("teams-configuration-nav-link", "Team Configurations");
    });

    test(
      "IXHS-2882: Verify Org Admin user can associate/unassociate IX Customer tools with teams",
      { tag: ["@IXHS-6840"] },
      async ({ teamConfigurationsPage, assert }) => {
        await teamConfigurationsPage.selectFirstTeam();

        const sectionVisible = await teamConfigurationsPage.isIxCustomerToolsSectionVisible();
        await assert.assertTrue(
          sectionVisible,
          "IX Customer Tools section must be visible — verify IxhCustomerConfigs.Enabled is true in this environment"
        );

        const assignedCountBefore = await teamConfigurationsPage.getAssignedIxCustomerToolCount();
        console.log(`➡ Assigned tool count before: ${assignedCountBefore}`);

        console.log("➡ Opening 'Add Tools' modal to associate an IX Customer tool...");
        await teamConfigurationsPage.openAddToolModal();
        await assert.assertElementVisible(teamConfigurationsPage.addToolModalTitle);

        const availableCountBefore = await teamConfigurationsPage.getAssignableToolCountInModal();
        console.log(`➡ Available tools in modal before: ${availableCountBefore}`);

        await assert.assertTrue(
          availableCountBefore > 0,
          "At least one IX Customer tool must be available to assign — all tools may already be assigned to this team"
        );

        console.log("➡ Selecting first available IX Customer tool...");
        await teamConfigurationsPage.selectIxCustomerToolAtIndex(0);

        let toolAssigned = false;
        try {
          console.log("➡ Confirming tool association...");
          await teamConfigurationsPage.confirmToolAssignment();
          toolAssigned = true;
          await teamConfigurationsPage.waitForIxCustomerGridUpdate(assignedCountBefore);

          const assignedCountAfter = await teamConfigurationsPage.getAssignedIxCustomerToolCount();
          console.log(`➡ Assigned tool count after association: ${assignedCountAfter}`);

          await assert.assertTrue(
            assignedCountAfter > assignedCountBefore,
            `Tool count should increase after association. Before: ${assignedCountBefore}, After: ${assignedCountAfter}`
          );
          console.log("✅ IXHS-2882 (associate): IX Customer tool successfully associated with team");

          console.log("➡ Unassociating the IX Customer tool...");
          await teamConfigurationsPage.deleteIxCustomerToolAtIndex(0);
          toolAssigned = false;

          const assignedCountRestored = await teamConfigurationsPage.getAssignedIxCustomerToolCount();
          console.log(`➡ Assigned tool count after unassociation: ${assignedCountRestored}`);

          await assert.assertEquals(
            assignedCountBefore,
            assignedCountRestored,
            `Assigned count should be restored after unassociation. Expected: ${assignedCountBefore}, Got: ${assignedCountRestored}`
          );

          console.log("➡ Verifying unassociated tool is available again in the Add Tools modal...");
          await teamConfigurationsPage.openAddToolModal();
          const availableCountAfterUnassociate = await teamConfigurationsPage.getAssignableToolCountInModal();
          await teamConfigurationsPage.closeAddToolModal();
          console.log(`➡ Available tools in modal after unassociation: ${availableCountAfterUnassociate}`);

          await assert.assertTrue(
            availableCountAfterUnassociate >= availableCountBefore,
            `Unassociated tool should be available again in the modal. Before: ${availableCountBefore}, After unassociate: ${availableCountAfterUnassociate}`
          );
          console.log("✅ IXHS-2882 (unassociate): IX Customer tool is available again in the Add Tools list");
        } finally {
          if (toolAssigned) {
            await teamConfigurationsPage.deleteIxCustomerToolAtIndex(0).catch((e) => {
              console.warn(`Cleanup: could not delete assigned IX Customer tool: ${e.message}`);
            });
          }
        }
      }
    );
  }
);
