/**
 * @module Help Modal - Build Metadata UI
 *
 * Verifies the Help modal renders the Build date and Commit SHA rows added
 * by IXHS-9021, with the correct formatting and no hyperlink on the SHA.
 *
 * Automation Story: IXHS-9022
 *
 * Test Cases Covered:
 *  - IXHS-9024: Build row formatted "YYYY-MM-DD HH:MM UTC", Commit row shows 7-char short SHA
 *  - IXHS-9025: Commit row is plain text (no anchor element) — the prior design had a
 *               GitHub hyperlink; that was removed per product decision so the test
 *               asserts the absence of an <a> tag inside the Commit row.
 *
 * The tests assume the target environment was built with --build-arg GIT_SHA and
 * --build-arg BUILD_DATE (populated on any pipeline-built image). If the environment
 * was built without those args (em-dash fallback case), the format checks are skipped
 * and the tests assert the em-dash is rendered instead.
 */
import { test } from "../../../fixtures/base.fixture";

// Format: "Build: YYYY-MM-DD HH:MM UTC"
const BUILD_DATE_FORMAT = /^Build:\s+\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}\s+UTC$/;
// Format: "Commit: <7 hex chars>"
const COMMIT_SHORT_SHA_FORMAT = /^Commit:\s+[0-9a-f]{7}$/;

const FALLBACK = "—";

test.describe(
  "Help Modal — Build Metadata",
  { tag: ["@feature=helpModalBuildMetadata", "@cnxchatRegression", "@IXHS-9022"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-9024: Build row formatted as YYYY-MM-DD HH:MM UTC and Commit row shows 7-char SHA",
      { tag: ["@IXHS-9021"] },
      async ({ helpDialog, assert }) => {
        await helpDialog.open();
        await assert.assertElementVisible(helpDialog.buildMetadata);
        await assert.assertElementVisible(helpDialog.versionText);

        const buildText = await helpDialog.getBuildDateText();
        const commitText = await helpDialog.getCommitText();
        console.log(`IXHS-9024: Build row="${buildText}" Commit row="${commitText}"`);

        // Build row: either the formatted date OR the em-dash fallback when no build arg
        if (buildText.includes(FALLBACK)) {
          await assert.assertEquals(
            `Build: ${FALLBACK}`,
            buildText,
            "Build row should render em-dash fallback when BUILD_DATE arg is missing"
          );
          console.log("ℹ️ IXHS-9024: Environment built without BUILD_DATE — em-dash fallback rendered");
        } else {
          await assert.assertTrue(
            BUILD_DATE_FORMAT.test(buildText),
            `Build row must match "Build: YYYY-MM-DD HH:MM UTC" — got "${buildText}"`
          );
          console.log("✅ IXHS-9024: Build row formatted correctly");
        }

        // Commit row: either the 7-char short SHA OR the em-dash fallback
        if (commitText.includes(FALLBACK)) {
          await assert.assertEquals(
            `Commit: ${FALLBACK}`,
            commitText,
            "Commit row should render em-dash fallback when GIT_SHA arg is missing"
          );
          console.log("ℹ️ IXHS-9024: Environment built without GIT_SHA — em-dash fallback rendered");
        } else {
          await assert.assertTrue(
            COMMIT_SHORT_SHA_FORMAT.test(commitText),
            `Commit row must be "Commit: <7-char hex>" — got "${commitText}"`
          );
          console.log("✅ IXHS-9024: Commit row displays 7-char short SHA");
        }

        await helpDialog.close();
      }
    );

    test(
      "IXHS-9025: Commit row is plain text — no hyperlink on the SHA",
      { tag: ["@IXHS-9021"] },
      async ({ helpDialog, assert }) => {
        await helpDialog.open();

        await assert.assertElementVisible(helpDialog.commitRow);

        const hasAnchor = await helpDialog.commitRowHasAnchor();
        await assert.assertFalse(
          hasAnchor,
          "Commit row must NOT contain an <a> element — the SHA is rendered as plain text"
        );

        const commitText = await helpDialog.getCommitText();
        await assert.assertTrue(
          commitText.startsWith("Commit:"),
          `Commit row must start with "Commit:" label — got "${commitText}"`
        );

        console.log(`✅ IXHS-9025: Commit row is plain text "${commitText}" with no hyperlink`);

        await helpDialog.close();
      }
    );
  }
);
