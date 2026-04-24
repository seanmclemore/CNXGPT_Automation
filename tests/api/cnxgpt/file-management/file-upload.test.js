import { test, expect } from "../../../../fixtures/api.fixture";
import path from "path";

test.describe("Files API - Upload and Get files", { tag: ["@feature=file-management", "@api"] }, () => {
  let uploadedFileId;
  let uploadedFilePath;
  let resolvedAssistantId; // set in beforeEach, shared read-only with A1/A2

  test.beforeEach(async ({ filesClient, assistantClient, assert }) => {
    // Resolve a valid assistant ID for this environment. Prefer the env var (CI);
    // fall back to the first assistant from the API; last resort: hardcoded default.
    resolvedAssistantId = process.env.VNEXT_TEST_ASSISTANT_ID;
    if (!resolvedAssistantId) {
      const res = await assistantClient.listAssistants().catch(() => null);
      const raw = res?.data;
      const list = Array.isArray(raw) ? raw : raw?.data || raw?.assistants || raw?.items || raw?.results || [];
      resolvedAssistantId = list[0]?.id ?? "asst_xQQAXZtPzvoRixOc5nKB9DTr";
    }

    const filePath = path.resolve("test-data/fileName1.json");
    console.log("Uploading file:", filePath);

    const uploadResponse = await filesClient.uploadFile({
      filePath,
      metadata: {
        file_id: filesClient.fileTypeIdMap.json,
        version: "2",
        assistant_id: resolvedAssistantId,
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

  /**
   * IXHS-9199: GET /files dedup by (filename, context)
   *
   * Regression guard for IXHS-8950 — uploading the same file twice under the same
   * (filename, context) pair must NOT produce two rows in GET /files; the backend
   * must coalesce to a single row keyed on (filename, context).
   *
   * @see IXHS-8950 — tool-loop + File Manager de-dup
   */
  test(
    "IXHS-8950-A1: GET /files dedups same (filename, context) across uploads",
    { tag: ["@IXHS-8950", "@IXHS-9199"] },
    async ({ filesClient, assert }) => {
      const filePath = path.resolve("test-data/fileName1.json");
      let a1FileId;
      let a1FilePath;

      try {
        const secondUpload = await filesClient.uploadFile({
          filePath,
          metadata: {
            file_id: filesClient.fileTypeIdMap.json,
            version: "2",
            assistant_id: resolvedAssistantId,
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
   * IXHS-9200: Same filename under different contexts → both rows preserved.
   *
   * Dedup must be keyed on (filename, context) — not on filename alone. The same
   * physical filename uploaded under two different `endpoint` values (e.g.
   * assistants vs. assistants_output) must preserve both rows in GET /files.
   *
   * @see IXHS-9199 for the converse (same-context dedup)
   */
  test(
    "IXHS-8950-A2: Same filename under different contexts preserves both rows",
    { tag: ["@IXHS-8950", "@IXHS-9200"] },
    async ({ filesClient, assert }) => {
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
            assistant_id: resolvedAssistantId,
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
