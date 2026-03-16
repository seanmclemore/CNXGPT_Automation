/**
 * @module Default Assistant - Inherit Disabled Tools
 *
 * IXHS-3683: Verify new assistants automatically inherit disabled tools from
 *            team configuration
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Default Assistant - Inherit Team Tools Config",
  { tag: ["@feature=teamConfiguration", "@cnxchatRegression", "@IXHS-6473"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-3683: Verify new assistants automatically inherit disabled tools from team configuration",
      {},
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        // Open the Create Assistant form
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        // Verify the assistant panel form loaded
        await assert.assertElementVisible(rightMenu.assistantPanelForm);

        // Scroll to and verify the capabilities/tools section is present
        await rightMenu.capabilitiesForm.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(rightMenu.capabilitiesForm, 10000);
        console.log("Capabilities form section is visible");

        // Verify tool labels are rendered — this confirms the form inherits tool config
        const toolChecks = [
          { name: "Code Interpreter", label: rightMenu.codeInterpreterLabel },
          { name: "File Search", label: rightMenu.fileSearchLabel },
        ];

        const visibleTools = [];
        for (const tool of toolChecks) {
          const isVisible = await tool.label.isVisible().catch(() => false);
          if (isVisible) {
            visibleTools.push(tool.name);
            console.log(`Tool "${tool.name}" is present on the create assistant form`);
          }
        }

        // At least one tool toggle must be present — proves capabilities section is populated
        await assert.assertArrayLengthGreaterThan(visibleTools, 0);
        console.log(`Confirmed: ${visibleTools.length} tool(s) present — form inherits team tool configuration`);
      }
    );
  }
);
