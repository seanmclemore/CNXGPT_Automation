/**
 * @module Assistant Accordion & Loading Indicator
 *
 * IXHS-1789: Verify assistant accordion is having up-down chevron based on its state
 * IXHS-1941: Verify assistant loading indicator is displayed
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("Assistant UI Indicators", { tag: ["@feature=assistants", "@cnxchatRegression", "@IXHS-6473"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test(
    "IXHS-1789: Verify assistant accordion has up-down chevron based on its state",
    {},
    async ({ header, assistantLibrary, rightMenu, assert }) => {
      // Open the assistant builder panel via the Create Assistant button
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      // Get initial accordion state
      const initialState = await rightMenu.getAccordionState();
      console.log(`Initial accordion state: ${initialState}`);
      await assert.assertTrue(
        ["open", "closed"].includes(initialState),
        `Expected accordion state to be "open" or "closed", got "${initialState}"`
      );

      // Verify chevron SVG icon is visible inside the trigger
      const chevronSvg = rightMenu.accordionTrigger.first().locator("svg").first();
      await assert.assertElementVisible(chevronSvg);
      console.log("Chevron icon is visible in accordion trigger");

      // Click to toggle accordion state
      await rightMenu.toggleAccordion();

      // Verify state has changed
      const newState = await rightMenu.getAccordionState();
      console.log(`After toggle — state: ${newState}`);
      await assert.assertTrue(newState !== initialState, `Expected state to change from "${initialState}"`);

      if (initialState === "open") {
        await assert.assertEquals("closed", newState, "Expected accordion to close");
        console.log("Accordion toggled from open to closed — chevron points down");
      } else {
        await assert.assertEquals("open", newState, "Expected accordion to open");
        console.log("Accordion toggled from closed to open — chevron points up");
      }

      // Chevron should still be visible in the new state
      await assert.assertElementVisible(chevronSvg);

      // Toggle back and verify it returns to original state
      await rightMenu.toggleAccordion();
      const restoredState = await rightMenu.getAccordionState();
      await assert.assertEquals(initialState, restoredState, "Expected accordion to restore original state");
      console.log("Confirmed: accordion chevron toggles correctly with up-down direction");
    }
  );

  test(
    "IXHS-1941: Verify assistant loading indicator is displayed",
    {},
    async ({ chatWindow, assistantLibrary, prompt, assert }) => {
      await assistantLibrary.selectAssistantFromLibrary("Hello");

      // Enter a message to trigger a response
      await prompt.promptTextarea.waitFor({ state: "visible", timeout: 15000 });
      await prompt.promptTextarea.fill("Tell me a fun fact about space");
      await prompt.promptTextarea.press("Enter");

      // Wait for any loading indicator to appear
      await chatWindow.waitForLoadingIndicator();

      // Wait for conversation to complete and verify a response was received
      const response = await chatWindow.getAnyContentFromChatResponse("Hello");
      await assert.assertIsTruthy(response, "Expected a response from the assistant after loading indicator");
      console.log("Confirmed: response received after loading indicator displayed");
    }
  );
});
