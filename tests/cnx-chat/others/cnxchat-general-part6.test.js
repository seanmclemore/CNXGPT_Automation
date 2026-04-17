import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import path from "path";
import fs from "fs";

const TEST_DATA_DIR = path.resolve("test-data");

// Automation Story: IXHS-6589 (branch: story/IXHS-6589-cnxchat-general-part6)
test.describe("CNXChat General (Part 6)", { tag: ["@cnxchatRegression", "@feature=general"] }, () => {
  // --- IXHS-2906: Initiate chat from existing conversation via LeftSidePanel ---
  test.describe("LeftSidePanel — Initiate chat from existing conversation", () => {
    const seedPrompt = "IXHS-2906 automation seed message";

    test.beforeEach(async ({ loginPage, prompt, chatWindow }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
      // Send a message to guarantee at least one conversation exists in the left panel
      await prompt.fillAndClickSend(seedPrompt);
      await chatWindow._waitForConversationToComplete(60000);
    });

    test(
      "IXHS-2906: [LeftSidePanel] Verify the user able to initiate chat with existing chat",
      { tag: ["@IXHS-2906"] },
      async ({ leftSideMenu, chatWindow, prompt, assert }) => {
        // Navigate to a fresh chat window so the left panel conversation list is visible
        await leftSideMenu.newConversationBtn.waitFor({ state: "visible" });
        await leftSideMenu.newConversationBtn.click();
        console.log("Navigated to new chat");

        // Click on the first existing conversation in the left side panel
        const conversationTitle = await leftSideMenu.selectFirstConversation();
        console.log(`Opened existing conversation: "${conversationTitle}"`);

        // Verify the original seed message is visible in the chat window
        const userMessage = chatWindow.getUserMessageContent(0);
        await userMessage.waitFor({ state: "visible", timeout: 10000 });
        await assert.assertTrue(
          await userMessage.isVisible(),
          "User message from existing conversation should be visible after reopening"
        );
        console.log("Existing user message is visible in the chat window");

        // Verify at least one assistant response is also present
        const assistantMessage = chatWindow.aiMessageContent.first();
        await assistantMessage.waitFor({ state: "visible", timeout: 10000 });
        await assert.assertTrue(
          await assistantMessage.isVisible(),
          "Assistant response from existing conversation should be visible"
        );
        console.log("Existing assistant message is visible in the chat window");

        // Verify the user can continue the conversation by sending a new message
        await prompt.fillAndClickSend("Continuing the existing chat — IXHS-2906");
        await chatWindow._waitForConversationToComplete(60000);

        const count = await chatWindow.aiMessageContent.count();
        await assert.assertTrue(count >= 2, "A new assistant response should appear after sending in existing chat");
        console.log(`IXHS-2906 passed: existing chat reopened and continued (${count} assistant messages total)`);
      }
    );
  });

  // --- IXHS-2971: Verify application version in Help popup dialog box ---
  test.describe("Help Dialog — Application Version", () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-2971: Help - Verify application version in Help popup dialog box",
      { tag: ["@IXHS-2971"] },
      async ({ helpDialog, assert }) => {
        await helpDialog.open();
        await assert.assertElementVisible(helpDialog.dialogContent);

        // Verify the version text element is visible
        await helpDialog.versionText.waitFor({ state: "visible", timeout: 5000 });
        const versionStr = (await helpDialog.versionText.textContent()).trim();

        await assert.assertTrue(versionStr.length > 0, "Version text should not be empty");
        await assert.assertTrue(
          /Version\s+\S+/.test(versionStr),
          `Expected version string like "Version X.Y.Z", got: "${versionStr}"`
        );
        console.log(`IXHS-2971 passed: application version displayed in help dialog — "${versionStr}"`);
      }
    );
  });

  // --- IXHS-3199: File upload with same content and different file names ---
  test.describe("File Upload — Same Content, Different File Names", () => {
    let assistantName;

    test.beforeEach(async ({ loginPage, header, assistantLibrary, rightMenu }) => {
      const randomNum = getRandomNumber(100000, 999999);
      assistantName = `automation-SameContentDiffName${randomNum}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("yes");
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");
    });

    test.afterEach(async ({ assistantLibrary, page }) => {
      await assistantLibrary.deleteAssistant(assistantName);
      await page.close();
    });

    test(
      "IXHS-3199: FileSearch/CodeInterpreter — Verify file upload with same content and different file name",
      { tag: ["@IXHS-3199"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        const tempDir = path.join(TEST_DATA_DIR, `temp-${Date.now()}`);
        fs.mkdirSync(tempDir, { recursive: true });

        const file1Path = path.join(tempDir, "file-alpha.txt");
        const file2Path = path.join(tempDir, "file-beta.txt");
        const sharedContent = "Shared content for same-content different-name upload test — IXHS-3199";
        fs.writeFileSync(file1Path, sharedContent);
        fs.writeFileSync(file2Path, sharedContent);

        try {
          await assistantLibrary.editAssistant(assistantName);

          // Upload first file via Code Interpreter (uses generic upload + static wait)
          await rightMenu.fileUpload(
            assistantName,
            ["file-alpha.txt"],
            [file1Path],
            rightMenu.fileUploadCodeInterpreterBtn
          );
          console.log("file-alpha.txt uploaded via Code Interpreter");

          // Upload second file (same content, different name) via FileSearch
          // uploadFilesViaFileSearch uses progress-circle detection for reliable completion
          await rightMenu.uploadFilesViaFileSearch([file2Path]);
          console.log("file-beta.txt uploaded via FileSearch");

          await rightMenu.saveBtn.waitFor({ state: "visible" });
          await rightMenu.saveBtn.click();

          await rightMenu.alertMsg
            .filter({ hasText: /updated/i })
            .first()
            .waitFor({ state: "visible", timeout: 15000 });

          // Re-open the builder and verify both files are listed in their respective sections
          await assistantLibrary.editAssistant(assistantName);

          // file-alpha.txt lives in the Code Interpreter section (assistant-panel-form)
          await rightMenu.assistantPanelForm.waitFor({ state: "visible", timeout: 10000 });
          await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));
          const file1Entry = rightMenu.assistantPanelForm.getByText("file-alpha.txt", { exact: true }).first();
          await file1Entry.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
          await file1Entry.waitFor({ state: "visible", timeout: 15000 });

          // file-beta.txt lives in the FileSearch section (vector-stores)
          const vectorStores = rightMenu.page.getByTestId("vector-stores");
          const file2Entry = vectorStores.getByText("file-beta.txt", { exact: true }).first();
          await file2Entry.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
          await file2Entry.waitFor({ state: "visible", timeout: 15000 });

          await assert.assertTrue(
            await file1Entry.isVisible(),
            "file-alpha.txt should be visible in the Code Interpreter section"
          );
          await assert.assertTrue(
            await file2Entry.isVisible(),
            "file-beta.txt should be visible in the FileSearch (vector-stores) section"
          );
          console.log("IXHS-3199 passed: both files with same content but different names are present in the builder");
        } finally {
          fs.rmSync(tempDir, { recursive: true, force: true });
        }
      }
    );
  });

  // --- IXHS-3200: File upload with same file name (different content / same content) ---
  test.describe("File Upload — Same File Name", () => {
    let assistantName;

    test.beforeEach(async ({ loginPage, header, assistantLibrary, rightMenu }) => {
      const randomNum = getRandomNumber(100000, 999999);
      assistantName = `automation-SameNameUpload${randomNum}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("yes");
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");
    });

    test.afterEach(async ({ assistantLibrary, page }) => {
      await assistantLibrary.deleteAssistant(assistantName);
      await page.close();
    });

    const uploadCases = [
      {
        label: "same content + same file name",
        content1: "Duplicate content — IXHS-3200",
        content2: "Duplicate content — IXHS-3200",
      },
      {
        label: "different content + same file name",
        content1: "Content version X — IXHS-3200",
        content2: "Content version Y — IXHS-3200",
      },
    ];

    for (const { label, content1, content2 } of uploadCases) {
      test(
        `IXHS-3200: FileSearch/CodeInterpreter — Verify file upload with ${label}`,
        { tag: ["@IXHS-3200"] },
        async ({ assistantLibrary, rightMenu, assert }) => {
          const tempDir = path.join(TEST_DATA_DIR, `temp-${Date.now()}`);
          const dir1 = path.join(tempDir, "v1");
          const dir2 = path.join(tempDir, "v2");
          fs.mkdirSync(dir1, { recursive: true });
          fs.mkdirSync(dir2, { recursive: true });

          const fileName = "upload-test.txt";
          const file1Path = path.join(dir1, fileName);
          const file2Path = path.join(dir2, fileName);
          fs.writeFileSync(file1Path, content1);
          fs.writeFileSync(file2Path, content2);

          try {
            await assistantLibrary.editAssistant(assistantName);

            await rightMenu.uploadFilesViaFileSearch([file1Path]);
            console.log(`First file uploaded via FileSearch (case: ${label})`);

            await rightMenu.uploadFilesViaFileSearch([file2Path]);
            console.log(`Second file (same name) uploaded via FileSearch (case: ${label})`);

            await rightMenu.saveBtn.waitFor({ state: "visible" });
            await rightMenu.saveBtn.click();

            await rightMenu.alertMsg
              .filter({ hasText: /updated/i })
              .first()
              .waitFor({ state: "visible", timeout: 15000 });

            // Re-open the builder and verify the file name is present in the FileSearch section
            await assistantLibrary.editAssistant(assistantName);

            const vectorStores = rightMenu.page.getByTestId("vector-stores");
            await vectorStores.waitFor({ state: "visible", timeout: 10000 });
            await vectorStores.evaluate((el) => el.scrollTo(0, el.scrollHeight));

            const fileEntry = vectorStores.getByText(fileName, { exact: true }).first();
            await fileEntry.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
            await fileEntry.waitFor({ state: "visible", timeout: 15000 });
            await assert.assertTrue(
              await fileEntry.isVisible(),
              `"${fileName}" should be visible in the FileSearch (vector-stores) section after upload (case: ${label})`
            );
            console.log(`IXHS-3200 passed (case: ${label}): "${fileName}" is present in the builder`);
          } finally {
            fs.rmSync(tempDir, { recursive: true, force: true });
          }
        }
      );
    }
  });
});
