import { test, expect } from "../../../../fixtures/api.fixture";
import path from "path";

test.describe("Files API - Upload and Get files", () => {
  let uploadedFileId;
  let uploadedFilePath;

  test.beforeEach(async ({ filesClient, assert }) => {
    const filePath = path.resolve("test-data/fileName1.json");
    console.log("Uploading file:", filePath);

    const uploadResponse = await filesClient.uploadFile({
      filePath,
      metadata: {
        file_id: filesClient.fileTypeIdMap.json,
        version: "2",
        assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
        model: "gpt-4o",
        source: "openai",
        message_file: "true",
        endpoint: "assistants",
      },
    });

    await assert.assertEquals(200, uploadResponse.status, "Upload response status should be 200");
    await assert.assertMatchesRegex(
      uploadResponse.data.message,
      /File uploaded and (processed|old files deleted) successfully/,
      "Upload response message should confirm file upload or deletion"
    );

    uploadedFileId = uploadResponse.data.file_id;
    uploadedFilePath = uploadResponse.data.filepath;
  });
  test.afterEach(async ({ filesClient, assert }) => {
    if (uploadedFileId && uploadedFilePath) {
      const deleteResponse = await filesClient.deleteFile(uploadedFileId, uploadedFilePath);
      await assert.assertEquals(200, deleteResponse.status, "Delete response status should be 200");
      await assert.assertMatchesRegex(
        deleteResponse.data.message,
        /File deleted successfully|deleted/,
        "Delete response message should confirm successful deletion"
      );
    }
  });

  test("get uploaded file by file_id", async ({ filesClient, assert }) => {
    const listResponse = await filesClient.getFiles();
    expect(listResponse.status).toBe(200);

    const file = listResponse.data.find((f) => f.file_id === uploadedFileId);
    await assert.assertIsTruthy(file, "Uploaded file should be found in the file list");

    // Optional: further assertions on the file
    await assert.assertIsTruthy(file.filename, "File should have a defined filename");
    await assert.assertTrue(file.bytes > 0, "File bytes should be greater than 0");
    filesClient.validateGetFIleSchema(listResponse.data);
  });
});
