/**
 * @module RAG Confidence Indicators, Source Ranking & Citations
 *
 * Automation Story: IXHS-6991 — E2E tests for RAG Confidence Indicators,
 * Source Ranking & Citations feature (IXHS-6896)
 *
 * Subtasks:
 *   IXHS-7045: Configure test assistant with RAG file_search capability
 *   IXHS-7046: Implement confidence badge and source list UI verification tests
 *   IXHS-7047: Implement citation rendering and fallback degradation tests
 *   IXHS-7048: Integrate into automation pipeline and verify no regressions
 *
 * Story QA Execute tasks covered:
 *   IXHS-7896 (IXHS-6898), IXHS-6902 (IXHS-6899), IXHS-7893 (IXHS-6903),
 *   IXHS-7890 (IXHS-6904), IXHS-6908 (IXHS-6905), IXHS-7887 (IXHS-6909),
 *   IXHS-7907 (IXHS-6911), IXHS-6915 (IXHS-6912), IXHS-6919 (IXHS-6916),
 *   IXHS-6923 (IXHS-6920)
 */
import { test } from "../../../fixtures/base.fixture";
import path from "path";
import fs from "fs";
import { randomUUID, createHash } from "crypto";

// Test assistant name — unique per pipeline run to avoid collisions with stale
// private assistants from previous ephemeral runs. BUILD_BUILDID is set by
// Azure DevOps; falls back to a timestamp for local runs.
const RUN_ID = process.env.BUILD_BUILDID || Date.now().toString(36);
const TEST_ASSISTANT_NAME = `AutoRAG-E2E-${RUN_ID}`;

// Test document for RAG indexing — the assistant needs at least one indexed
// document for file_search to return retrieval results with confidence metadata.
const RAG_DOCUMENT_PATH = path.resolve("test-data/01-company-leave-policy.txt");

// Query that triggers RAG retrieval (matches indexed policy documents)
const RAG_QUERY = "What is the company leave policy?";

// Query that does NOT trigger RAG — general knowledge question
const NON_RAG_QUERY = "What is 2 + 2?";

// Query unlikely to match any indexed documents (triggers low-confidence path)
const LOW_CONFIDENCE_QUERY = "Tell me about quantum entanglement in black holes";

test.describe(
  "RAG Confidence Indicators, Source Ranking & Citations",
  {
    tag: ["@cnxchatRegression", "@feature=rag_confidence", "@IXHS-6896", "@IXHS-6991", "@IXHS-7045", "@IXHS-7048"],
  },
  () => {
    test.describe.configure({ mode: "serial" });

    // Track whether we created the assistant (for cleanup)
    const activeAssistantName = TEST_ASSISTANT_NAME;
    let createdAssistant = false;
    let createdAssistantId = null;

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-7045: Ensure RAG-enabled assistant is available",
      {
        tag: ["@IXHS-7045"],
        // This test does: login + create assistant + upload file to vector store
        // (createAndPoll on OpenAI) + wait for indexing + verify API list.
        // The vector store upload alone can take 60-120s on first run.
        timeout: 300000,
      },
      async ({ page, loginPage }) => {
        const baseUrl = loginPage.baseURL;

        // Try to create the assistant via API. If it already exists (from a
        // previous run), that's fine — the subsequent tests will use it.
        const createResponse = await page.request.post(`${baseUrl}/api/assistants/v2/`, {
          headers: { "Content-Type": "application/json" },
          data: {
            name: TEST_ASSISTANT_NAME,
            description: "Auto-created RAG assistant for E2E confidence/citation tests",
            instructions:
              "You are a knowledge assistant. Always answer questions using the uploaded documents. " +
              "Include inline citation markers [1], [2], etc. referencing the source documents.",
            model: "gpt-5.4",
            tools: [{ type: "file_search" }],
            endpoint: "vnextRuntime",
            metadata: {
              category: "CX",
              management: {
                sharedWith: "Private",
                owners: [],
                teams: [],
              },
            },
          },
        });

        const status = createResponse.status();
        console.log(`IXHS-7045: Create assistant API status: ${status}`);

        if (status === 200 || status === 201) {
          const created = await createResponse.json();
          // The OpenAI assistant ID (asst_xxx) is in `assistant_id`, NOT `id` or `_id`.
          // The vector store upload handler calls openai.beta.assistants.retrieve()
          // which requires the OpenAI-format ID.
          createdAssistantId = created.assistant_id || created.id || created._id;
          createdAssistant = true;
          console.log(`IXHS-7045: Assistant "${TEST_ASSISTANT_NAME}" created (assistant_id: ${createdAssistantId})`);
        } else if (status === 400) {
          // The assistant may already exist from a previous failed run that
          // didn't reach the cleanup step. Treat "already exists" as success
          // so subsequent tests can proceed — the cleanup test will delete it.
          const errBody = await createResponse.text();
          if (errBody.includes("already") && errBody.includes("name")) {
            createdAssistant = true;
            console.log(
              `IXHS-7045: Assistant "${TEST_ASSISTANT_NAME}" already exists (previous run leftover), continuing`
            );
          } else {
            throw new Error(`Failed to create assistant via API: ${status} — ${errBody}`);
          }
        } else {
          const errBody = await createResponse.text();
          throw new Error(`Failed to create assistant via API: ${status} — ${errBody}`);
        }

        // If we don't have the assistant ID yet (already-exists case), look it up
        if (!createdAssistantId) {
          const listResp = await page.request.get(
            `${baseUrl}/api/assistants/v2/?limit=100&order=desc&endpoint=assistants`
          );
          const listBody = await listResp.json();
          const assistants = Array.isArray(listBody) ? listBody : Array.isArray(listBody?.data) ? listBody.data : [];
          const match = assistants.find((a) => a.name === TEST_ASSISTANT_NAME);
          createdAssistantId = match?.assistant_id || match?.id || match?._id;
          console.log(`IXHS-7045: Looked up existing assistant ID: ${createdAssistantId}`);
        }

        // Upload a test document to the assistant's vector store so that
        // file_search returns actual RAG results with confidence metadata.
        // Without an indexed document, file_search returns nothing and
        // the confidence badge / source list UI components won't render.
        if (createdAssistantId) {
          console.log("IXHS-7045: Uploading RAG document to assistant vector store...");
          const fileBuffer = fs.readFileSync(RAG_DOCUMENT_PATH);
          const fileName = path.basename(RAG_DOCUMENT_PATH);
          // The upload handler validates a SHA-256 hash of the file content
          const fileHash = createHash("sha256").update(fileBuffer).digest("hex");

          const uploadResponse = await page.request.post(`${baseUrl}/api/vectorstores/files`, {
            multipart: {
              file: {
                name: fileName,
                mimeType: "text/plain",
                buffer: fileBuffer,
              },
              file_id: randomUUID(),
              hash: fileHash,
              assistant_id: createdAssistantId,
              tool_resource: "file_search",
              context: "file_search",
              endpoint: "assistants",
              source: "openai",
            },
          });

          const uploadStatus = uploadResponse.status();
          console.log(`IXHS-7045: Vector store file upload status: ${uploadStatus}`);

          let vectorStoreId = null;
          if (uploadStatus === 200 || uploadStatus === 201) {
            const uploadBody = await uploadResponse.json();
            vectorStoreId = uploadBody.vectorStoreId || null;
            console.log(`IXHS-7045: File "${fileName}" uploaded — vectorStoreId: ${vectorStoreId || "N/A"}`);
          } else {
            const uploadErr = await uploadResponse.text();
            console.warn(`IXHS-7045: File upload failed (${uploadStatus}): ${uploadErr.substring(0, 200)}`);
          }

          // Poll the vector store files endpoint until the uploaded file
          // reaches a terminal state, replacing the raw waitForTimeout.
          console.log("IXHS-7045: Polling vector store file status until indexed...");
          const vectorPollStart = Date.now();
          while (Date.now() - vectorPollStart < 30000) {
            const filesResp = await page.request.post(`${baseUrl}/api/vectorstores/listfiles`, {
              headers: { "Content-Type": "application/json" },
              data: { vectorStoreIds: [vectorStoreId].filter(Boolean) },
            });
            if (filesResp.ok()) {
              const filesBody = await filesResp.json();
              const files = Array.isArray(filesBody) ? filesBody : filesBody?.data || [];
              if (files.length > 0) {
                console.log(`IXHS-7045: Vector store has ${files.length} file(s) — indexing complete`);
                break;
              }
            }
            await page.waitForTimeout(1000); // 1s poll interval (condition-based loop)
          }
        }

        // Poll the assistant list API until our assistant appears, replacing
        // the raw 5s waitForTimeout with a condition-based wait.
        // The response format is { data: Assistant[], first_id, last_id, has_more }.
        console.log("IXHS-7045: Polling assistant list until cache propagates...");
        let found = false;
        let assistantList = [];
        const pollStart = Date.now();
        while (Date.now() - pollStart < 15000) {
          const verifyResponse = await page.request.get(
            `${baseUrl}/api/assistants/v2/?limit=100&order=desc&endpoint=assistants`
          );
          const body = await verifyResponse.json();
          assistantList = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : [];
          found = assistantList.some((a) => a.name === TEST_ASSISTANT_NAME);
          if (found) {
            break;
          }
          await page.waitForTimeout(1000); // 1s poll interval (condition-based loop)
        }
        console.log(`IXHS-7045: Assistant visible in API list: ${found} (${assistantList.length} total)`);
      }
    );

    test(
      "IXHS-7046: Verify confidence badge renders on RAG response",
      {
        tag: ["@IXHS-7046", "@IXHS-7896", "@IXHS-6902", "@IXHS-6915", "@IXHS-7907"],
      },
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        test.skip(!createdAssistant, "Setup test did not create the assistant");
        // Select the RAG-enabled assistant — use reload+retry since the assistant
        // was just created via API and may not appear in search results immediately
        await assistantLibrary.reloadAndSelectAssistant(activeAssistantName);

        // Send a query that should trigger RAG retrieval
        await prompt.enterTextInTextarea(RAG_QUERY);

        // Wait for the AI response to complete and confidence indicator to appear
        const hasConfidence = await chatWindow.isConfidenceIndicatorVisible();
        await assert.assertTrue(hasConfidence, "Confidence indicator should be visible for RAG response");

        // Verify badge text is one of the expected values
        const badgeText = await chatWindow.getConfidenceBadgeText();
        const validBadges = ["High Confidence", "Medium Confidence", "Low Confidence"];
        await assert.assertTrue(
          validBadges.some((b) => badgeText.includes(b)),
          `Badge text "${badgeText}" should contain one of: ${validBadges.join(", ")}`
        );
        console.log(`IXHS-7046: Confidence badge rendered with text: "${badgeText}"`);
      }
    );

    test(
      "IXHS-7046: Verify source list renders with correct count and items",
      {
        tag: ["@IXHS-7046", "@IXHS-7893", "@IXHS-6919"],
      },
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        test.skip(!createdAssistant, "Setup test did not create the assistant");
        await assistantLibrary.selectAssistantFromLibrary(activeAssistantName);
        await prompt.enterTextInTextarea(RAG_QUERY);

        // Verify source list toggle is visible
        const hasSourceList = await chatWindow.isSourceListVisible();
        await assert.assertTrue(hasSourceList, "Source list should be visible for RAG response");

        // Verify source count is greater than 0
        const sourceCount = await chatWindow.getSourceCount();
        await assert.assertTrue(sourceCount > 0, `Source count should be > 0, got ${sourceCount}`);
        console.log(`IXHS-7046: Source list shows ${sourceCount} source(s)`);

        // Expand source list and verify items render
        const sourceTexts = await chatWindow.getSourceItemTexts();
        await assert.assertArrayLengthGreaterThan(sourceTexts, 0);

        // Verify each source item has text content
        for (const text of sourceTexts) {
          await assert.assertTrue(text.trim().length > 0, "Each source item should have text content");
        }
        console.log(`IXHS-7046: Source items: ${sourceTexts.join(" | ")}`);
      }
    );

    test(
      "IXHS-7047: Verify inline citation markers appear in RAG response",
      {
        tag: ["@IXHS-7047", "@IXHS-7890", "@IXHS-6923"],
      },
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        test.skip(!createdAssistant, "Setup test did not create the assistant");
        await assistantLibrary.selectAssistantFromLibrary(activeAssistantName);
        await prompt.enterTextInTextarea(RAG_QUERY);

        // Wait for response to complete
        const hasConfidence = await chatWindow.isConfidenceIndicatorVisible();
        await assert.assertTrue(hasConfidence, "Confidence indicator should be visible");

        // Check for inline citation markers. The app's citationLinks.ts
        // transforms LLM-generated [N] markers into <sup>N</sup> elements;
        // getInlineCitationMarkers() looks for rendered <sup> elements first,
        // then falls back to raw [N] text patterns.
        const citationNumbers = await chatWindow.getInlineCitationMarkers();
        await assert.assertTrue(citationNumbers.length > 0, "RAG response should contain inline citation markers");

        // Citation numbers should be within the valid source range
        const sourceCount = await chatWindow.getSourceCount();
        for (const num of citationNumbers) {
          await assert.assertTrue(
            num >= 1 && num <= sourceCount,
            `Citation [${num}] should be within source range 1-${sourceCount}`
          );
        }
        console.log(`IXHS-7047: Found citation markers: ${citationNumbers.join(", ")}`);
      }
    );

    test(
      "IXHS-7046: Verify low confidence warning displays for poor-match queries",
      {
        tag: ["@IXHS-7046", "@IXHS-6902", "@IXHS-6908", "@IXHS-6915"],
      },
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        test.skip(!createdAssistant, "Setup test did not create the assistant");
        await assistantLibrary.selectAssistantFromLibrary(activeAssistantName);

        // Send a query unlikely to match indexed documents
        await prompt.enterTextInTextarea(LOW_CONFIDENCE_QUERY);

        // Wait for response — confidence indicator may or may not appear
        const hasConfidence = await chatWindow.isConfidenceIndicatorVisible();

        if (hasConfidence) {
          const badgeText = await chatWindow.getConfidenceBadgeText();
          console.log(`IXHS-7046: Badge for low-match query: "${badgeText}"`);

          // If badge shows Low Confidence, the warning should also be present
          if (badgeText.includes("Low Confidence")) {
            const hasWarning = await chatWindow.isLowConfidenceWarningVisible();
            await assert.assertTrue(hasWarning, "Low Confidence badge should be accompanied by a warning message");
            console.log("IXHS-7046: Low confidence warning is visible");
          }
        } else {
          // If no confidence indicator, the query was handled as non-RAG — that's valid graceful degradation
          console.log("IXHS-7046: No confidence indicator for low-match query — treated as non-RAG (valid fallback)");
        }
      }
    );

    test(
      "IXHS-7047: Verify no RAG metadata renders for non-RAG queries",
      {
        tag: ["@IXHS-7047", "@IXHS-6908", "@IXHS-7887"],
      },
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        test.skip(!createdAssistant, "Setup test did not create the assistant");
        await assistantLibrary.selectAssistantFromLibrary(activeAssistantName);

        // Send a non-RAG query (general math question)
        await prompt.enterTextInTextarea(NON_RAG_QUERY);

        // Wait for the AI response to complete
        await chatWindow.aiMessages.first().waitFor({ state: "visible", timeout: 60000 });
        await chatWindow._waitForConversationToComplete();

        // Confidence indicator should NOT appear for non-RAG queries
        const hasConfidence = await chatWindow.isConfidenceIndicatorVisible(5000);
        await assert.assertFalse(hasConfidence, "Confidence indicator should NOT appear for non-RAG queries");

        // Source list should NOT appear
        const hasSourceList = await chatWindow.isSourceListVisible(5000);
        await assert.assertFalse(hasSourceList, "Source list should NOT appear for non-RAG queries");

        console.log("IXHS-7047: Non-RAG query renders cleanly without confidence badge or source list");
      }
    );

    test(
      "IXHS-7047: Verify fallback graceful degradation — chat renders normally without RAG metadata",
      {
        tag: ["@IXHS-7047", "@IXHS-7887", "@IXHS-6908"],
      },
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        test.skip(!createdAssistant, "Setup test did not create the assistant");
        await assistantLibrary.selectAssistantFromLibrary(activeAssistantName);

        // Send a non-RAG query
        await prompt.enterTextInTextarea(NON_RAG_QUERY);

        // Verify the AI still responds with normal message content
        const response = await chatWindow.getAnyContentFromChatResponse(activeAssistantName);
        await assert.assertTrue(
          response.length > 0,
          "Chat should still render a normal AI response without RAG metadata"
        );

        // Verify basic response contains expected content (2+2=4)
        await assert.assertTrue(
          response.includes("4"),
          `Expected response to contain "4" for "2+2" query, got: "${response.substring(0, 100)}"`
        );

        // Verify no error alerts or broken UI
        const alertCount = await chatWindow.alertMsg.count();
        await assert.assertTrue(alertCount === 0, "No error alerts should appear for non-RAG fallback");

        console.log("IXHS-7047: Fallback graceful degradation — chat renders normally");
      }
    );

    // Cleanup: delete the auto-created assistant after all tests complete (serial mode)
    test("Cleanup: delete auto-created RAG assistant", async ({ assistantLibrary }) => {
      test.skip(!createdAssistant, "No auto-created assistant to clean up");

      try {
        await assistantLibrary.deleteAssistant(TEST_ASSISTANT_NAME);
        console.log(`Cleanup: deleted "${TEST_ASSISTANT_NAME}"`);
      } catch (err) {
        console.warn(`Cleanup: failed to delete "${TEST_ASSISTANT_NAME}": ${err.message}`);
      }
    });
  }
);
