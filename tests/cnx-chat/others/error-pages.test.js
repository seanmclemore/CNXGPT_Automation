/**
 * @module Error Pages (Rebranded UI)
 *
 * IXHS-7904: Verify error pages display the rebranded iX Hello UI
 *
 * The error pages are rendered by the ErrorContainer component and should
 * display a white background, dark iX Hello logo, centered card layout,
 * error code/message, help section, and Concentrix footer.
 *
 * Each error code is tested via /error?statuscode={code} (login required).
 */
import { test } from "../../../fixtures/base.fixture";

const errorCodes = [
  { code: 500, description: "server error" },
  { code: 403, description: "forbidden" },
  { code: 401, description: "unauthorized" },
];

test.describe(
  "Error Pages (Rebranded UI)",
  { tag: ["@feature=error-pages", "@cnxchatRegression", "@IXHS-7904"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    for (const { code, description } of errorCodes) {
      test(
        `IXHS-7904: Verify /error?statuscode=${code} displays rebranded UI (${description})`,
        {},
        async ({ errorPage, assert }) => {
          // Step 1: Navigate to the error page
          await errorPage.navigateToErrorPage(code);
          console.log(`Step 1: Navigated to /error?statuscode=${code}`);

          // Step 2: Verify white background
          await assert.assertElementVisible(errorPage.pageContainer);
          const bgColor = await errorPage.getPageBackgroundColor();
          await assert.assertEquals("rgb(255, 255, 255)", bgColor, `Expected white background, got: ${bgColor}`);
          console.log(`Step 2: White background verified (${bgColor})`);

          // Step 3: Verify centered card layout
          await assert.assertElementVisible(errorPage.cardLayout);
          console.log("Step 3: Card layout is visible");

          // Step 4: Verify dark iX Hello logo (rebranded)
          // "Hello" is the iX Hello brand name (not translatable English text)
          await assert.assertElementVisible(errorPage.headerLogo);
          const logoAlt = await errorPage.getHeaderLogoAlt();
          await assert.assertTextToContain(logoAlt, "Hello", "Expected rebranded logo alt to contain 'Hello'");
          console.log(`Step 4: Dark logo visible with alt="${logoAlt}"`);

          // Step 5: Verify error code is displayed
          await assert.assertElementVisible(errorPage.errorCode);
          const codeText = await errorPage.getErrorCodeText();
          await assert.assertTextToContain(codeText, String(code), `Expected error code to contain '${code}'`);
          console.log(`Step 5: Error code displayed: "${codeText}"`);

          // Step 6: Verify error message is displayed
          await assert.assertElementVisible(errorPage.errorMessage);
          const messageText = await errorPage.getErrorMessageText();
          await assert.assertIsTruthy(messageText.length > 0, "Expected a non-empty error message");
          console.log(`Step 6: Error message: "${messageText}"`);

          // Step 7: Verify help section with user guide
          await assert.assertElementVisible(errorPage.helpHeading);
          await assert.assertElementVisible(errorPage.userGuideInfo);
          console.log("Step 7: Help section and user guide visible");

          // Step 8: Verify support section (Concentrix or non-Concentrix)
          const isConcentrixSupport = await errorPage.isConcentrixSupportVisible();
          const isNonConcentrixSupport = await errorPage.isNonConcentrixSupportVisible();
          await assert.assertTrue(
            isConcentrixSupport || isNonConcentrixSupport,
            "Expected either Concentrix or non-Concentrix support section to be visible"
          );
          console.log(
            `Step 8: Support visible — Concentrix: ${isConcentrixSupport}, Non-Concentrix: ${isNonConcentrixSupport}`
          );

          // Step 9: Verify Concentrix footer logo
          await assert.assertElementVisible(errorPage.concentrixLogo);
          console.log("Step 9: Concentrix footer logo visible");

          console.log(`IXHS-7904: ${code} error page verified — rebranded UI with all elements present`);
        }
      );
    }
  }
);
