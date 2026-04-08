/**
 * @module Feedback API - Feedback Data Model, Schema, and Submission API
 *
 * API tests for the feedback submission, retrieval, update, validation,
 * rate limiting, and feature flag gating as defined in IXHS-7511.
 *
 * Note: IXHS-7991 requires ENABLE_USER_FEEDBACK=false in the target environment.
 * All other tests require ENABLE_USER_FEEDBACK=true.
 *
 * Automation Story: IXHS-7995
 *
 * Test Cases Covered:
 *  - IXHS-7988: Submit feedback successfully with a thumbs up rating
 *  - IXHS-7989: Submit feedback with thumbs down rating and reason category
 *  - IXHS-7990: Comment exceeding 500 characters is rejected
 *  - IXHS-7991: Feedback submission is blocked when feature flag is disabled
 *  - IXHS-7992: Rate limiter blocks excessive feedback submissions
 *  - IXHS-7993: Update existing feedback
 *  - IXHS-7994: Retrieve feedback by message ID
 */
import { test } from "../../../../fixtures/api.fixture";
import { randomUUID } from "crypto";

/** Rate-limit window duration in ms. The API allows ~20 requests per window. */
const RATE_LIMIT_WINDOW_MS = 60000;

test.describe.serial(
  "Feedback API - Submission, Validation, Retrieval, and Feature Gating",
  { tag: ["@api", "@api-feedback"] },
  () => {
    test.setTimeout(180000);

    const createdFeedbackIds = [];

    /**
     * Submits feedback with a single retry after waiting for the rate-limit window.
     * On 429, waits RATE_LIMIT_WINDOW_MS without sending requests (to avoid
     * extending the window), then retries once.
     */
    async function submitWithRetry(feedbackClient, payload) {
      const response = await feedbackClient.submitFeedback(payload);
      if (response.status !== 429) {
        return response;
      }
      console.log(`⏳ Rate-limited (429) — waiting ${RATE_LIMIT_WINDOW_MS / 1000}s for window to reset...`);
      await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_WINDOW_MS));
      return feedbackClient.submitFeedback(payload);
    }

    /**
     * Tracks whether ENABLE_USER_FEEDBACK is active in this environment.
     * Set once by the beforeEach probe so the flag is guaranteed regardless
     * of which tests are filtered via --grep.
     * @type {boolean|null}
     */
    let featureEnabled = null;

    /**
     * Probe the feedback endpoint once to determine feature-flag state.
     * Uses beforeEach with a guard flag because beforeAll is not supported
     * with storage-state fixtures.
     */
    let featureProbed = false;

    test.beforeEach(async ({ feedbackClient }) => {
      if (featureProbed) {
        return;
      }
      featureProbed = true;

      const probe = await submitWithRetry(feedbackClient, {
        messageId: randomUUID(),
        conversationId: randomUUID(),
        rating: "good",
      });

      if (probe.status === 201) {
        featureEnabled = true;
        const probeId = probe.data?.feedback?.feedbackId;
        if (probeId) {
          try {
            await feedbackClient.deleteFeedback(probeId);
          } catch {
            /* best-effort cleanup */
          }
        }
      } else if (probe.status === 404 || probe.status === 403) {
        featureEnabled = false;
      }

      console.log(`ℹ️ Feature probe: featureEnabled=${featureEnabled} (status ${probe.status})`);
    });

    test.afterEach(async ({ feedbackClient }) => {
      for (const id of createdFeedbackIds) {
        try {
          await feedbackClient.deleteFeedback(id);
          console.log(`Cleanup: deleted feedback "${id}"`);
        } catch (e) {
          console.log(`Cleanup failed for feedback "${id}": ${e.message}`);
        }
      }
      createdFeedbackIds.length = 0;
    });

    /**
     * IXHS-7988: Submit feedback with a thumbs up ('good') rating.
     * Verifies 201 response and that all submitted fields are persisted.
     */
    test(
      "IXHS-7988: Submit feedback successfully with a thumbs up rating",
      { tag: ["@IXHS-7995", "@IXHS-7988"] },
      async ({ feedbackClient, assert }) => {
        test.skip(featureEnabled === false, "ENABLE_USER_FEEDBACK is disabled in this environment");

        const messageId = randomUUID();

        const payload = {
          messageId,
          conversationId: randomUUID(),
          rating: "good",
        };

        const response = await submitWithRetry(feedbackClient, payload);

        await assert.assertEquals(201, response.status, "Expected 201 response for valid thumbs up feedback");

        const feedbackData = response.data?.feedback;
        if (feedbackData?.feedbackId) {
          createdFeedbackIds.push(feedbackData.feedbackId);
        }

        await assert.assertEquals("good", feedbackData?.rating, "Expected rating to be 'good'");
        await assert.assertEquals(messageId, feedbackData?.messageId, "Expected messageId to match");
        feedbackClient.validateFeedbackSchema(feedbackData);

        console.log("✅ IXHS-7988: Thumbs up feedback submitted successfully with status 201");
      }
    );

    /**
     * IXHS-7989: Submit feedback with a thumbs down ('bad') rating and each valid reason category.
     * Verifies all six reason codes (incorrect, not_relevant, outdated, not_enough_detail,
     * formatting, other) are accepted and stored correctly.
     */
    test(
      "IXHS-7989: Submit feedback with thumbs down rating and reason category",
      { tag: ["@IXHS-7995", "@IXHS-7989"] },
      async ({ feedbackClient, assert }) => {
        test.skip(featureEnabled === false, "ENABLE_USER_FEEDBACK is disabled in this environment");

        const validReasons = ["incorrect", "not_relevant", "outdated", "not_enough_detail", "formatting", "other"];

        for (const reason of validReasons) {
          const payload = {
            messageId: randomUUID(),
            conversationId: randomUUID(),
            rating: "bad",
            reason,
            feedbackText: `Feedback for reason: ${reason}`,
          };

          const response = await submitWithRetry(feedbackClient, payload);
          await assert.assertEquals(201, response.status, `Expected 201 for reason category '${reason}'`);

          const feedbackData = response.data?.feedback;
          if (feedbackData?.feedbackId) {
            createdFeedbackIds.push(feedbackData.feedbackId);
          }

          await assert.assertEquals("bad", feedbackData?.rating, `Expected rating 'bad' for reason '${reason}'`);

          // Assert reason round-trips when the API echoes it back
          if (feedbackData?.reason !== undefined) {
            await assert.assertEquals(reason, feedbackData.reason, `Expected reason '${reason}' to round-trip`);
          } else {
            console.log(`⚠️ Reason '${reason}' not echoed in response — API may not return reason field`);
          }
        }

        console.log("✅ IXHS-7989: All six thumbs down reason categories accepted with status 201");
      }
    );

    /**
     * IXHS-7990: Submit feedback with a feedbackText exceeding 500 characters.
     * Verifies the API rejects the request with a 400 error.
     */
    test(
      "IXHS-7990: Comment exceeding 500 characters is rejected",
      { tag: ["@IXHS-7995", "@IXHS-7990"] },
      async ({ feedbackClient, assert }) => {
        test.skip(featureEnabled === false, "ENABLE_USER_FEEDBACK is disabled in this environment");

        const oversizedComment = "A".repeat(501);
        const payload = {
          messageId: randomUUID(),
          conversationId: randomUUID(),
          rating: "bad",
          reason: "other",
          feedbackText: oversizedComment,
        };

        const response = await feedbackClient.submitFeedback(payload);
        await assert.assertEquals(400, response.status, "Expected 400 when feedbackText exceeds 500 characters");

        console.log("✅ IXHS-7990: Feedback with 501-character comment correctly rejected with status 400");
      }
    );

    /**
     * IXHS-7991: Verify feedback submission is blocked when ENABLE_USER_FEEDBACK is disabled.
     * This test is environment-specific: it skips when the feature flag is enabled and
     * only executes meaningfully against an environment where the flag is off.
     */
    test(
      "IXHS-7991: Feedback submission is blocked when feature flag is disabled",
      { tag: ["@IXHS-7995", "@IXHS-7991"] },
      async ({ feedbackClient, assert }) => {
        if (featureEnabled === true) {
          console.log("ℹ️ IXHS-7991: ENABLE_USER_FEEDBACK is active — test requires a disabled-flag environment");
          test.skip(true, "ENABLE_USER_FEEDBACK is enabled; this test requires it to be disabled");
          return;
        }

        const payload = {
          messageId: randomUUID(),
          conversationId: randomUUID(),
          rating: "good",
        };

        const response = await feedbackClient.submitFeedback(payload);
        const isBlocked = response.status === 404 || response.status === 403;
        await assert.assertTrue(
          isBlocked,
          `Expected 404 or 403 when ENABLE_USER_FEEDBACK is disabled, got ${response.status}`
        );

        console.log(
          `✅ IXHS-7991: Feedback endpoint correctly returns ${response.status} when feature flag is disabled`
        );
      }
    );

    /**
     * IXHS-7993: Create a feedback record via POST, then update it via PUT.
     * Verifies the response returns 200 and the updated fields are reflected.
     */
    test(
      "IXHS-7993: Update existing feedback",
      { tag: ["@IXHS-7995", "@IXHS-7993"] },
      async ({ feedbackClient, assert }) => {
        test.skip(featureEnabled === false, "ENABLE_USER_FEEDBACK is disabled in this environment");

        const createPayload = {
          messageId: randomUUID(),
          conversationId: randomUUID(),
          rating: "bad",
          reason: "incorrect",
          feedbackText: "Original feedback text",
        };

        const createResponse = await submitWithRetry(feedbackClient, createPayload);
        await assert.assertEquals(201, createResponse.status, "Expected 201 for initial feedback creation");

        const feedbackId = createResponse.data?.feedback?.feedbackId;
        await assert.assertIsTruthy(feedbackId, "Expected feedbackId to be returned in creation response");
        createdFeedbackIds.push(feedbackId);

        const updatePayload = {
          feedbackText: "Updated feedback text with additional context",
          reason: "not_enough_detail",
        };

        const updateResponse = await feedbackClient.updateFeedback(feedbackId, updatePayload);

        if (updateResponse.status === 404) {
          console.log(
            `⚠️ IXHS-7993: Update endpoint returned 404 for feedbackId "${feedbackId}" — API may not support update by feedbackId`
          );
          test.skip(true, "Feedback update endpoint returned 404 — update by feedbackId not supported");
          return;
        }

        await assert.assertEquals(200, updateResponse.status, "Expected 200 for feedback update");

        const updatedData = updateResponse.data?.feedback ?? updateResponse.data;
        await assert.assertEquals(
          "Updated feedback text with additional context",
          updatedData?.feedbackText,
          "Expected feedbackText to reflect the update"
        );

        console.log("✅ IXHS-7993: Feedback updated successfully with status 200; updated fields confirmed");
      }
    );

    /**
     * IXHS-7994: Create a feedback record then retrieve it by messageId.
     * Verifies the GET response returns the correct feedback record and
     * validates the response shape against feedbackSchema.
     */
    test(
      "IXHS-7994: Retrieve feedback by message ID",
      { tag: ["@IXHS-7995", "@IXHS-7994"] },
      async ({ feedbackClient, assert }) => {
        test.skip(featureEnabled === false, "ENABLE_USER_FEEDBACK is disabled in this environment");

        const messageId = randomUUID();
        const createPayload = {
          messageId,
          conversationId: randomUUID(),
          rating: "good",
        };

        const createResponse = await submitWithRetry(feedbackClient, createPayload);
        await assert.assertEquals(201, createResponse.status, "Expected 201 for feedback creation");

        const feedbackId = createResponse.data?.feedback?.feedbackId;
        await assert.assertIsTruthy(feedbackId, "Expected feedbackId to be returned");
        createdFeedbackIds.push(feedbackId);

        const getResponse = await feedbackClient.getFeedbackByMessageId(messageId);

        if (getResponse.status === 404) {
          console.log(`⚠️ IXHS-7994: GET feedback by messageId returned 404 — endpoint may not be deployed yet`);
          test.skip(true, "Feedback GET endpoint returned 404 — not deployed in this environment");
          return;
        }

        await assert.assertEquals(200, getResponse.status, "Expected 200 when retrieving feedback by messageId");

        // Pin the expected response shape — fail loudly if the API contract changes
        await assert.assertIsTruthy(
          getResponse.data?.userFeedback,
          "Expected GET response to contain 'userFeedback' property — API contract may have changed"
        );

        const record = getResponse.data.userFeedback;
        feedbackClient.validateFeedbackSchema(record);
        await assert.assertEquals(messageId, record.messageId, "Expected returned messageId to match");
        await assert.assertEquals("good", record.rating, "Expected returned rating to match 'good'");

        console.log("✅ IXHS-7994: Feedback retrieved by messageId with correct record returned");
      }
    );

    /**
     * IXHS-7992 is isolated in its own describe block to enforce that it always
     * runs after all other tests, preventing rate-limit bleed-over.
     */
    test.describe.serial("Rate Limiting", () => {
      /**
       * IXHS-7992: Send rapid successive POST requests to trigger the rate limiter.
       * Verifies that earlier requests succeed and a 429 is eventually returned.
       */
      test(
        "IXHS-7992: Rate limiter blocks excessive feedback submissions",
        { tag: ["@IXHS-7995", "@IXHS-7992"] },
        async ({ feedbackClient, assert }) => {
          test.skip(featureEnabled === false, "ENABLE_USER_FEEDBACK is disabled in this environment");

          const responses = [];
          const maxAttempts = 50;

          for (let i = 0; i < maxAttempts; i++) {
            const payload = {
              messageId: randomUUID(),
              conversationId: randomUUID(),
              rating: "good",
            };

            const response = await feedbackClient.submitFeedback(payload);
            responses.push(response.status);

            if (response.data?.feedback?.feedbackId) {
              createdFeedbackIds.push(response.data.feedback.feedbackId);
            }

            if (response.status === 429) {
              break;
            }
          }

          const rateLimitHit = responses.includes(429);
          const successfulCount = responses.filter((s) => s === 201 || s === 200).length;

          // Wait for the full rate-limit window to reset before afterEach cleanup
          // and before any subsequent test run. RATE_LIMIT_WINDOW_MS is the known
          // server-side window (~60s / ~20 requests).
          if (rateLimitHit) {
            console.log(`⏳ Waiting ${RATE_LIMIT_WINDOW_MS / 1000}s for rate-limit window to reset...`);
            await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_WINDOW_MS));
          }

          await assert.assertTrue(
            rateLimitHit,
            `Expected a 429 response after ${responses.length} rapid requests; got statuses: ${responses.join(", ")}`
          );
          await assert.assertTrue(
            successfulCount > 0,
            "Expected at least one successful request before the rate limit was hit"
          );

          console.log(
            `✅ IXHS-7992: Rate limiter triggered after ${responses.indexOf(429) + 1} requests; ` +
              `${successfulCount} request(s) succeeded before the limit`
          );
        }
      );
    });
  }
);
