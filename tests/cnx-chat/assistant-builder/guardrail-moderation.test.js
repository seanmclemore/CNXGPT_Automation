/**
 * @module Assistant Builder - Guardrail Moderation
 *
 * This module verifies the guardrail moderation feature end-to-end:
 * creating and editing assistants with guardrail moderation enabled/disabled.
 *
 * Test Cases Covered:
 *  - IXHS-7716: Create assistant with guardrail moderation enabled (default)
 *  - IXHS-7717: Create assistant with guardrail moderation disabled and valid justification
 *  - IXHS-7718: Create assistant with guardrail OFF and verify persistence after reload
 *  - IXHS-7719: Create assistant with guardrail OFF, re-enable via edit, verify persistence
 *  - IXHS-7720: Edit assistant from guardrail ON (default) to OFF and verify persistence
 */
import { test } from "../../../fixtures/base.fixture";

const GUARDRAIL_JUSTIFICATION = "Automation test - guardrail moderation disabled for validation testing purposes";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

/**
 * Reliably deletes an assistant by navigating to the library, searching, and
 * clicking the card-scoped menu button. Designed to avoid the race conditions
 * present in the shared deleteAssistant method.
 */
/**
 * Opens the edit form for a specific assistant by searching and clicking its
 * card-scoped Edit menu item. Avoids the fragile .nth(1) selector in the
 * shared editAssistant method.
 */
async function openAssistantForEdit(page, assistantLibrary, name, maxRetries = 5) {
  const card = page.getByTestId("assistant-card").filter({ hasText: name }).first();

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    console.log(`[openAssistantForEdit] Attempt ${attempt}/${maxRetries} for "${name}"`);
    await assistantLibrary.navigateToLibrary();
    await assistantLibrary.searchAssistant(name);

    try {
      await card.waitFor({ state: "visible", timeout: 10000 });

      const menuBtn = card.getByTestId("assistant-card-menu-button");
      await menuBtn.click({ timeout: 10000 });

      const editItem = page.getByTestId("assistant-card-edit-menu-item").first();
      await editItem.waitFor({ state: "visible", timeout: 5000 });
      await editItem.click({ force: true, timeout: 5000 });

      console.log(`Opened edit form for "${name}"`);
      return;
    } catch (e) {
      if (attempt === maxRetries) {
        throw new Error(`Could not open edit form for "${name}" after ${maxRetries} attempts: ${e.message}`);
      }
      console.log(`[openAssistantForEdit] Attempt ${attempt} failed: ${e.message}, reloading...`);
      await page.reload({ waitUntil: "domcontentloaded" });
    }
  }
}

/**
 * Deletes an assistant via the API by listing assistants, finding the one
 * matching the name, and issuing a DELETE request. Fast and reliable —
 * does not depend on UI state.
 */
async function cleanupAssistant(page, assistantLibrary, name) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const listUrl = `${baseUrl}/api/assistants/v2?endpoint=assistants&order=desc&limit=100`;

  const listResponse = await page.request.get(listUrl);
  if (!listResponse.ok()) {
    console.log(`Cleanup: failed to list assistants (${listResponse.status()}) — skipping`);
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
  console.log(`Cleanup: deleted "${name}" (${match.id}) via API — status ${deleteResponse.status()}`);
}

test.describe(
  "Assistant Builder - Guardrail Moderation: Create",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@guardrail-moderation", "@IXHS-7001"] },
  () => {
    const assistantNames = [];

    test.beforeEach(async ({ loginPage, header, assistantLibrary }) => {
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
          console.log(`Cleanup: could not delete assistant "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    test(
      "IXHS-7716: Create assistant with guardrail moderation enabled (default)",
      {
        tag: ["@IXHS-7716", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assert }) => {
        const assistantName = `IXHS7716-GrdOn-${shortId()}`;
        assistantNames.push(assistantName);

        await rightMenu.fillNewAssistantForm(assistantName, "Guardrail enabled test", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");

        // Verify guardrail is ON by default
        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "true");

        // Submit the form
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();

        // Verify success
        const isCreated = await rightMenu.isConfirmationBannerDisplayed(assistantName);
        await assert.assertTrue(isCreated, "Assistant should be created successfully with guardrail ON");

        console.log(`✅ Created assistant "${assistantName}" with guardrail moderation enabled`);
      }
    );

    test(
      "IXHS-7717: Create assistant with guardrail moderation disabled and valid justification",
      {
        tag: ["@IXHS-7717", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assert }) => {
        const assistantName = `IXHS7717-GrdOff-${shortId()}`;
        assistantNames.push(assistantName);

        await rightMenu.fillNewAssistantForm(assistantName, "Guardrail disabled test", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");

        // Disable guardrail moderation with justification
        await rightMenu._configureGuardrailModeration(false, GUARDRAIL_JUSTIFICATION);

        // Submit the form
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();

        // Verify success
        const isCreated = await rightMenu.isConfirmationBannerDisplayed(assistantName);
        await assert.assertTrue(isCreated, "Assistant should be created successfully with guardrail OFF");

        console.log(`✅ Created assistant "${assistantName}" with guardrail moderation disabled`);
      }
    );
  }
);

test.describe(
  "Assistant Builder - Guardrail Moderation: Persistence",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@guardrail-moderation", "@IXHS-7001"] },
  () => {
    // Persistence tests do multiple reload→edit→save→reload→verify cycles
    test.setTimeout(240000);

    const assistantNames = [];

    test.beforeEach(async ({ loginPage, header, assistantLibrary }) => {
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
          console.log(`Cleanup: could not delete assistant "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    test(
      "IXHS-7718: Create assistant with guardrail OFF and verify persistence after reload",
      {
        tag: ["@IXHS-7718", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assistantLibrary, assert, page }) => {
        const assistantName = `IXHS7718-Persist-${shortId()}`;
        assistantNames.push(assistantName);

        // Fill the form and disable guardrail moderation in one shot
        await rightMenu.fillNewAssistantForm(assistantName, "Guardrail persistence test", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");
        await rightMenu._configureGuardrailModeration(false, GUARDRAIL_JUSTIFICATION);

        // Submit the form
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();

        // Verify creation success
        const isCreated = await rightMenu.isConfirmationBannerDisplayed(assistantName);
        await assert.assertTrue(isCreated, "Assistant should be created with guardrail OFF");

        // Reload and re-open the assistant to verify persistence
        await page.reload();
        await page.waitForLoadState("domcontentloaded");
        await assistantLibrary.navigateToLibrary();
        await openAssistantForEdit(page, assistantLibrary, assistantName);

        // Wait for the form to load the assistant's data
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        await rightMenu.verifyGuardrailModerationIsOffAndReasonIsPresent(GUARDRAIL_JUSTIFICATION);

        console.log(`✅ Guardrail moderation OFF persisted for "${assistantName}" after reload`);
      }
    );

    test(
      "IXHS-7719: Create assistant with guardrail OFF, re-enable via edit, verify persistence",
      {
        tag: ["@IXHS-7719", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assistantLibrary, assert, page }) => {
        const assistantName = `IXHS7719-Reenable-${shortId()}`;
        assistantNames.push(assistantName);

        // Create assistant with guardrail OFF
        await rightMenu.fillNewAssistantForm(assistantName, "Guardrail re-enable test", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");
        await rightMenu._configureGuardrailModeration(false, GUARDRAIL_JUSTIFICATION);

        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();

        const isCreated = await rightMenu.isConfirmationBannerDisplayed(assistantName);
        await assert.assertTrue(isCreated, "Assistant should be created with guardrail OFF");

        // Reload and open the assistant for editing
        await page.reload();
        await page.waitForLoadState("domcontentloaded");
        await assistantLibrary.navigateToLibrary();
        await openAssistantForEdit(page, assistantLibrary, assistantName);

        // Wait for the form to load the assistant's data
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        // Re-enable guardrail moderation
        await rightMenu._configureGuardrailModeration(true, "");
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        await rightMenu.waitForAlertToast();

        // Reload and verify re-enabled state persisted
        await page.reload();
        await page.waitForLoadState("domcontentloaded");
        await assistantLibrary.navigateToLibrary();
        await openAssistantForEdit(page, assistantLibrary, assistantName);

        // Wait for the form to load the assistant's data
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        // Verify guardrail is back ON
        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "true");
        await assert.assertElementNotVisible(rightMenu.guardrailModerationReasonInput);

        console.log(`✅ Guardrail moderation re-enabled and justification cleared for "${assistantName}"`);
      }
    );

    test(
      "IXHS-7720: Edit assistant from guardrail ON (default) to OFF and verify persistence",
      {
        tag: ["@IXHS-7720", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assistantLibrary, assert, page }) => {
        const assistantName = `IXHS7720-OnToOff-${shortId()}`;
        assistantNames.push(assistantName);

        // Create assistant with guardrail ON (default)
        await rightMenu.fillNewAssistantForm(assistantName, "Guardrail ON to OFF test", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");

        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();

        const isCreated = await rightMenu.isConfirmationBannerDisplayed(assistantName);
        await assert.assertTrue(isCreated, "Assistant should be created with guardrail ON");

        // Reload and open the assistant for editing
        await page.reload();
        await page.waitForLoadState("domcontentloaded");
        await assistantLibrary.navigateToLibrary();
        await openAssistantForEdit(page, assistantLibrary, assistantName);

        // Wait for the form to load the assistant's data
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        // Verify guardrail is ON before editing
        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "true");

        // Disable guardrail moderation with justification
        await rightMenu._configureGuardrailModeration(false, GUARDRAIL_JUSTIFICATION);
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        await rightMenu.waitForAlertToast();

        // Reload and verify disabled state persisted
        await page.reload();
        await page.waitForLoadState("domcontentloaded");
        await assistantLibrary.navigateToLibrary();
        await openAssistantForEdit(page, assistantLibrary, assistantName);

        // Wait for the form to load the assistant's data
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantName);

        await rightMenu.verifyGuardrailModerationIsOffAndReasonIsPresent(GUARDRAIL_JUSTIFICATION);

        console.log(`✅ Guardrail moderation changed from ON to OFF and persisted for "${assistantName}"`);
      }
    );
  }
);
