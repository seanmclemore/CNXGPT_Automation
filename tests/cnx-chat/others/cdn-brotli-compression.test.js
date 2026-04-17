/**
 * @module CNXChat - CDN Brotli Compression
 *
 * Verifies that static assets served through the CDN carry the
 * content-encoding: br (Brotli) response header, confirming compression
 * is enabled at the Azure Front Door / reverse proxy layer.
 *
 * Automation Story: IXHS-6585
 *
 * Test Cases Covered:
 *  - IXHS-2642: verify response headers for assets contain content-encoding: br (Brotli compression)
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("CNXChat - CDN Brotli Compression", { tag: ["@cnxchatRegression", "@feature=general"] }, () => {
  test(
    "IXHS-2642: verify response headers for assets contain content-encoding: br (Brotli compression)",
    { tag: ["@IXHS-6585"] },
    async ({ page, baseURL, assert }) => {
      if (!baseURL) {
        console.log("ℹ️ IXHS-2642: baseURL not set — skipping");
        test.skip(true, "baseURL env variable is not set.");
        return;
      }

      // Collect all response headers BEFORE navigating to ensure no responses are missed.
      // Brotli (br) encoding is applied by the CDN / reverse proxy to static assets
      // such as JS bundles, CSS files, and web fonts.
      const brotliAssets = [];

      page.on("response", (response) => {
        const encoding = response.headers()["content-encoding"];
        if (encoding === "br") {
          brotliAssets.push(response.url());
          console.log(`Brotli-encoded asset: ${response.url()}`);
        }
      });

      await page.goto(baseURL);
      await page.waitForLoadState("networkidle");

      console.log(`Total Brotli-encoded responses found: ${brotliAssets.length}`);

      await assert.assertArrayLengthGreaterThan(
        brotliAssets,
        0,
        `Expected at least one asset with content-encoding: br. ` +
          `Ensure the deployment environment has Brotli compression enabled on the CDN or reverse proxy.`
      );

      console.log(`✅ IXHS-2642: ${brotliAssets.length} Brotli-encoded assets found`);
    }
  );
});
