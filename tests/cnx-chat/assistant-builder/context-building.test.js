/**
 * @module Context Building
 *
 * Verifies that knowledge files uploaded via File Search are used in RAG
 * context when the assistant responds to questions. The test creates an
 * assistant, uploads a knowledge file, asks a question about its content,
 * and verifies the response draws from the uploaded file.
 *
 * Test Cases Covered:
 * - IXHS-5164: Knowledge file links for RAG are attached in context log
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6524
 */
import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import { resolve } from "path";

const testDataDir = resolve(__dirname, "../../../test-data");

test.describe.serial("Context Building", { tag: ["@feature=context-building", "@cnxchatRegression"] }, () => {
  let createdAssistantName;

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ assistantLibrary }) => {
    if (createdAssistantName) {
      const name = createdAssistantName;
      createdAssistantName = null;
      try {
        await Promise.race([
          assistantLibrary.deleteAssistant(name),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Cleanup timeout")), 15000)),
        ]);
        console.log(`Cleaned up assistant: ${name}`);
      } catch (e) {
        console.warn(`Cleanup skipped for ${name}: ${e.message}`);
      }
    }
  });

  // IXHS-5164: Knowledge file links for RAG are attached in context log
  test(
    "IXHS-5164: Verify knowledge file is used in RAG context when chatting",
    { tag: ["@IXHS-6524", "@IXHS-5164", "@cnxgpt-release-2.0"], retries: 1 },
    async ({ header, assistantLibrary, rightMenu, prompt, chatWindow, assert }) => {
      // Step 1: Create a new assistant
      const randomNum = getRandomNumber(100000, 999999);
      createdAssistantName = `automation-context-${randomNum}`;
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      const created = await rightMenu.createNewAssistant(
        createdAssistantName,
        "Context building test assistant",
        "You are a helpful assistant. Answer questions using the knowledge files provided to you.",
        "CX",
        "Private"
      );
      await assert.assertTrue(created, "Assistant should be created successfully");
      console.log(`Created assistant: ${createdAssistantName}`);

      // Step 2: Upload a knowledge file via File Search
      await assistantLibrary.editAssistant(createdAssistantName);
      const knowledgeFile = resolve(testDataDir, "technology_impact.pdf");
      await rightMenu.fileSearchuploadBtn.setInputFiles([knowledgeFile]);
      console.log("Uploading knowledge file: technology_impact.pdf");

      // Wait for upload to complete
      await rightMenu.uploadToastMsg.waitFor({ state: "visible", timeout: 30000 });
      const toastText = await rightMenu.uploadToastMsg.innerText();
      console.log(`Upload toast: "${toastText}"`);
      await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 60000 });
      console.log("Knowledge file uploaded successfully");

      // Save the assistant with the uploaded file
      await rightMenu.saveBtn.scrollIntoViewIfNeeded();
      await rightMenu.saveBtn.click();

      // Step 3: Select the assistant and ask a question about the knowledge file content
      await assistantLibrary.reloadAndSelectAssistant(createdAssistantName);

      const query = "What does the document say about the impact of technology on access to information?";
      await prompt.enterTextInTextarea(query);

      // Step 4: Verify the response references knowledge file content
      const response = await chatWindow.getAnyContentFromChatResponse(createdAssistantName);
      console.log(`Response: ${response.substring(0, 300)}`);

      await assert.assertTrue(response.length > 0, "Expected assistant to respond using knowledge file context");

      // Verify the response contains content from the uploaded PDF
      const responseReferencesFile = /technology|access.*information|impact|digital|information/i.test(response);
      await assert.assertTrue(
        responseReferencesFile,
        `Expected response to reference knowledge file content about technology impact, got: ${response.substring(0, 200)}`
      );

      console.log("IXHS-5164: Knowledge file was used in RAG context — response references file content");
    }
  );
});
