/**
 * @module File Search — Vector Store Isolation
 *
 * Automation Story: IXHS-1024
 * Test Cases Covered:
 *  - IXHS-9106: Verify file search vector store updates when switching between assistants
 */
import path from "path";
import { test } from "../../../fixtures/base.fixture";
import { shortId, cleanupAssistant } from "../../../utils/assistant-cleanup-util.js";

test.describe(
  "File search — vector store contents update on assistant switch",
  { tag: ["@cnxchatRegression", "@feature=assistants"] },
  () => {
    // Two file uploads × up to 2 min each + create/edit/save overhead
    test.setTimeout(600000);

    const assistantNames = [];
    const FILE_A = path.resolve(__dirname, "../../../test-data/01-company-leave-policy.txt");
    const FILE_B = path.resolve(__dirname, "../../../test-data/ReactJS.txt");
    const FILE_A_NAME = "01-company-leave-policy.txt";
    const FILE_B_NAME = "ReactJS.txt";

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      for (const name of assistantNames) {
        try {
          await cleanupAssistant(page, name);
        } catch (e) {
          console.log(`Cleanup failed for "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    // Skipped: file search panel shows stale/wrong files when switching between assistants — IXHS-9185
    test.skip(
      "IXHS-9106: Verify file search vector store updates when switching between assistants",
      { tag: ["@IXHS-1024"] },
      async ({ assistantLibrary, header, rightMenu, assert, page }) => {
        // ----- Assistant A: file search + FILE_A -----
        const assistantAName = `IXHS9106-A-${shortId()}`;
        assistantNames.push(assistantAName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();

        await rightMenu.fillNewAssistantForm(assistantAName, "Assistant A", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");

        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        await assert.assertTrue(
          await rightMenu.isConfirmationBannerDisplayed(assistantAName),
          "Assistant A should be created"
        );
        console.log(`Created assistant A: ${assistantAName}`);
        await assistantLibrary.navigateToLibrary();

        await assistantLibrary.editAssistantFromLibrary(assistantAName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.uploadFilesViaFileSearch([FILE_A]);
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        await rightMenu.waitForAlertToast();
        await assistantLibrary.navigateToLibrary();
        console.log(`Uploaded ${FILE_A_NAME} to assistant A`);

        // ----- Assistant B: file search + FILE_B -----
        const assistantBName = `IXHS9106-B-${shortId()}`;
        assistantNames.push(assistantBName);

        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();

        await rightMenu.fillNewAssistantForm(assistantBName, "Assistant B", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");

        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        await assert.assertTrue(
          await rightMenu.isConfirmationBannerDisplayed(assistantBName),
          "Assistant B should be created"
        );
        console.log(`Created assistant B: ${assistantBName}`);
        await page.reload();
        await page.waitForLoadState("domcontentloaded");

        await assistantLibrary.editAssistantFromLibrary(assistantBName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.uploadFilesViaFileSearch([FILE_B]);
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        await rightMenu.waitForAlertToast();
        await assistantLibrary.navigateToLibrary();
        console.log(`Uploaded ${FILE_B_NAME} to assistant B`);

        // ----- Assistant C: no file search (baseline "no files" assertion) -----
        const assistantCName = `IXHS9106-C-${shortId()}`;
        assistantNames.push(assistantCName);

        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();

        await rightMenu.fillNewAssistantForm(assistantCName, "Assistant C", "Test instructions");
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        await assert.assertTrue(
          await rightMenu.isConfirmationBannerDisplayed(assistantCName),
          "Assistant C should be created"
        );
        console.log(`Created assistant C (no file search): ${assistantCName}`);
        await page.reload();
        await page.waitForLoadState("domcontentloaded");

        // ----- Assertions -----

        await assistantLibrary.editAssistantFromLibrary(assistantAName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantAName);

        await assert.assertTrue(
          await rightMenu.isFileVisibleInFileSearch(FILE_A_NAME),
          `"${FILE_A_NAME}" should be visible for assistant A`
        );
        console.log(`Assistant A: "${FILE_A_NAME}" visible ✓`);

        // Switching to B must clear A's files (stale-state check)
        await assistantLibrary.editAssistantFromLibrary(assistantBName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantBName);

        await assert.assertTrue(
          await rightMenu.isFileVisibleInFileSearch(FILE_B_NAME),
          `"${FILE_B_NAME}" should be visible for assistant B`
        );
        console.log(`Assistant B: "${FILE_B_NAME}" visible ✓`);

        await assert.assertFalse(
          await rightMenu.isFileVisibleInFileSearch(FILE_A_NAME),
          `"${FILE_A_NAME}" should NOT appear for assistant B — would indicate stale vector store state`
        );
        console.log(`Assistant B: "${FILE_A_NAME}" not shown ✓`);

        await assistantLibrary.editAssistantFromLibrary(assistantCName);
        await rightMenu.assistantName.waitFor({ state: "visible" });
        await rightMenu.waitForAssistantNameValue(assistantCName);

        const vectorStoresVisible = await page
          .getByTestId("vector-stores")
          .isVisible()
          .catch(() => false);
        await assert.assertFalse(
          vectorStoresVisible,
          "vector-stores section should not be visible for assistant without file search"
        );
        console.log("Assistant C: no file search section ✓");

        console.log("✅ IXHS-9106: File search vector store updates correctly when switching between assistants");
      }
    );
  }
);
