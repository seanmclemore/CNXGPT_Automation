/**
 * @module Memory Settings - UI E2E
 *
 * End-to-end tests for the Persistent Memory Settings UI.
 *
 * Feature: IXHS-7379 (Persistent Memory — Lean MVP)
 * Automation Story: IXHS-7429 (branch: story/IXHS-7429-automation_e2e_tests_persistent_memory)
 *
 * Scope lives in the IXHS-7429 requirements. API-level CRUD tests are covered
 * separately in tests/api/cnxgpt/memory/* (linked story IXHS-8296) — this
 * file intentionally exercises the UI layer only.
 *
 * Test Cases Covered:
 *  - IXHS-8781: Verify user can add a new memory fact with category
 *  - IXHS-8780: Verify user can view all stored memory facts
 *  - IXHS-8782: Verify user can edit an existing memory fact inline
 *  - IXHS-8783: Verify user can delete a memory fact with confirmation
 *  - IXHS-8785: Verify empty state when no memories exist
 *  - IXHS-8772: Verify assistant references stored memory facts in a new conversation
 *  - IXHS-8779: Verify Memory tab visible in Settings dialog
 *  - IXHS-8784: Verify delete cancellation does not remove memory
 *  - IXHS-8786: Verify loading spinner is shown while memory data is being fetched
 *  - IXHS-8787: Verify error state shown when API call fails during memory fetch
 *  - IXHS-8788: Verify Memory tab UI strings respond to locale change (localization)
 */
import { test } from "../../../fixtures/base.fixture";

// All test-created memories are prefixed with this string so the beforeEach
// cleanup only wipes facts produced by this suite — critical when the test
// account is shared with manual QA or other automation.
const TEST_FACT_PREFIX = "E2E_MEM_";

test.describe("Memory Settings", { tag: ["@cnxchatRegression", "@feature=memory", "@persistent-memory"] }, () => {
  // Memory IDs created via the UI during a test — cleaned up after each
  // test via the API client bound to the authenticated browser context.
  let memoryIdsToCleanup = [];
  let localeChanged = false;
  // Probed once in the first test; null = unknown, false = not deployed.
  let memoryFeatureDeployed = null;

  test.beforeEach(async ({ loginPage, memoryClient }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");

    // Start each test from a clean slate so empty-state and list-count
    // assertions are deterministic across test runs / prior failures.
    // Only delete facts owned by this suite (TEST_FACT_PREFIX) so the
    // wipe is safe on shared accounts.
    const existing = await memoryClient.listMemories();
    if (Array.isArray(existing.data)) {
      for (const item of existing.data) {
        if (typeof item.fact === "string" && item.fact.startsWith(TEST_FACT_PREFIX)) {
          await memoryClient.deleteMemory(item.memoryId).catch(() => {});
        }
      }
    }
    memoryIdsToCleanup = [];
  });

  test.afterEach(async ({ memoryClient }) => {
    for (const memoryId of memoryIdsToCleanup) {
      await memoryClient.deleteMemory(memoryId).catch(() => {});
    }
    memoryIdsToCleanup = [];
  });

  test.afterEach(async ({ leftSideMenu }) => {
    if (localeChanged) {
      await leftSideMenu.openLanguageSelector();
      await leftSideMenu.selectLanguage("en-US");
      localeChanged = false;
    }
  });

  test(
    "IXHS-8781: Verify user can add a new memory fact with category",
    { tag: ["@IXHS-7429", "@IXHS-8781", "@cnxchatSmoke"] },
    async ({ memorySettings, memoryClient, assert }) => {
      // Feature probe — runs once and caches result for the entire suite.
      if (memoryFeatureDeployed === null) {
        await memorySettings.openSettingsDialog();
        memoryFeatureDeployed = await memorySettings.isMemoryTabVisible();
        await memorySettings.closeSettingsDialog();
      }
      test.skip(!memoryFeatureDeployed, "Memory feature not deployed on this environment");

      const fact = `${TEST_FACT_PREFIX}prefers dark mode ${Date.now()}`;

      await memorySettings.openMemoryTab();
      await memorySettings.addMemory({ fact, category: "preference" });

      // UI shows the new row
      await assert.assertElementVisible(memorySettings.getRowByFact(fact).first());

      // Persisted server-side
      const list = await memoryClient.listMemories();
      const created = list.data.find((m) => m.fact === fact);
      await assert.assertIsTruthy(created, `Expected memory '${fact}' in API list`);
      await assert.assertEquals("preference", created.category, "Category should be 'preference'");
      memoryIdsToCleanup.push(created.memoryId);
      console.log("✅ IXHS-8781: User can add a new memory fact with category");
    }
  );

  test(
    "IXHS-8780: Verify user can view all stored memory facts",
    { tag: ["@IXHS-7429", "@IXHS-8780"] },
    async ({ memorySettings, memoryClient, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      // Seed via API so the view test isn't coupled to add-flow regressions.
      const seeds = [
        { fact: `${TEST_FACT_PREFIX}view identity ${Date.now()}`, category: "identity" },
        { fact: `${TEST_FACT_PREFIX}view context ${Date.now()}`, category: "context" },
        { fact: `${TEST_FACT_PREFIX}view project ${Date.now()}`, category: "project" },
      ];
      for (const s of seeds) {
        const r = await memoryClient.createMemory(s);
        memoryIdsToCleanup.push(r.data.memoryId);
      }

      await memorySettings.openMemoryTab();

      const rowCount = await memorySettings.countRows();
      await assert.assertTrue(
        rowCount >= seeds.length,
        `Expected at least ${seeds.length} rows (including seeded facts), got ${rowCount}`
      );
      for (const s of seeds) {
        await assert.assertElementVisible(memorySettings.getRowByFact(s.fact).first());
      }
      console.log("✅ IXHS-8780: User can view all stored memory facts");
    }
  );

  test(
    "IXHS-8782: Verify user can edit an existing memory fact inline",
    { tag: ["@IXHS-7429", "@IXHS-8782"] },
    async ({ memorySettings, memoryClient, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      const originalFact = `${TEST_FACT_PREFIX}edit original ${Date.now()}`;
      const updatedFact = `${TEST_FACT_PREFIX}edit updated ${Date.now()}`;

      const seeded = await memoryClient.createMemory({ fact: originalFact, category: "context" });
      const memoryId = seeded.data.memoryId;
      memoryIdsToCleanup.push(memoryId);

      await memorySettings.openMemoryTab();
      await memorySettings.editMemory(memoryId, updatedFact);

      // Row now shows the new text and no longer shows the original.
      await assert.assertElementContainsText(memorySettings.getRowById(memoryId), updatedFact);
      await assert.assertElementNotVisible(memorySettings.getRowByFact(originalFact).first(), 3000);

      // Persisted server-side
      const list = await memoryClient.listMemories();
      const updated = list.data.find((m) => m.memoryId === memoryId);
      await assert.assertEquals(updatedFact, updated.fact, "Fact should be updated in API");
      console.log("✅ IXHS-8782: User can edit an existing memory fact inline");
    }
  );

  test(
    "IXHS-8783: Verify user can delete a memory fact with confirmation",
    { tag: ["@IXHS-7429", "@IXHS-8783"] },
    async ({ memorySettings, memoryClient, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      const fact = `${TEST_FACT_PREFIX}delete me ${Date.now()}`;
      const seeded = await memoryClient.createMemory({ fact, category: "preference" });
      const memoryId = seeded.data.memoryId;

      await memorySettings.openMemoryTab();
      await memorySettings.requestDelete(memoryId);
      await memorySettings.confirmDelete(memoryId);

      // UI: row gone
      await assert.assertElementNotVisible(memorySettings.getRowById(memoryId), 5000);

      // API: gone from list
      const list = await memoryClient.listMemories();
      const stillThere = list.data.find((m) => m.memoryId === memoryId);
      await assert.assertFalse(!!stillThere, "Deleted memory should not appear in API list");
      console.log("✅ IXHS-8783: User can delete a memory fact with confirmation");
    }
  );

  test(
    "IXHS-8785: Verify empty state when no memories exist",
    { tag: ["@IXHS-7425", "@IXHS-8785"] },
    async ({ memorySettings, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      // Use a mocked empty API response to keep this deterministic even when
      // non-suite memories exist on shared test accounts.
      await memorySettings.routeMemoryRequest(async (route) => {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        if (request.method() === "GET" && (path === "/api/memory" || path === "/api/memory/")) {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify([]),
          });
        } else {
          await route.continue();
        }
      });

      await memorySettings.openMemoryTab();

      await assert.assertTrue(
        await memorySettings.isEmptyStateVisible(),
        "Empty-state placeholder should be visible when user has no memories"
      );
      await assert.assertElementNotVisible(memorySettings.memoryList, 3000);

      await memorySettings.unrouteMemoryRequest();
      console.log("✅ IXHS-8785: Empty state is visible when user has no memories");
    }
  );

  test(
    "IXHS-8772: Verify assistant references stored memory facts in a new conversation",
    { tag: ["@IXHS-7429", "@IXHS-8772"] },
    async ({ memorySettings, memoryClient, leftSideMenu, prompt, chatWindow, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      const storedName = `MemoryTestUser${Date.now().toString(36)}`;
      const assistantName = "Hello";

      await memorySettings.openMemoryTab();
      await memorySettings.addMemory({
        fact: `${TEST_FACT_PREFIX}the user's name is ${storedName}`,
        category: "identity",
      });
      const list = await memoryClient.listMemories();
      const created = list.data.find((m) => m.fact.includes(storedName));
      await assert.assertIsTruthy(created, "Stored memory should be retrievable via API");
      memoryIdsToCleanup.push(created.memoryId);

      await memorySettings.closeSettingsDialog();

      // Start a fresh conversation. The default assistant (typically
      // "Hello" in seed data) should already be selected, which is enough
      // to enable the send button. Calling header.selectAssistant() here
      // opens the assistant dialog on top of the chat surface and blocks
      // the textarea, so we intentionally skip it.
      await leftSideMenu.startNewConversation();
      await prompt.fillAndClickSend("What is my name?");
      const response = await chatWindow.getAnyContentFromChatResponse(assistantName);

      // Case-insensitive match — models may vary casing (Carmen / CARMEN)
      // but the stored token must appear somewhere in the reply.
      await assert.assertMatchesRegex(
        response,
        new RegExp(storedName, "i"),
        `Assistant response should reference the stored name '${storedName}' (case-insensitive)`
      );
      console.log("✅ IXHS-8772: Assistant references stored memory facts in a new conversation");
    }
  );

  // ─── IXHS-8779 ─────────────────────────────────────────────────────────

  test(
    "IXHS-8779: Verify Memory tab visible in Settings dialog",
    { tag: ["@IXHS-7425", "@IXHS-8779", "@cnxchatSmoke"] },
    async ({ memorySettings, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      await memorySettings.openSettingsDialog();

      await assert.assertTrue(
        await memorySettings.isMemoryTabVisible(),
        "Memory tab trigger should be visible in the Settings dialog"
      );

      await memorySettings.openMemoryTab();
      await assert.assertElementVisible(memorySettings.memoryTabContent);
      console.log("✅ IXHS-8779: Memory tab is visible in Settings dialog");
    }
  );

  // ─── IXHS-8784 ─────────────────────────────────────────────────────────

  test(
    "IXHS-8784: Verify delete cancellation does not remove memory",
    { tag: ["@IXHS-7425", "@IXHS-8784"] },
    async ({ memorySettings, memoryClient, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      const fact = `${TEST_FACT_PREFIX}cancel delete ${Date.now()}`;
      const seeded = await memoryClient.createMemory({ fact, category: "context" });
      const memoryId = seeded.data.memoryId;
      memoryIdsToCleanup.push(memoryId);

      await memorySettings.openMemoryTab();
      await memorySettings.requestDelete(memoryId);
      await memorySettings.cancelDelete(memoryId);

      // UI: row is still present after cancellation
      await assert.assertElementVisible(memorySettings.getRowById(memoryId));

      // API: memory still exists
      const list = await memoryClient.listMemories();
      const stillThere = list.data.find((m) => m.memoryId === memoryId);
      await assert.assertIsTruthy(stillThere, "Memory should still exist after cancel");
      console.log("✅ IXHS-8784: Delete cancellation does not remove memory");
    }
  );

  // ─── IXHS-8786 ─────────────────────────────────────────────────────────

  test(
    "IXHS-8786: Verify loading spinner is shown while memory data is being fetched",
    { tag: ["@IXHS-7425", "@IXHS-8786"] },
    async ({ memorySettings, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      // Intercept GET /api/memory and delay the response long enough for the
      // loading indicator to be captured before the data resolves.
      let resolveRequest;
      await memorySettings.routeMemoryRequest(async (route) => {
        if (route.request().method() === "GET") {
          await new Promise((res) => {
            resolveRequest = res;
          });
          await route.continue();
        } else {
          await route.continue();
        }
      });

      // Open the Settings dialog (does not yet trigger the memory fetch).
      await memorySettings.openSettingsDialog();

      // Click the Memory tab — this kicks off the GET /api/memory request,
      // which our intercept is holding. clickMemoryTab() does not wait for
      // the loading spinner to disappear, so the loading state is observable.
      await memorySettings.clickMemoryTab();

      try {
        // Loading indicator should be visible while the request is blocked.
        await assert.assertElementVisible(memorySettings.loadingIndicator, 8000);
      } finally {
        // Always release the blocked request even if the assertion above fails,
        // so the route handler doesn't hang. unrouteMemoryRequest() stays outside
        // the finally — calling unroute() while route.continue() is still pending
        // causes Playwright to auto-handle the intercepted request, racing with the
        // handler's own route.continue() and throwing "Route is already handled!".
        resolveRequest?.();
      }

      // Loading indicator should eventually disappear once data resolves.
      await assert.assertElementNotVisible(memorySettings.loadingIndicator, 15000);
      await memorySettings.unrouteMemoryRequest();
      console.log("✅ IXHS-8786: Loading spinner is shown while memory data is being fetched");
    }
  );

  // ─── IXHS-8787 ─────────────────────────────────────────────────────────

  test(
    "IXHS-8787: Verify error state shown when API call fails during memory fetch",
    { tag: ["@IXHS-7425", "@IXHS-8787"] },
    async ({ memorySettings, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      // Intercept GET /api/memory and return a server-error response so the
      // Memory tab enters its error state.
      await memorySettings.routeMemoryRequest(async (route) => {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        if (request.method() === "GET" && (path === "/api/memory" || path === "/api/memory/")) {
          await route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({ error: "Internal Server Error" }),
          });
        } else {
          await route.continue();
        }
      });

      await memorySettings.openMemoryTab();

      await assert.assertTrue(
        await memorySettings.isErrorStateVisible(),
        "Error state should be visible when the memory fetch API fails"
      );

      await memorySettings.unrouteMemoryRequest();
      console.log("✅ IXHS-8787: Error state is shown when API call fails during memory fetch");
    }
  );

  // ─── IXHS-8788 ─────────────────────────────────────────────────────────

  test(
    "IXHS-8788: Verify Memory tab UI strings respond to locale change (localization)",
    { tag: ["@IXHS-7425", "@IXHS-8788"] },
    async ({ memorySettings, leftSideMenu, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      // Open the Memory tab in the default locale and capture the tab label text.
      await memorySettings.openSettingsDialog();
      await assert.assertElementVisible(memorySettings.memoryTabTrigger);
      const defaultLabel = await memorySettings.getMemoryTabLabel();

      // Switch to French (a supported non-English locale) via the language
      // selector in the left sidebar profile menu.
      await memorySettings.closeSettingsDialog();
      await leftSideMenu.openLanguageSelector();
      await leftSideMenu.selectLanguage("fr-FR");
      localeChanged = true;

      // Re-open Settings and verify the tab label has changed — confirming
      // that the tab trigger uses a localization key, not hardcoded English.
      await memorySettings.openSettingsDialog();
      await assert.assertElementVisible(memorySettings.memoryTabTrigger);
      const frenchLabel = await memorySettings.getMemoryTabLabel();

      await assert.assertFalse(
        defaultLabel === frenchLabel,
        `Memory tab label should change when locale switches (default: "${defaultLabel}", fr: "${frenchLabel}")`
      );
      console.log("✅ IXHS-8788: Memory tab UI strings respond to locale change");
    }
  );
});
