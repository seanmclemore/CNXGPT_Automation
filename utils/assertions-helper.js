const { resolve, join } = require('path');
import { PageFactory } from '../components/pageFactory';
import { Assertions } from '../utils/assertions';
let rightMenu;
let factory;
const fileList = resolve(__dirname, '../test-data');

export class AssertionsHelper {
  constructor(page) {
    this.page = page;
    factory = new PageFactory(page);
    this.assert = new Assertions(page);
    rightMenu = factory.createComponent('rightMenu');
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
 *
 * @throws {Error} Throws an error if there are any soft assertion failures after the uploads are completed.
 *@author Sean Mclemore
  */
  async  uploadAndVerifyFiles(groupFiles, assistantName) {
    for (const file of groupFiles) {
        const filePath = join(fileList, file);  // Get the full file path
        console.log(`Uploading file: ${filePath}`);

        // Trigger the upload for the current file
        await rightMenu.fileUpload(assistantName, [file], [filePath], rightMenu.fileUploadCodeInterpreterBtn);

        // Verify the file upload was successful or not
        const errorMessage = await rightMenu.verifyUploadedFiles([file]);
        console.log(`ERROR MESSAGES COUNT for ${file}: ${errorMessage.length}`);

        // If there are any errors, perform a soft assertion
        if (errorMessage.length > 0) {
            console.log(`Soft assertion for file: ${file}`);
            await this.assert.softAssert(errorMessage);  // Add errors to soft assert
        } else {
            console.log(`File ${file} uploaded successfully.`);
        }
    }
    await this.assert.checkErrors();  // If there were any soft assertion failures, it will throw and fail the test
}

}