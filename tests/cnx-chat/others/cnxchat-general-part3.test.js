import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import path from "path";
import fs from "fs";

const TEST_DATA_DIR = path.resolve("test-data");

// Automation Story: IXHS-6593 (branch: story/IXHS-6593-cnxchat-general-part3)
test.describe("CNXChat General (Part 3)", { tag: ["@cnxchatRegression", "@feature=general"] }, () => {
  // --- IXHS-3201: Multiple file upload with same file name ---
  test.describe("File Upload — Same Name", () => {
    let assistantName;

    test.beforeEach(async ({ loginPage, rightMenu, header, assistantLibrary }) => {
      const randomNum = getRandomNumber(100000, 999999);
      assistantName = `automation-MultiUpload${randomNum}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("yes");
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");
    });

    test.afterEach(async ({ page, assistantLibrary }) => {
      await assistantLibrary.deleteAssistant(assistantName);
      await page.close();
    });

    test(
      "IXHS-3201: FileSearch/CodeInterpreter — Verify multiple file upload with different/same content and same file name",
      { tag: ["@IXHS-3201"] },
      async ({ assistantLibrary, rightMenu, assert }) => {
        // Create two temp files with the same name but different content
        const tempDir = path.join(TEST_DATA_DIR, `temp-${Date.now()}`);
        fs.mkdirSync(tempDir, { recursive: true });

        const file1Dir = path.join(tempDir, "dir1");
        const file2Dir = path.join(tempDir, "dir2");
        fs.mkdirSync(file1Dir, { recursive: true });
        fs.mkdirSync(file2Dir, { recursive: true });

        const fileName = "test-upload.txt";
        const file1Path = path.join(file1Dir, fileName);
        const file2Path = path.join(file2Dir, fileName);
        fs.writeFileSync(file1Path, "Content version A — original file for upload test");
        fs.writeFileSync(file2Path, "Content version B — different content, same file name");

        try {
          // Navigate to edit the assistant (re-opens builder form with upload buttons)
          await assistantLibrary.editAssistant(assistantName);

          const uploadBtn = rightMenu.fileUploadCodeInterpreterBtn;

          // Upload first file via Code Interpreter
          await rightMenu.fileUpload(assistantName, [fileName], [file1Path], uploadBtn);
          console.log("First file uploaded via Code Interpreter");

          // Upload second file with same name but different content
          await rightMenu.fileUpload(assistantName, [fileName], [file2Path], uploadBtn);
          console.log("Second file (same name, different content) uploaded via Code Interpreter");

          // Save the assistant after uploads
          await rightMenu.saveBtn.waitFor({ state: "visible" });
          await rightMenu.saveBtn.click();
          console.log("Save button clicked after uploading both files");

          // Wait for save confirmation
          const updatedPopup = rightMenu.page.locator('div:has-text("updated")').first();
          await updatedPopup.waitFor({ state: "visible", timeout: 15000 });

          // Verify: re-edit assistant and check the file appears in the builder
          await assistantLibrary.editAssistant(assistantName);
          const fileEntry = rightMenu.page.locator(`text=${fileName}`).first();
          await fileEntry.waitFor({ state: "visible", timeout: 10000 });
          await assert.assertTrue(
            await fileEntry.isVisible(),
            "Uploaded file should be visible in the assistant builder"
          );
        } finally {
          // Cleanup temp files
          fs.rmSync(tempDir, { recursive: true, force: true });
        }
      }
    );
  });

  // --- IXHS-4063 & IXHS-4064: Access Denial Messages ---
  test.describe("Access Denial", () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-4063: Verify Access Denial Message for the unauthorized CNX user",
      { tag: ["@IXHS-4063"] },
      async ({ errorPage, assert }) => {
        // Navigate to the error page with 401 restricted access
        await errorPage.navigateToErrorPage(401, "restricted");

        // Verify error code 401 is displayed
        await errorPage.errorCode.waitFor({ state: "visible", timeout: 10000 });
        const codeText = await errorPage.getErrorCodeText();
        await assert.assertTextToContain(codeText, "401", "Error page should display 401 status code");
        console.log(`Error code displayed: ${codeText}`);

        // Verify error message is non-empty
        await errorPage.errorMessage.waitFor({ state: "visible", timeout: 10000 });
        const msgText = await errorPage.getErrorMessageText();
        await assert.assertTrue(msgText.length > 0, "Error message should be displayed for unauthorized user");
        console.log(`Error message: ${msgText}`);

        // Verify the user guide info section is visible
        await assert.assertElementVisible(errorPage.userGuideInfo);
        console.log("User guide info section is visible");

        // Verify either Concentrix or non-Concentrix support section is shown
        const isCnxSupport = await errorPage.isConcentrixSupportVisible();
        const isNonCnxSupport = await errorPage.isNonConcentrixSupportVisible();
        await assert.assertTrue(
          isCnxSupport || isNonCnxSupport,
          "Either Concentrix or non-Concentrix support section should be visible for unauthorized user"
        );
        console.log(`Support visible — Concentrix: ${isCnxSupport}, Non-Concentrix: ${isNonCnxSupport}`);
      }
    );

    test(
      "IXHS-4064: Verify Access Denial Message for the unauthorized External User",
      { tag: ["@IXHS-4064"] },
      async ({ errorPage, assert }) => {
        // Navigate to the error page with 401 restricted access
        await errorPage.navigateToErrorPage(401, "restricted");

        // Verify error code 401 is displayed
        await errorPage.errorCode.waitFor({ state: "visible", timeout: 10000 });
        const codeText = await errorPage.getErrorCodeText();
        await assert.assertTextToContain(codeText, "401", "Error page should display 401 status code");

        // Verify user guide info section is visible
        await assert.assertElementVisible(errorPage.userGuideInfo);

        // External user (non-concentrix.com email) should see non-Concentrix support section
        await assert.assertTrue(
          await errorPage.isNonConcentrixSupportVisible(),
          "Non-Concentrix support section should be visible for external users"
        );
        console.log("Non-Concentrix support section confirmed visible for external user");

        // Verify the support link is a mailto: link (email-based support for external users)
        await errorPage.supportLinkNonConcentrix.waitFor({ state: "visible", timeout: 5000 });
        const href = await errorPage.supportLinkNonConcentrix.getAttribute("href");
        await assert.assertTrue(href.startsWith("mailto:"), "Support link should be a mailto link for external users");
        console.log(`External user support link: ${href}`);
      }
    );
  });
});
