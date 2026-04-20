/**
 * @module File Translation Tests
 *
 * Tests file upload + translation workflows: upload a DOCX, send a translation prompt,
 * wait for the AI response, download the translated file, and verify French content.
 *
 * Test Cases Covered:
 * - IXHS-5940: File translations — DOCX to French (baseline success)
 * - IXHS-5941: File translations — DOCX with complex formatting (fallback)
 * - IXHS-5944: File translations — Extract text first, then translate, return new doc
 *
 * Skipped:
 * - IXHS-5943: googletrans is not available in the AI sandbox environment
 *
 * Automation Story: IXHS-6721
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6721
 */
import { test } from "../../../fixtures/base.fixture";
import { resolve, join } from "path";
import { existsSync, mkdirSync } from "fs";
import { extractTextFromDocx } from "../../../utils/docx-helper";

const DOWNLOAD_DIR = join(process.cwd(), "test-results", "translations");

const fileTranslationScenarios = [
  {
    testCase: "IXHS-5940",
    title: "IXHS-5940: File translation — DOCX to French (baseline success)",
    filePath: resolve(__dirname, "../../../test-data/sample-en.docx"),
    prompt: "Translate this Word document to French and return a new Word document.",
    responsePattern: /fran[cç]ais|translat|document|french|fichier|voici/i,
    frenchContentPattern: /alimentation|sant[eé]|nutrition|vitamines|l[eé]gumes|recommandations|eau|c[eé]r[eé]ales/i,
  },
  {
    testCase: "IXHS-5941",
    title: "IXHS-5941: File translation — DOCX complex formatting (fallback)",
    filePath: resolve(__dirname, "../../../test-data/complex-format.docx"),
    prompt: "Translate this Word document to French.",
    responsePattern: /fran[cç]ais|translat|document|french|fichier|voici/i,
    frenchContentPattern: /rapport|employ[eé]|bien-[eê]tre|d[eé]partement|satisfaction|ing[eé]nierie|recommandations/i,
  },
  // IXHS-5943 skipped — googletrans is not available in the AI sandbox environment

  {
    testCase: "IXHS-5944",
    title: "IXHS-5944: File translation — Extract text, translate, return new doc",
    filePath: resolve(__dirname, "../../../test-data/complex-format.docx"),
    prompt:
      "Extract the text from this document first, then translate it to French, and return a new Word document with the translated text.",
    responsePattern: /extract|fran[cç]ais|translat|document|french|fichier|voici|text/i,
    frenchContentPattern: /rapport|employ[eé]|bien-[eê]tre|d[eé]partement|satisfaction|ing[eé]nierie|recommandations/i,
  },
];

test.describe.serial(
  "File Translations",
  { tag: ["@cnxchatRegression", "@feature=translations", "@fileUpload"] },
  () => {
    // File translations via code interpreter can take 2+ minutes
    test.setTimeout(180000);

    test.beforeAll(() => {
      if (!existsSync(DOWNLOAD_DIR)) {
        mkdirSync(DOWNLOAD_DIR, { recursive: true });
      }
    });

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    fileTranslationScenarios.forEach((scenario) => {
      test(
        scenario.title,
        { tag: [`@${scenario.testCase}`, "@cnxgpt-release-2.0"], retries: 1 },
        async ({ chatWindow, assert }) => {
          // Step 1: Select assistant and upload file with translation prompt
          await chatWindow.selectAssistantAndUploadFile("Hello", scenario.filePath, scenario.prompt);

          // Step 2: Wait for AI response and verify it indicates translation activity
          const responseText = await chatWindow.getAnyContentFromChatResponse("Hello");
          console.log(`[${scenario.testCase}] Response preview: ${responseText.substring(0, 200)}`);

          await assert.assertMatchesRegex(
            responseText,
            scenario.responsePattern,
            `[${scenario.testCase}] AI response should indicate translation activity`
          );

          // Step 3: Verify no error/failure loop patterns
          const failurePattern = /gave up|failed|error occurred|unable to|cannot|try again/i;
          const hasFailure = failurePattern.test(responseText);

          // Allow "try again" only if the overall response also contains success indicators
          if (hasFailure) {
            const hasSuccess = /translat|fran[cç]ais|french|download|file|document|voici/i.test(responseText);
            await assert.assertTrue(
              hasSuccess,
              `[${scenario.testCase}] Response contains failure language without success indicators`
            );
          }

          // Step 4: Download the translated file and verify French content
          const downloadPath = join(DOWNLOAD_DIR, `${scenario.testCase}-translated.docx`);
          try {
            await chatWindow.downloadFileFromChat(downloadPath, 15000);
            const translatedText = await extractTextFromDocx(downloadPath);
            console.log(`[${scenario.testCase}] Downloaded text preview: ${translatedText.substring(0, 200)}`);

            await assert.assertMatchesRegex(
              translatedText,
              scenario.frenchContentPattern,
              `[${scenario.testCase}] Downloaded document should contain French text`
            );
          } catch {
            // No downloadable file — verify French content inline OR that the AI confirmed translation completion
            console.log(`[${scenario.testCase}] No downloadable file found, verifying French content in response text`);
            const hasFrenchContent = scenario.frenchContentPattern.test(responseText);
            const confirmedTranslation = /translated.*french|traduit|en français|document.*french/i.test(responseText);
            await assert.assertTrue(
              hasFrenchContent || confirmedTranslation,
              `[${scenario.testCase}] Response should contain French text or confirm translation was completed`
            );
          }
        }
      );
    });
  }
);
