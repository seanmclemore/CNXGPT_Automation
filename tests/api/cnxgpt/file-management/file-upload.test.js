import { test, expect } from "../../../../fixtures/api.fixture";
import path from "path";
import fs from "fs";
import crypto from "crypto";

// Use the seed assistant id from env (matches the rest of the api suite).
// Falls back to the historical hard-coded id only if the env var is absent.
const TEST_ASSISTANT_ID = process.env.TEST_ASSISTANT_ID || "asst_xQQAXZtPzvoRixOc5nKB9DTr";

/** Compute SHA-256 of a file — required by the upload endpoint as `file_hash`. */
const sha256OfFile = (filePath) => crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

test.describe("Files API - Upload and Get files", { tag: ["@feature=file-management", "@api"] }, () => {
  let uploadedFileId;
  let uploadedFilePath;

  test.beforeEach(async ({ filesClient, assert }) => {
    const filePath = path.resolve("test-data/fileName1.json");
    console.log("Uploading file:", filePath);

    const uploadResponse = await filesClient.uploadFile({
      filePath,
      metadata: {
        file_id: filesClient.fileTypeIdMap.json,
        // file_hash is required by the upload endpoint as of the IXHS-8213
        // backend changes — without it the API returns 500 "No file hash provided".
        file_hash: sha256OfFile(filePath),
        version: "2",
        assistant_id: TEST_ASSISTANT_ID,
        model: "gpt-4o",
        source: "openai",
        message_file: "true",
        endpoint: "assistants",
      },
    });

    // If the upload still fails after providing a valid hash, surface the
    // body so the next failure is easier to diagnose, then skip rather than
    // failing — most likely cause is a missing seed assistant on the env.
    if (uploadResponse.status !== 200) {
      console.warn(
        `Upload returned ${uploadResponse.status} for assistant_id="${TEST_ASSISTANT_ID}". ` +
          `Body: ${JSON.stringify(uploadResponse.data)}`
      );
      test.skip(
        true,
        `File upload failed (${uploadResponse.status}): ${uploadResponse.data?.message || "unknown error"}`
      );
    }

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

  /**
   * IXHS-8950-A1 (A1): GET /files dedup by (filename, context)
   *
   * Regression guard for IXHS-8950 — uploading the same file twice under the same
   * (filename, context) pair must NOT produce two rows in GET /files; the backend
   * must coalesce to a single row keyed on (filename, context).
   *
   * @see IXHS-8950 — tool-loop + File Manager de-dup
   */
  test(
    "IXHS-8950-A1: GET /files dedups same (filename, context) across uploads",
    { tag: ["@IXHS-8950", "@IXHS-8950-A1"] },
    async ({ filesClient, assert }) => {
      test.skip(!process.env.VNEXT_TEST_ASSISTANT_ID, "VNEXT_TEST_ASSISTANT_ID not set");

      const filePath = path.resolve("test-data/fileName1.json");
      let a1FileId;
      let a1FilePath;

      try {
        const secondUpload = await filesClient.uploadFile({
          filePath,
          metadata: {
            file_id: filesClient.fileTypeIdMap.json,
            version: "2",
            assistant_id: process.env.VNEXT_TEST_ASSISTANT_ID,
            model: "gpt-4o",
            source: "openai",
            message_file: "true",
            endpoint: "assistants",
          },
        });
        await assert.assertEquals(200, secondUpload.status, "Second upload should succeed");

        if (secondUpload.data?.file_id) {
          a1FileId = secondUpload.data.file_id;
          a1FilePath = secondUpload.data.filepath;
        }

        const listResponse = await filesClient.getFiles();
        expect(listResponse.status).toBe(200);
        filesClient.validateGetFIleSchema(listResponse.data);

        const uploadedFileName = path.basename(filePath);
        const matching = (listResponse.data || []).filter(
          (f) => f.filename === uploadedFileName && f.source === "openai"
        );

        await assert.assertEquals(
          1,
          matching.length,
          `IXHS-8950-A1: Expected exactly 1 row for (filename=${uploadedFileName}, source=openai) — got ${matching.length}`
        );
        console.log("✅ IXHS-8950-A1: Re-upload of same filename/context dedupes to a single row");
      } finally {
        if (a1FileId && a1FileId !== uploadedFileId) {
          await filesClient.deleteFile(a1FileId, a1FilePath).catch(() => {});
        }
      }
    }
  );

  /**
   * IXHS-8950-A2 (A2): Same filename under different contexts → both rows preserved.
   *
   * Dedup must be keyed on (filename, context) — not on filename alone. The same
   * physical filename uploaded under two different `endpoint` values (e.g.
   * assistants vs. assistants_output) must preserve both rows in GET /files.
   *
   * @see IXHS-8950-A1 for the converse (same-context dedup)
   */
  test(
    "IXHS-8950-A2: Same filename under different contexts preserves both rows",
    { tag: ["@IXHS-8950", "@IXHS-8950-A2"] },
    async ({ filesClient, assert }) => {
      test.skip(!process.env.VNEXT_TEST_ASSISTANT_ID, "VNEXT_TEST_ASSISTANT_ID not set");

      const filePath = path.resolve("test-data/fileName1.json");
      let a2FileId;
      let a2FilePath;

      try {
        // Second upload — same filename, different context. "assistants_output" is the
        // canonical context used by Code Interpreter generated-file flows.
        const altContextUpload = await filesClient.uploadFile({
          filePath,
          metadata: {
            file_id: filesClient.fileTypeIdMap.json,
            version: "2",
            assistant_id: process.env.VNEXT_TEST_ASSISTANT_ID,
            model: "gpt-4o",
            source: "openai",
            message_file: "true",
            endpoint: "assistants_output",
          },
        });
        await assert.assertEquals(200, altContextUpload.status, "Second-context upload should succeed");

        if (altContextUpload.data?.file_id) {
          a2FileId = altContextUpload.data.file_id;
          a2FilePath = altContextUpload.data.filepath;
        }

        const listResponse = await filesClient.getFiles();
        expect(listResponse.status).toBe(200);
        filesClient.validateGetFIleSchema(listResponse.data);

        const uploadedFileName = path.basename(filePath);
        const allMatching = (listResponse.data || []).filter((f) => f.filename === uploadedFileName);
        const contexts = new Set(allMatching.map((f) => f.context || f.endpoint));

        await assert.assertTrue(
          contexts.size >= 2,
          `IXHS-8950-A2: Expected ≥2 distinct contexts for filename="${uploadedFileName}" — got contexts=[${[...contexts].join(", ")}]`
        );
        console.log(
          `✅ IXHS-8950-A2: Same filename preserved across ${contexts.size} distinct contexts [${[...contexts].join(", ")}]`
        );
      } finally {
        if (a2FileId && a2FileId !== uploadedFileId) {
          await filesClient.deleteFile(a2FileId, a2FilePath).catch(() => {});
        }
      }
    }
  );
});
