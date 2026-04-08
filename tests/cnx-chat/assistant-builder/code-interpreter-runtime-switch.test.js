/**
 * @module Assistant Builder - Code Interpreter + Runtime Switch
 *
 * Regression tests for IXHS-7880:
 * "[CNXCHAT -QA 02] Chat fails to respond to Code Interpreter file after
 * switching from VNext to OpenAI"
 *
 * Bug description: After switching the runtime provider from VNext to OpenAI,
 * the chat does not generate a response when a file is uploaded and processed
 * using the Code Interpreter. The system appears unresponsive to file-based queries.
 *
 * Automation Story: IXHS-8505 (Create Test Cases)
 *                   IXHS-8506 (Review Test Cases)
 *                   IXHS-8507 (Execute Test Cases)
 *
 * Test Cases Covered:
 *  - IXHS-7880-TC01: Code Interpreter file responds with VNext (Claude) model — baseline
 *  - IXHS-7880-TC02: Chat responds to Code Interpreter file after switching VNext → OpenAI (main bug scenario)
 *  - IXHS-7880-TC03: Chat responds to Code Interpreter file after switching OpenAI → VNext (reverse switch)
 *  - IXHS-7880-TC04: Multi-turn Code Interpreter conversation continues across runtime switches
 */
import { test } from "../../../fixtures/base.fixture";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

/** CSV file from test-data/ to upload to Code Interpreter. */
const CI_TEST_FILE = "hello_world.csv";

/** Initial query to trigger Code Interpreter file processing. */
const CI_QUERY = "Summarize the data in the uploaded file in one sentence.";

/** Follow-up query referencing the same uploaded file context. */
const CI_FOLLOWUP = "Based on the same file, how many rows of data does it contain?";

/**
 * Deletes an assistant by name via the REST API.
 * Fails silently to avoid masking test failures.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} name - Assistant name to delete
 */
async function cleanupAssistant(page, name) {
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
  if (deleteResponse.ok()) {
    console.log(`Cleanup: deleted assistant "${name}"`);
  } else {
    console.log(`Cleanup: failed to delete assistant "${name}" (${deleteResponse.status()})`);
  }
}

/**
 * Creates a fresh assistant with:
 *   - allowModelSwitching = true (so user can switch between VNext and OpenAI models in chat)
 *   - A CSV file uploaded to the Code Interpreter knowledge base
 *
 * Must be called after the user is already logged in and on the library page.
 *
 * @param {object} fixtures - Destructured Playwright test fixtures
 * @returns {Promise<string>} The created assistant name
 */
async function createAssistantWithCodeInterpreterFile({
  header,
  assistantLibrary,
  rightMenu,
  assertionHelper,
  assert,
}) {
  const assistantName = `IXHS7880-CI-${shortId()}`;

  await assistantLibrary.navigateToLibrary();
  await header.createAssistantBtn.waitFor({ state: "visible" });
  await header.createAssistantBtn.click();
  await assistantLibrary.expandAssistantBuilderIfCollapsed();

  // Guard: skip if the allowModelSwitching feature is not deployed on this environment
  const featureAvailable = await rightMenu.allowModelSwitchingToggle
    .waitFor({ state: "attached", timeout: 10000 })
    .then(() => true)
    .catch(() => false);
  test.skip(!featureAvailable, "allowModelSwitching feature not deployed on this environment");

  const created = await rightMenu.createNewAssistant(
    assistantName,
    "Code Interpreter runtime switch test",
    "You are a helpful data analysis assistant. Always respond to queries about uploaded files.",
    "CX",
    "Private",
    "",
    { allowModelSwitching: true }
  );
  await assert.assertTrue(created, `Assistant "${assistantName}" should be created successfully`);

  // Upload CSV to Code Interpreter — this edits the assistant and saves
  await assertionHelper.uploadAndVerifyFiles([CI_TEST_FILE], assistantName, rightMenu.fileUploadCodeInterpreterBtn);

  console.log(`Created assistant "${assistantName}" with Code Interpreter file "${CI_TEST_FILE}"`);
  return assistantName;
}

test.describe(
  "IXHS-7880: Code Interpreter + Runtime Switch",
  { tag: ["@IXHS-7880", "@cnxchatRegression", "@feature=code-interpreter-runtime-switch"] },
  () => {
    test.setTimeout(240_000);

    const assistantNames = [];

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      for (const name of assistantNames) {
        await cleanupAssistant(page, name).catch((e) => console.log(`⚠️ Cleanup error for "${name}": ${e.message}`));
      }
      assistantNames.length = 0;
    });

    // ─────────────────────────────────────────────────────────────────────────
    // TC01 — Baseline: VNext (Claude) model responds to Code Interpreter file
    // ─────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7880-TC01: Code Interpreter file responds with VNext (Claude) model — baseline",
      { tag: ["@IXHS-7880"] },
      async ({ chatWindow, header, assistantLibrary, rightMenu, assertionHelper, prompt, assert }) => {
        const assistantName = await createAssistantWithCodeInterpreterFile({
          header,
          assistantLibrary,
          rightMenu,
          assertionHelper,
          assert,
        });
        assistantNames.push(assistantName);

        await assistantLibrary.reloadAndSelectAssistant(assistantName);

        // Guard: skip if the model switching feature is not deployed on this env
        const modelDropdownVisible = await header.isChatModelDropdownVisible();
        test.skip(!modelDropdownVisible, "Model switching feature not deployed on this environment");

        const allModels = await header.getAvailableModelsInChat();
        console.log(`TC01: Available models — [${allModels.join(", ")}]`);

        // /claude/i picks the first Claude variant found (non-deterministic when multiple Claude
        // variants exist, but any VNext model exercises the same code path for this regression).
        const claudeModel = allModels.find((m) => /claude/i.test(m));
        test.skip(!claudeModel, `No Claude (VNext) model found in dropdown. Available: [${allModels.join(", ")}]`);

        // Select the Claude (VNext) model
        await header.switchModelInChatByLabel(claudeModel);
        const selected = await header.getSelectedModelInChat();
        await assert.assertEquals(claudeModel, selected, "Claude model should be selected in the dropdown");

        // Send a Code Interpreter file query
        await prompt.fillAndClickSend(CI_QUERY);
        const response = await chatWindow.getAnyContentFromChatResponse(assistantName);

        await assert.assertIsTruthy(
          response.length > 0,
          `TC01: Expected a non-empty response from "${claudeModel}" for Code Interpreter file query`
        );

        console.log(
          `✅ IXHS-7880-TC01: "${claudeModel}" responded to Code Interpreter file query (${response.length} chars)`
        );
      }
    );

    // ─────────────────────────────────────────────────────────────────────────
    // TC02 — BUG SCENARIO: Switch VNext → OpenAI, chat must still respond
    // TC03 — Reverse switch: OpenAI → VNext must also respond
    // (Parametrized: same flow, opposite model order)
    // ─────────────────────────────────────────────────────────────────────────
    for (const { tcNum, fromRegex, toRegex, fromLabel, toLabel, tags, regressionNote } of [
      {
        tcNum: "02",
        fromRegex: /claude/i,
        toRegex: /gpt/i,
        fromLabel: "VNext (Claude)",
        toLabel: "OpenAI",
        tags: ["@IXHS-7880", "@cnxchatSmoke"],
        regressionNote: " — this is the IXHS-7880 regression scenario",
      },
      {
        tcNum: "03",
        fromRegex: /gpt/i,
        toRegex: /claude/i,
        fromLabel: "OpenAI",
        toLabel: "VNext (Claude)",
        tags: ["@IXHS-7880"],
        regressionNote: "",
      },
    ]) {
      test(
        `IXHS-7880-TC${tcNum}: Chat responds to Code Interpreter file after switching ${fromLabel} → ${toLabel}`,
        { tag: tags },
        async ({ chatWindow, header, assistantLibrary, rightMenu, assertionHelper, prompt, assert }) => {
          const assistantName = await createAssistantWithCodeInterpreterFile({
            header,
            assistantLibrary,
            rightMenu,
            assertionHelper,
            assert,
          });
          assistantNames.push(assistantName);

          await assistantLibrary.reloadAndSelectAssistant(assistantName);

          const modelDropdownVisible = await header.isChatModelDropdownVisible();
          test.skip(!modelDropdownVisible, "Model switching feature not deployed on this environment");

          const allModels = await header.getAvailableModelsInChat();
          console.log(`TC${tcNum}: Available models — [${allModels.join(", ")}]`);

          // /claude/i and /gpt/i pick the first variant of each family (non-deterministic when
          // multiple variants exist, but any VNext vs any OpenAI model exercises the same code path).
          const fromModel = allModels.find((m) => fromRegex.test(m));
          const toModel = allModels.find((m) => toRegex.test(m));

          test.skip(
            !fromModel || !toModel,
            `TC${tcNum} requires both a ${fromLabel} and a ${toLabel} model. Available: [${allModels.join(", ")}]`
          );

          // Step 1 — Select source model and confirm it responds to the file
          await header.switchModelInChatByLabel(fromModel);
          const selectedFrom = await header.getSelectedModelInChat();
          await assert.assertEquals(fromModel, selectedFrom, `${fromLabel} model should be selected before switch`);

          await prompt.fillAndClickSend(CI_QUERY);
          const preResponse = await chatWindow.getAnyContentFromChatResponse(assistantName);

          await assert.assertIsTruthy(
            preResponse.length > 0,
            `TC${tcNum} [pre-switch]: Expected a non-empty response from "${fromModel}" before switching`
          );
          console.log(`TC${tcNum}: Pre-switch response from "${fromModel}" ✓ (${preResponse.length} chars)`);

          // Step 2 — Switch from source model to target model
          await header.switchModelInChatByLabel(toModel);
          const selectedTo = await header.getSelectedModelInChat();
          await assert.assertEquals(
            toModel,
            selectedTo,
            `Model selector should show "${toModel}" after switching from ${fromLabel}`
          );
          console.log(`TC${tcNum}: Switched from "${fromModel}" → "${toModel}"`);

          // Step 3 — Send follow-up query about the SAME Code Interpreter file
          // Bug IXHS-7880: this call would hang/return empty after the VNext→OpenAI switch
          await prompt.fillAndClickSend(CI_FOLLOWUP);
          const postResponse = await chatWindow.getAnyContentFromChatResponse(assistantName);

          await assert.assertIsTruthy(
            postResponse.length > 0,
            `TC${tcNum} [post-switch]: Expected a non-empty response from "${toModel}" after switching from ${fromLabel}${regressionNote}`
          );

          console.log(
            `✅ IXHS-7880-TC${tcNum}: "${toModel}" responded after ${fromLabel}→${toLabel} switch (${postResponse.length} chars)`
          );
        }
      );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // TC04 — Multi-turn: conversation continues across multiple runtime switches
    // ─────────────────────────────────────────────────────────────────────────
    test(
      "IXHS-7880-TC04: Multi-turn Code Interpreter conversation continues across runtime switches",
      { tag: ["@IXHS-7880"] },
      async ({ chatWindow, header, assistantLibrary, rightMenu, assertionHelper, prompt, assert }) => {
        const assistantName = await createAssistantWithCodeInterpreterFile({
          header,
          assistantLibrary,
          rightMenu,
          assertionHelper,
          assert,
        });
        assistantNames.push(assistantName);

        await assistantLibrary.reloadAndSelectAssistant(assistantName);

        const modelDropdownVisible = await header.isChatModelDropdownVisible();
        test.skip(!modelDropdownVisible, "Model switching feature not deployed on this environment");

        const allModels = await header.getAvailableModelsInChat();
        console.log(`TC04: Available models — [${allModels.join(", ")}]`);

        // /claude/i and /gpt/i pick the first variant of each family (non-deterministic when
        // multiple variants exist, but any VNext vs any OpenAI model exercises the same code path).
        const claudeModel = allModels.find((m) => /claude/i.test(m));
        const gptModel = allModels.find((m) => /gpt/i.test(m));

        test.skip(
          !claudeModel || !gptModel,
          `TC04 requires both a Claude (VNext) and a GPT (OpenAI) model. Available: [${allModels.join(", ")}]`
        );

        // Turn 1 — VNext (Claude) model: initial Code Interpreter file query
        await header.switchModelInChatByLabel(claudeModel);
        await prompt.fillAndClickSend(CI_QUERY);
        const turn1 = await chatWindow.getAnyContentFromChatResponse(assistantName);

        await assert.assertIsTruthy(
          turn1.length > 0,
          `TC04 Turn 1: "${claudeModel}" should respond to initial Code Interpreter file query`
        );
        console.log(`TC04 Turn 1 (${claudeModel}): responded ✓ (${turn1.length} chars)`);

        // Switch to OpenAI (GPT) mid-conversation
        await header.switchModelInChatByLabel(gptModel);
        const afterSwitch1 = await header.getSelectedModelInChat();
        await assert.assertEquals(gptModel, afterSwitch1, `Turn 2 model should be "${gptModel}"`);
        console.log(`TC04: Switched to "${gptModel}" after Turn 1`);

        // Turn 2 — OpenAI (GPT) model: follow-up about the same file (main bug scenario)
        await prompt.fillAndClickSend(CI_FOLLOWUP);
        const turn2 = await chatWindow.getAnyContentFromChatResponse(assistantName);

        await assert.assertIsTruthy(
          turn2.length > 0,
          `TC04 Turn 2: "${gptModel}" should respond to follow-up after VNext→OpenAI switch — ` +
            `this is the IXHS-7880 regression scenario`
        );
        console.log(`TC04 Turn 2 (${gptModel}): responded after switch ✓ (${turn2.length} chars)`);

        // Switch back to VNext (Claude)
        await header.switchModelInChatByLabel(claudeModel);
        const afterSwitch2 = await header.getSelectedModelInChat();
        await assert.assertEquals(claudeModel, afterSwitch2, `Turn 3 model should be "${claudeModel}"`);
        console.log(`TC04: Switched back to "${claudeModel}" for Turn 3`);

        // Turn 3 — VNext (Claude) model: another follow-up (verifies switch-back works)
        // Note: hardcoded English prompt is acceptable here as this is test data, not an assertion.
        await prompt.fillAndClickSend("Does the file contain any numerical data? Answer yes or no.");
        const turn3 = await chatWindow.getAnyContentFromChatResponse(assistantName);

        await assert.assertIsTruthy(
          turn3.length > 0,
          `TC04 Turn 3: "${claudeModel}" should respond after switching back from OpenAI to VNext`
        );
        console.log(`TC04 Turn 3 (${claudeModel}): responded after switch-back ✓ (${turn3.length} chars)`);

        console.log(
          `✅ IXHS-7880-TC04: Multi-turn conversation completed across ` +
            `${claudeModel} → ${gptModel} → ${claudeModel} switches`
        );
      }
    );
  }
);
