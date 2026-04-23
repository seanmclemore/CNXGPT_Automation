/**
 * @module Assistants API - Guardrail Moderation
 *
 * This module verifies the guardrail moderation feature at the API level:
 * creating and updating assistants with guardRailEnabled / guardRailEnabledOffReason fields.
 *
 * Test Cases Covered:
 *  - IXHS-7735: Create assistant with guardrail ON (default) and verify defaults in response
 *  - IXHS-7736: Create assistant with guardRailEnabled=false and valid justification → 201
 *  - IXHS-7737: Create assistant with guardRailEnabled=false and missing justification → 400
 *  - IXHS-7738: Create assistant with guardRailEnabled=false and short justification (<10 chars) → 400
 *  - IXHS-7739: PATCH assistant to disable guardrail with valid justification → 200
 *  - IXHS-7740: PATCH assistant to disable guardrail without justification → 400
 *  - IXHS-7741: GET assistant returns guardRailEnabled and guardRailEnabledOffReason fields
 */
import { test } from "../../../../fixtures/api.fixture";

const VALID_JUSTIFICATION = "Automation test - guardrail moderation disabled for validation testing purposes";
const SHORT_JUSTIFICATION = "short";

test.describe(
  "Assistants API - Guardrail Moderation",
  { tag: ["@api-local", "@api-assistants", "@guardrail-moderation", "@IXHS-7001"] },
  () => {
    const assistantIds = [];

    test.afterEach(async ({ assistantClient }) => {
      for (const id of assistantIds) {
        try {
          const deleteResponse = await assistantClient.deleteAssistant(id);
          console.log(`Cleanup: deleted assistant ${id}, status: ${deleteResponse.status}`);
        } catch (e) {
          console.log(`Cleanup: could not delete assistant "${id}": ${e.message}`);
        }
      }
      assistantIds.length = 0;
    });

    test(
      "IXHS-7735: Create assistant with guardrail ON (default) and verify defaults",
      {
        tag: ["@IXHS-7735", "@IXHS-7001"],
      },
      async ({ assistantClient, assert }) => {
        const assistantData = {
          name: `api-guardrail-default-${Date.now()}`,
          description: "Guardrail default test",
          instructions: "Test instructions",
          model: "gpt-5.4",
        };

        const response = await assistantClient.createAssistant(assistantData);
        await assert.assertEquals(201, response.status, "Expected 201 when creating assistant with default guardrail");

        assistantIds.push(response.data.id);

        // guardRailEnabled should default to true
        await assert.assertTrue(response.data.guardRailEnabled, "guardRailEnabled should default to true");
        // guardRailEnabledOffReason should be null or absent
        await assert.assertFalse(
          !!response.data.guardRailEnabledOffReason,
          "guardRailEnabledOffReason should be falsy"
        );

        console.log(`✅ Created assistant with guardrail ON (default), id: ${response.data.id}`);
      }
    );

    test(
      "IXHS-7736: Create assistant with guardRailEnabled=false and valid justification",
      {
        tag: ["@IXHS-7736", "@IXHS-7001"],
      },
      async ({ assistantClient, assert }) => {
        const assistantData = {
          name: `api-guardrail-off-${Date.now()}`,
          description: "Guardrail disabled test",
          instructions: "Test instructions",
          model: "gpt-5.4",
        };

        // The createAssistant method in the client doesn't pass guardRailEnabled,
        // so we need to make a direct request
        const payload = {
          ...assistantData,
          tools: ["searchonline", { type: "code_interpreter" }, { type: "file_search" }],
          endpoint: "assistants",
          metadata: {
            category: "CX",
            management: {
              sharedWith: "Private",
              owners: [],
              teams: [],
            },
          },
          guardRailEnabled: false,
          guardRailEnabledOffReason: VALID_JUSTIFICATION,
        };

        const response = await assistantClient.makeRequest("post", "/api/assistants/v2", payload);
        await assert.assertEquals(201, response.status, "Expected 201 when creating assistant with guardrail OFF");

        assistantIds.push(response.data.id);

        await assert.assertFalse(response.data.guardRailEnabled, "guardRailEnabled should be false");
        await assert.assertEquals(
          VALID_JUSTIFICATION,
          response.data.guardRailEnabledOffReason,
          "guardRailEnabledOffReason should match justification"
        );

        console.log(`✅ Created assistant with guardrail OFF, id: ${response.data.id}`);
      }
    );

    test(
      "IXHS-7737: Create assistant with guardRailEnabled=false and missing justification returns 400",
      {
        tag: ["@IXHS-7737", "@IXHS-7001"],
      },
      async ({ assistantClient, assert }) => {
        const payload = {
          name: `api-guardrail-no-reason-${Date.now()}`,
          description: "Guardrail missing reason test",
          instructions: "Test instructions",
          model: "gpt-5.4",
          tools: ["searchonline", { type: "code_interpreter" }, { type: "file_search" }],
          endpoint: "assistants",
          metadata: {
            category: "CX",
            management: {
              sharedWith: "Private",
              owners: [],
              teams: [],
            },
          },
          guardRailEnabled: false,
        };

        const response = await assistantClient.makeRequest("post", "/api/assistants/v2", payload);
        await assert.assertEquals(
          400,
          response.status,
          "Expected 400 when creating with guardRailEnabled=false and no justification"
        );

        console.log(`✅ Correctly rejected create with guardRailEnabled=false and no justification (400)`);
      }
    );

    test(
      "IXHS-7738: Create assistant with guardRailEnabled=false and short justification returns 400",
      {
        tag: ["@IXHS-7738", "@IXHS-7001"],
      },
      async ({ assistantClient, assert }) => {
        const payload = {
          name: `api-guardrail-short-reason-${Date.now()}`,
          description: "Guardrail short reason test",
          instructions: "Test instructions",
          model: "gpt-5.4",
          tools: ["searchonline", { type: "code_interpreter" }, { type: "file_search" }],
          endpoint: "assistants",
          metadata: {
            category: "CX",
            management: {
              sharedWith: "Private",
              owners: [],
              teams: [],
            },
          },
          guardRailEnabled: false,
          guardRailEnabledOffReason: SHORT_JUSTIFICATION,
        };

        const response = await assistantClient.makeRequest("post", "/api/assistants/v2", payload);
        await assert.assertEquals(
          400,
          response.status,
          "Expected 400 when creating with short justification (<10 chars)"
        );

        console.log(`✅ Correctly rejected create with guardRailEnabled=false and short justification (400)`);
      }
    );

    test(
      "IXHS-7739: PATCH assistant to disable guardrail with valid justification",
      {
        tag: ["@IXHS-7739", "@IXHS-7001"],
      },
      async ({ assistantClient, assert }) => {
        // First, create an assistant with guardrail ON (default)
        const assistantData = {
          name: `api-guardrail-patch-${Date.now()}`,
          description: "Guardrail PATCH test",
          instructions: "Test instructions",
          model: "gpt-5.4",
        };

        const createResponse = await assistantClient.createAssistant(assistantData);
        await assert.assertEquals(201, createResponse.status, "Expected 201 when creating assistant");

        const assistantId = createResponse.data.id;
        assistantIds.push(assistantId);

        // PATCH to disable guardrail
        const patchResponse = await assistantClient.updateAssistant(assistantId, {
          guardRailEnabled: false,
          guardRailEnabledOffReason: VALID_JUSTIFICATION,
        });
        await assert.assertEquals(
          200,
          patchResponse.status,
          "Expected 200 when PATCH disabling guardrail with valid justification"
        );

        console.log(`✅ PATCH to disable guardrail succeeded for assistant ${assistantId}`);
      }
    );

    test(
      "IXHS-7740: PATCH assistant to disable guardrail without justification returns 400",
      {
        tag: ["@IXHS-7740", "@IXHS-7001"],
      },
      async ({ assistantClient, assert }) => {
        // First, create an assistant with guardrail ON (default)
        const assistantData = {
          name: `api-guardrail-patch-nojust-${Date.now()}`,
          description: "Guardrail PATCH no justification test",
          instructions: "Test instructions",
          model: "gpt-5.4",
        };

        const createResponse = await assistantClient.createAssistant(assistantData);
        await assert.assertEquals(201, createResponse.status, "Expected 201 when creating assistant");

        const assistantId = createResponse.data.id;
        assistantIds.push(assistantId);

        // PATCH to disable guardrail without justification
        const patchResponse = await assistantClient.updateAssistant(assistantId, {
          guardRailEnabled: false,
        });
        await assert.assertEquals(
          400,
          patchResponse.status,
          "Expected 400 when PATCH disabling guardrail without justification"
        );

        console.log(`✅ Correctly rejected PATCH with guardRailEnabled=false and no justification (400)`);
      }
    );

    test(
      "IXHS-7741: GET assistant returns guardRailEnabled and guardRailEnabledOffReason",
      {
        tag: ["@IXHS-7741", "@IXHS-7001"],
      },
      async ({ assistantClient, assert }) => {
        // Create an assistant with guardrail OFF
        const payload = {
          name: `api-guardrail-get-${Date.now()}`,
          description: "Guardrail GET test",
          instructions: "Test instructions",
          model: "gpt-5.4",
          tools: ["searchonline", { type: "code_interpreter" }, { type: "file_search" }],
          endpoint: "assistants",
          metadata: {
            category: "CX",
            management: {
              sharedWith: "Private",
              owners: [],
              teams: [],
            },
          },
          guardRailEnabled: false,
          guardRailEnabledOffReason: VALID_JUSTIFICATION,
        };

        const createResponse = await assistantClient.makeRequest("post", "/api/assistants/v2", payload);
        await assert.assertEquals(
          201,
          createResponse.status,
          "Expected 201 when creating assistant with guardrail OFF"
        );

        const assistantId = createResponse.data.id;
        assistantIds.push(assistantId);

        // GET the assistant and verify guardrail fields
        const getResponse = await assistantClient.getAssistant(assistantId);
        await assert.assertEquals(200, getResponse.status, "Expected 200 when GET assistant");
        await assert.assertFalse(getResponse.data.guardRailEnabled, "guardRailEnabled should be false");
        await assert.assertEquals(
          VALID_JUSTIFICATION,
          getResponse.data.guardRailEnabledOffReason,
          "guardRailEnabledOffReason should match justification"
        );

        console.log(`✅ GET assistant returns guardrail fields correctly for ${assistantId}`);
      }
    );
  }
);
