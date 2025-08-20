const { resolve, join } = require("path");
import { PageFactory } from "../components/pageFactory";
import { Assertions } from "./assertions";
let rightMenu;
let factory;
let assistantLibrary;
const fileList = resolve(__dirname, "../test-data");

export class AssertionsHelper {
  constructor(page) {
    this.page = page;
    factory = new PageFactory(page);
    this.assert = new Assertions(page);
    rightMenu = factory.createComponent("rightMenu");
    assistantLibrary = factory.createComponent("assistantLibrary");
  }

  /**
   * Uploads a list of files, verifies the upload success, and performs soft assertions for any errors encountered.
   *
   * This method uploads files one by one, verifies if each file was successfully uploaded by checking the result.
   * If any errors are found (e.g., upload failure), a soft assertion is performed, which records the errors but doesn't immediately fail the test.
   * After all files are processed, any soft assertion errors are checked and thrown as an exception if necessary, causing the test to fail if there were any issues.
   *
   * @param {Array<string>} groupFiles - An array of filenames to be uploaded.
   * @param {string} assistantName - The name of the assistant or the entity managing the file upload.
   * @param uploadBtn
   * @throws {Error} Throws an error if there are any soft assertion failures after the uploads are completed.
   *@author Sean Mclemore
   */
  async uploadAndVerifyFiles(groupFiles, assistantName, uploadBtn) {
    this.page
      .locator(
        `
  div:has-text("uploading"),
  span:has-text("uploaded"),
  div.whitespace-pre-wrap.text-left:has-text("File uploaded and processed successfully")
`
      )
      .first();
    const uploadingPopup = this.page.locator(
      'div.whitespace-pre-wrap.text-left:has-text("File uploaded and processed successfully")'
    );
    await assistantLibrary.editAssistant(assistantName);
    for (const file of groupFiles) {
      const filePath = join(fileList, file); // Get the full file path
      console.log(`Uploading file: ${filePath}`);

      // Trigger the upload for the current file
      await rightMenu.fileUpload(assistantName, [file], [filePath], uploadBtn);

      await uploadingPopup.waitFor({ state: "visible" });
      while (await uploadingPopup.isVisible()) {
        console.log("Waiting for upload to complete...");
        await this.page.waitForTimeout(100); // Add a small wait before checking again
      }
    }
    if (rightMenu.saveBtn) {
      await uploadingPopup.waitFor({ state: "hidden", timeout: 5000 });
      await rightMenu.saveBtn.waitFor({ state: "visible" });
      await rightMenu.saveBtn.click();
      await rightMenu.alertMsg.waitFor({ state: "hidden", timeout: 5000 });
      const updatedPopup = this.page.locator('div:has-text("updated")').first();
      await updatedPopup.waitFor({ state: "visible" });
      console.log("Save button clicked after uploading files");
      await this.page.waitForTimeout(3000);
    } else {
      console.error("Save button not found.");
    }
    // Verify the file upload was successful or not
    const errorMessage = await rightMenu.verifyUploadedFiles(groupFiles, assistantName);
    console.log(`ERROR MESSAGES COUNT for : ${errorMessage.length}`);

    // If there are any errors, perform a soft assertion
    if (errorMessage.length > 0) {
      console.log(`Soft assertion for file: `);
      await this.assert.softAssert(errorMessage); // Add errors to soft assert
    } else {
      console.log(`File uploaded successfully.`);
    }
    await this.assert.checkErrors(); // If there were any soft assertion failures, it will throw and fail the test
    console.log("File validations completed:::");
  }
}
