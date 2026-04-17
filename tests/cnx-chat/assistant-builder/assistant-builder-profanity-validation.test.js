/**
 * @module Assistant Builder - Profanity Validation
 *
 * Regression tests for IXHS-8712: the content-checker library false-positive
 * where multiples of 3 consecutive X characters (XXXXXX, XXXXXXXXX, etc.)
 * triggered a spurious "offensive words" toast in the assistant builder.
 *
 * Automation Story: IXHS-8712
 *
 * Test Cases Covered:
 *  - IXHS-8822: Verify XXXXXX (6 X's) in Name does not trigger profanity error
 *  - IXHS-8823: Verify XXXXXXXXX (9 X's) in Name does not trigger profanity error
 *  - IXHS-8824: Verify XXXXXX in Description does not trigger profanity error
 *  - IXHS-8825: Verify XXXXXX in Instructions does not trigger profanity error
 *  - IXHS-8826: Verify genuinely profane words in Name still trigger profanity error (regression guard)
 */
import { test } from "../../../fixtures/base.fixture";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

/**
 * Deletes an assistant via the API by listing assistants, finding the one
 * matching the name, and issuing a DELETE request. Fast and reliable —
 * does not depend on UI state.
 *
 * Uses page.request which shares the authenticated browser session context,
 * so auth cookies are valid for the lifetime of the test worker.
 */
async function cleanupAssistant(page, assistantLibrary, name) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const listUrl = `${baseUrl}/api/assistants/v2?endpoint=assistants&order=desc&limit=100`;

  const listResponse = await page.request.get(listUrl);
  if (!listResponse.ok()) {
    console.warn(
      `Cleanup: failed to list assistants (${listResponse.status()}) — skipping; stale assistant may remain`
    );
    return;
  }

  const data = await listResponse.json();
  const assistants = data?.data || data || [];
  const match = assistants.find((a) => a.name === name);

  if (!match) {
    console.log(`Cleanup: assistant "${name}" not found via API — skipping`);
    return;
  }

  const deleteUrl = `${baseUrl}/api/assistants/v2/${match.id}?endpoint=assistants`;
  const deleteResponse = await page.request.delete(deleteUrl);
  if (!deleteResponse.ok()) {
    console.warn(
      `Cleanup: DELETE for "${name}" (${match.id}) returned ${deleteResponse.status()} — assistant may not have been removed`
    );
  } else {
    console.log(`Cleanup: deleted "${name}" (${match.id}) via API — status ${deleteResponse.status()}`);
  }
}

test.describe(
  "Assistant Builder - Profanity Validation",
  { tag: ["@cnxchatRegression", "@feature=assistantBuilder"] },
  () => {
    test.setTimeout(180000);

    // Per-test scoped names list: reset in beforeEach so each test starts clean
    // and afterEach always operates on only the names created in that test.
    let assistantNames;

    test.beforeEach(async ({ loginPage, header, assistantLibrary }) => {
      assistantNames = [];
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
    });

    test.afterEach(async ({ assistantLibrary, page }) => {
      for (const name of assistantNames) {
        try {
          await cleanupAssistant(page, assistantLibrary, name);
        } catch (e) {
          console.warn(`Cleanup: could not delete assistant "${name}": ${e.message}`);
        }
      }
    });

    test(
      "IXHS-8822: Verify XXXXXX (6 X's) in Name does not trigger profanity error",
      { tag: ["@IXHS-8712"] },
      async ({ rightMenu, assert }) => {
        // ARRANGE — name with 6 consecutive X's (was blocked before fix)
        const assistantName = `IXHS8822-XXXXXX-${shortId()}`;
        assistantNames.push(assistantName);

        // ACT
        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Regression test for IXHS-8712 profanity false positive",
          "You are a helpful assistant for regression testing.",
          "CX",
          "Private"
        );

        // ASSERT — must create successfully with no profanity error toast
        await assert.assertTrue(
          created,
          "Assistant with XXXXXX in name should be created successfully without profanity error"
        );
        const profanityToastVisible = await rightMenu.alertMsg.isVisible();
        await assert.assertFalse(profanityToastVisible, "No profanity error toast should appear for XXXXXX in Name");
      }
    );

    test(
      "IXHS-8823: Verify XXXXXXXXX (9 X's) in Name does not trigger profanity error",
      { tag: ["@IXHS-8712"] },
      async ({ rightMenu, assert }) => {
        // ARRANGE — name with 9 consecutive X's (multiple of 3, was also blocked before fix)
        const assistantName = `IXHS8823-XXXXXXXXX-${shortId()}`;
        assistantNames.push(assistantName);

        // ACT
        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Regression test for IXHS-8712 profanity false positive — 9 X's",
          "You are a helpful assistant for regression testing.",
          "CX",
          "Private"
        );

        // ASSERT
        await assert.assertTrue(
          created,
          "Assistant with XXXXXXXXX in name should be created successfully without profanity error"
        );
        const profanityToastVisible = await rightMenu.alertMsg.isVisible();
        await assert.assertFalse(profanityToastVisible, "No profanity error toast should appear for XXXXXXXXX in Name");
      }
    );

    test(
      "IXHS-8824: Verify XXXXXX in Description does not trigger profanity error",
      { tag: ["@IXHS-8712"] },
      async ({ rightMenu, assert }) => {
        // ARRANGE — XXXXXX in description field
        const assistantName = `IXHS8824-XXXDesc-${shortId()}`;
        assistantNames.push(assistantName);

        // ACT
        const created = await rightMenu.createNewAssistant(
          assistantName,
          "XXXXXX placeholder pattern in description — regression test",
          "You are a helpful assistant for regression testing.",
          "CX",
          "Private"
        );

        // ASSERT
        await assert.assertTrue(
          created,
          "Assistant with XXXXXX in Description should be created successfully without profanity error"
        );
        const profanityToastVisible = await rightMenu.alertMsg.isVisible();
        await assert.assertFalse(
          profanityToastVisible,
          "No profanity error toast should appear for XXXXXX in Description"
        );
      }
    );

    test(
      "IXHS-8825: Verify XXXXXX in Instructions does not trigger profanity error",
      { tag: ["@IXHS-8712"] },
      async ({ rightMenu, assert }) => {
        // ARRANGE — XXXXXX in instructions field
        const assistantName = `IXHS8825-XXXInstr-${shortId()}`;
        assistantNames.push(assistantName);

        // ACT
        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Regression test for IXHS-8712",
          "Handle requests where the redacted value is XXXXXX in the input.",
          "CX",
          "Private"
        );

        // ASSERT
        await assert.assertTrue(
          created,
          "Assistant with XXXXXX in Instructions should be created successfully without profanity error"
        );
        const profanityToastVisible = await rightMenu.alertMsg.isVisible();
        await assert.assertFalse(
          profanityToastVisible,
          "No profanity error toast should appear for XXXXXX in Instructions"
        );
      }
    );

    test(
      "IXHS-8826: Verify genuinely profane words in Name still trigger profanity error (guard)",
      { tag: ["@IXHS-8712"] },
      async ({ rightMenu, assert }) => {
        // ARRANGE — form with a real profane word in Name to confirm the filter still works.
        // No assistantName pushed to cleanup list — creation is blocked by the profanity error.

        // ACT
        await rightMenu.fillNewAssistantForm("shit", "Guard test description", "Guard test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();

        // ASSERT — the profanity error toast should appear via the POM alertMsg locator
        const toastVisible = await rightMenu.alertMsg
          .waitFor({ state: "visible", timeout: 10000 })
          .then(() => true)
          .catch(() => false);

        await assert.assertTrue(
          toastVisible,
          "Profanity error toast should appear when a genuinely profane word is used in the Name field"
        );
      }
    );
  }
);
