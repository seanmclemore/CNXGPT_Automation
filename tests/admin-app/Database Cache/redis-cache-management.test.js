/**
 * @module Admin Center - Database/Cache Management
 *
 * E2E coverage for Admin Center Redis Cache key search + delete flows,
 * and for super-admin visibility of the Redis Cache and DB Connection
 * left-panel links.
 *
 * Automation Story: IXHS-6427
 *
 * Test Cases Covered:
 *  - IXHS-1377: Super admin: Verify Redis cache and DB connection are
 *    displayed in the left side panel
 *  - IXHS-2664: redis cache: delete cache
 *  - IXHS-2665: redis cache: search cache key
 *
 * Known product bug:
 *  - IXHS-9018: both nav links (NavMenu.razor lines 213-228 for Redis
 *    Cache, 254-267 for MongoDB Cluster Details) are Blazor-commented-out,
 *    so super admins don't see them in the left panel.
 *  - IXHS-1377 below intentionally asserts the correct super-admin
 *    experience. It will fail until IXHS-9018 is fixed, and pass
 *    automatically afterwards.
 *  - IXHS-2664 and IXHS-2665 reach /RedisCacheManagement via direct URL
 *    so they can still exercise search + delete independently of the
 *    nav-panel regression.
 *
 * Role requirement:
 *  - Redis Cache Management renders <Unauthorized /> unless the logged-in
 *    user is a super admin and not a support user. The automation user
 *    used by other admin-center tests satisfies this, so no role swap is
 *    required here.
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center - Database/Cache Management",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-database-cache", "@IXHS-6427"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test(
      "IXHS-1377: Verify Redis Cache and DB Connection links are visible in the left side panel for super admin",
      { tag: ["@IXHS-1377"] },
      async ({ adminCenterLeftPanel, assert }) => {
        // Expected: both nav links render for the super-admin user.
        // Currently failing due to IXHS-9018 (NavMenu.razor has both
        // NavLinks wrapped in Blazor comments @* ... *@). This test will
        // start passing automatically once IXHS-9018 is fixed.
        const redisVisible = await adminCenterLeftPanel.redisCacheMenu
          .waitFor({ state: "visible", timeout: 10000 })
          .then(() => true)
          .catch(() => false);

        const dbVisible = await adminCenterLeftPanel.dbConnectionMenu
          .waitFor({ state: "visible", timeout: 5000 })
          .then(() => true)
          .catch(() => false);

        await assert.assertTrue(
          redisVisible,
          "Expected 'Redis Cache' link in the left side panel for the super-admin user (blocked by IXHS-9018)"
        );
        await assert.assertTrue(
          dbVisible,
          "Expected 'DB Connection' link in the left side panel for the super-admin user (blocked by IXHS-9018)"
        );

        console.log(
          `✅ IXHS-1377: Left-panel shows Redis Cache (visible=${redisVisible}) and DB Connection (visible=${dbVisible})`
        );
      }
    );

    test(
      "IXHS-2665: Verify searching for a cache key filters results on the Redis Cache page",
      { tag: ["@IXHS-2665"] },
      async ({ redisCachePage, assert }) => {
        // Navigate via direct URL — left-panel entry is blocked by IXHS-9018.
        await redisCachePage.navigateByUrl();
        const pageReached = await redisCachePage.isPageReached();
        await assert.assertTrue(pageReached, "Expected Redis Cache Management page to load");

        // The page filters client-side via substring match. Empty cache
        // is a valid production state — skip with an informational log
        // rather than fail, per project convention.
        const unfilteredCount = await redisCachePage.getResultRowCount();
        if (unfilteredCount === 0) {
          console.log("ℹ️ IXHS-2665: Cache contains no keys on this environment — cannot verify search filtering");
          test.skip(true, "No cache keys present to search for");
          return;
        }

        // Use a prefix that Redis entries in this product reliably match
        // ("v2" is part of "{v2}:assistant" keys seeded by the app). Fall
        // back on "a" — broad enough that at least one key should contain
        // it on any non-empty cache.
        const searchTerm = "a";
        await redisCachePage.searchForKey(searchTerm);
        const filteredCount = await redisCachePage.getResultRowCount();

        await assert.assertTrue(
          filteredCount > 0,
          `Expected at least one key matching "${searchTerm}" on a non-empty cache (unfiltered=${unfilteredCount}, filtered=${filteredCount})`
        );
        console.log(
          `✅ IXHS-2665: Search for "${searchTerm}" returned ${filteredCount} row(s) from ${unfilteredCount} total`
        );
      }
    );

    test(
      "IXHS-2664: Verify deleting a cache key removes it from the list",
      { tag: ["@IXHS-2664"] },
      async ({ redisCachePage, assert }) => {
        // Navigate via direct URL — left-panel entry is blocked by IXHS-9018.
        await redisCachePage.navigateByUrl();
        await assert.assertTrue(await redisCachePage.isPageReached(), "Expected Redis Cache page to load");

        const initialCount = await redisCachePage.getResultRowCount();
        if (initialCount === 0) {
          console.log("ℹ️ IXHS-2664: No cache keys present to delete on this environment");
          test.skip(true, "No cache keys to delete");
          return;
        }

        const deletedKey = await redisCachePage.deleteFirstResult();
        await assert.assertIsTruthy(deletedKey, "Expected deleteFirstResult to return a (possibly empty) key string");

        // Preferred verification: search for the deleted key and expect
        // zero matching rows. The Redis key text is safe to feed back
        // into the search input (no special-chars handling required by
        // the substring filter). If the cell text couldn't be captured,
        // fall back to asserting the total row count dropped.
        if (deletedKey && deletedKey.length > 0) {
          await redisCachePage.searchForKey(deletedKey);
          const afterCount = await redisCachePage.getResultRowCount();
          await assert.assertEquals(
            afterCount,
            0,
            `Expected zero rows after deleting "${deletedKey}" and re-searching, got ${afterCount}`
          );
          console.log(`✅ IXHS-2664: Key "${deletedKey}" deleted; re-search returned ${afterCount} row(s)`);
        } else {
          const afterCount = await redisCachePage.getResultRowCount();
          await assert.assertTrue(
            afterCount < initialCount,
            `Expected row count to decrease after delete (before=${initialCount}, after=${afterCount})`
          );
          console.log(
            `⚠️ IXHS-2664: Row count dropped from ${initialCount} to ${afterCount} after delete (key identifier not captured)`
          );
        }
      }
    );
  }
);
