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
    // Cap the cleanup fetch — page.request inherits the global 150 s test
    // timeout if no timeout is specified, hanging the entire beforeEach when
    // the remote env is slow. If it fails we just skip cleanup for this run.
    const existing = await memoryClient.listMemories({ timeout: 10000 }).catch((err) => {
      console.warn("[beforeEach] listMemories timed out or failed, skipping cleanup:", err.message);
      return { data: [] };
    });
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
      // Use a JS-level XHR+fetch interceptor instead of page.route() — page.route()
      // can hang on remote envs when the browser has in-flight CDP-intercepted
      // requests at registration time. page.evaluate() never blocks.
      await memorySettings.mockMemoryEmptyResponse();
      await memorySettings.openMemoryTab();

      try {
        await assert.assertTrue(
          await memorySettings.isEmptyStateVisible(),
          "Empty-state placeholder should be visible when user has no memories"
        );
        await assert.assertElementNotVisible(memorySettings.memoryList, 3000);
      } finally {
        await memorySettings.unmockMemoryEmptyResponse();
      }
      console.log("✅ IXHS-8785: Empty state is visible when user has no memories");
    }
  );

  test(
    "IXHS-8772: Verify assistant references stored memory facts in a new conversation",
    {
      tag: ["@IXHS-7429", "@IXHS-8772"],
      annotation: [
        {
          type: "flaky",
          description:
            "LLM response is nondeterministic — the stored name may not appear verbatim even when memory injection is working",
        },
      ],
    },
    async ({ memorySettings, memoryClient, leftSideMenu, prompt, chatWindow, assert }) => {
      test.setTimeout(180_000);
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      const storedName = `MemoryTestUser${Date.now().toString(36)}`;
      const assistantName = "Hello";
      console.log("[8772] storedName:", storedName);

      await memorySettings.openMemoryTab();
      await memorySettings.addMemory({
        fact: `${TEST_FACT_PREFIX}the user's name is ${storedName}`,
        category: "identity",
      });
      const list = await memoryClient.listMemories({ timeout: 10000 }).catch((e) => {
        console.warn("[8772] listMemories failed:", e.message);
        return { data: [] };
      });
      const created = list.data.find((m) => m.fact.includes(storedName));
      console.log("[8772] memory seeded — found:", !!created);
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
      console.log("[8772] message sent, waiting for response...");
      // First call: may return early with just "Thinking..." on reasoning-phase models.
      await chatWindow.getAnyContentFromChatResponse(assistantName);
      // Wait for the second response bubble (the actual answer after thinking),
      // then re-read all messages so the combined text includes the injected name.
      await chatWindow.waitForNthResponseComplete(1, 90000).catch((e) => {
        console.warn("[8772] waitForNthResponseComplete timed out:", e.message);
      });
      const response = await chatWindow.getAnyContentFromChatResponse(assistantName);
      console.log("[8772] response:", JSON.stringify(response?.slice(0, 200)));
      console.log("[8772] storedName in response:", new RegExp(storedName, "i").test(response ?? ""));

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
      // Use a JS-level XHR+fetch interceptor instead of page.route() — page.route()
      // can hang on remote envs when the browser has in-flight CDP-intercepted
      // requests at registration time. page.evaluate() never blocks.
      // The interceptor holds GET /api/memory until releaseMockedMemoryResponse().
      await memorySettings.mockMemoryDelayedResponse();

      // Open the Settings dialog (does not yet trigger the memory fetch).
      await memorySettings.openSettingsDialog();

      // Click the Memory tab — this kicks off the GET /api/memory request,
      // which our interceptor is holding. clickMemoryTab() does not wait for
      // the loading spinner to disappear, so the loading state is observable.
      await memorySettings.clickMemoryTab();

      try {
        // Loading indicator should be visible while the request is blocked.
        await assert.assertElementVisible(memorySettings.loadingIndicator, 8000);
        // Release the held response so the data fetch can complete.
        await memorySettings.releaseMockedMemoryResponse();
        // Loading indicator should disappear once data resolves.
        await assert.assertElementNotVisible(memorySettings.loadingIndicator, 15000);
      } finally {
        // Release any still-pending requests before removing the mock to prevent
        // React Query retries from leaking intercepted requests into subsequent tests.
        // No-op on success (already released in the try block); safe to call twice.
        await memorySettings.releaseMockedMemoryResponse();
        await memorySettings.unmockMemoryDelayedResponse();
      }
      console.log("✅ IXHS-8786: Loading spinner is shown while memory data is being fetched");
    }
  );

  // ─── IXHS-8787 ─────────────────────────────────────────────────────────

  test(
    "IXHS-8787: Verify error toast and error state shown when API call fails during memory fetch",
    { tag: ["@IXHS-7425", "@IXHS-8787"] },
    async ({ memorySettings, assert }) => {
      test.skip(memoryFeatureDeployed === false, "Memory feature not deployed on this environment");
      // Intercept every GET /api/memory (including React Query retries) and
      // return a server error so the Memory tab enters its error state and
      // fires the error toast.
      // Use a JS-level fetch interceptor instead of page.route() — page.route()
      // hangs on remote envs when the browser has in-flight CDP-intercepted
      // requests at registration time. page.evaluate() never blocks.
      console.log("[8787] injecting fetch mock");
      await memorySettings.mockMemoryLoadError();
      console.log("[8787] fetch mock active, opening settings dialog");

      // Open the dialog and click the Memory tab without waiting for the
      // loading state to resolve. openMemoryTab() waits up to 15 s for the
      // loading indicator to hide — React Query exhausts retries at ~7 s and
      // fires the toast then (3 s window). Using clickMemoryTab() instead lets
      // us start polling for the toast immediately, well before it dismisses.
      await memorySettings.openSettingsDialog();
      await memorySettings.clickMemoryTab();

      // Give React Query one retry cycle before reading mock stats
      await memorySettings.page.waitForTimeout(2000);
      const mockStats = await memorySettings.page.evaluate(() => ({
        installed: typeof window.__origXhrOpen === "function",
        xhrCalls: window.__xhrMockCallCount || 0,
        xhrBlocked: window.__xhrMockBlockCount || 0,
        fetchCalls: window.__fetchMockCallCount || 0,
        seenPaths: window.__mockSeenPaths || [],
      }));
      console.log("[8787] mock stats after tab click:", JSON.stringify(mockStats));

      try {
        // Run both checks in parallel — the toast (3 s window) and the error
        // state (persistent) can be polled concurrently. 12 s covers React
        // Query's ~7 s retry period plus the brief delay before useEffect fires.
        console.log("[8787] starting assertions");
        const [toastVisible, errorStateVisible] = await Promise.all([
          memorySettings.isLoadErrorToastVisible(12000),
          memorySettings.isErrorStateVisible(),
        ]);
        console.log("[8787] toastVisible:", toastVisible, "errorStateVisible:", errorStateVisible);

        await assert.assertTrue(
          toastVisible,
          'Error toast "Could not load memories. Please try again." should appear when the memory fetch API fails'
        );
        await assert.assertTrue(
          errorStateVisible,
          "Inline error state should be visible when the memory fetch API fails"
        );
      } finally {
        await memorySettings.unmockMemoryLoadError();
      }
      console.log("✅ IXHS-8787: Error toast and error state are shown when API call fails during memory fetch");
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

      // Re-open Settings and read the Memory tab label in French.
      // Use getMemoryTabLabelByIndex() instead of getMemoryTabLabel() because
      // /memory/i does not match translated labels (e.g. French "Mémoire").
      // Memory is the 3rd tab (index 2): General, Speech, Memory.
      await memorySettings.openSettingsDialog();
      const frenchLabel = await memorySettings.getMemoryTabLabelByIndex(2);

      await assert.assertFalse(
        defaultLabel === frenchLabel,
        `Memory tab label should change when locale switches (default: "${defaultLabel}", fr: "${frenchLabel}")`
      );
      console.log("✅ IXHS-8788: Memory tab UI strings respond to locale change");
    }
  );
});
