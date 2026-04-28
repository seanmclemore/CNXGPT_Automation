/**
 * @module Chat - Markdown Code Block CSS Rendering & GPT-5.5 Model Support
 *
 * Regression tests for IXHS-9203:
 * "Markdown code block doesn't render CSS properly"
 *
 * Bug: Text inside markdown code blocks renders white-on-white (invisible)
 * due to a CSS regression.
 *
 * Also covers IXHS-9226:
 * "Add Support for Azure OpenAI Foundry model GPT-5.5"
 *
 * Automation Story: IXHS-9203, IXHS-9226
 *
 * Test Cases Covered:
 *  - IXHS-9204: Verify response appears correctly with GPT-5.4 model
 *              (code block visibility checked if model produces one)
 *  - IXHS-9205: Verify markdown code block text is visible with Claude Sonnet 4.6 model
 *  - IXHS-9258: Verify GPT-5.5 model appears in dropdown with correct microcopy
 *  - IXHS-9259: Verify GPT-5.4 microcopy updated to "GPT-5.4 - Latest GPT-5 instant model"
 *  - IXHS-9260: Verify GPT-5.5 is listed before GPT-5.4 in model dropdown order
 *  - IXHS-9261: Verify GPT-5.5 returns a valid response when selected
 */
import { test } from "../../../fixtures/base.fixture";

const CODE_BLOCK_PROMPT =
  "I am a sales rep for a product called iX Hello, I would like to build a chat bot to help me answer questions about the sales and solutioning of business opportunities at my company Concentrix. The answers from the assistant should be concise and ask any clarifying questions needed to give an informed answer. I have provided you files to analyze the information you need to be able to answer questions about the product and build the training prompt. When you don't know the answer, you should direct users back to the Sales Playbook, First Strike Deck and Employee Battle Card which will be loaded into the assistant instructions and provide the name and email address of Christian Renaud. Please help me create a training prompt which can be used to create my bot. Format the training prompt inside a markdown code block (wrapped in triple backticks ```).";

// Claude Sonnet 4.6 follow-up if first response has no code block
const CODE_BLOCK_FOLLOWUP = "Wrap the training prompt text inside triple backticks to format it as a code block.";

/**
 * Evaluates whether the first code block in the chat response has visible text.
 * Walks up the DOM to resolve the effective background (handles transparent elements).
 * Uses WCAG contrast ratio to determine if text is readable.
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<{visible: boolean, color: string, background: string, contrast: string, reason: string}>}
 */
async function checkCodeBlockTextVisibility(page) {
  return page.evaluate(() => {
    const codeEl = document.querySelector(".text-message .markdown .markdown code");
    if (!codeEl) {
      return { visible: false, color: "none", background: "none", contrast: "0", reason: "no code element found" };
    }

    const parseRgb = (rgbStr) => {
      const m = rgbStr.match(/\d+(?:\.\d+)?/g);
      return m ? m.map(Number) : null;
    };

    const isTransparent = (rgbStr) => {
      const m = rgbStr.match(/\d+(?:\.\d+)?/g);
      if (!m) {
        return true;
      }
      if (m.length >= 4 && parseFloat(m[3]) === 0) {
        return true;
      }
      return false;
    };

    const getLuminance = ([r, g, b]) => {
      return [r, g, b]
        .map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        })
        .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
    };

    const style = window.getComputedStyle(codeEl);
    const color = style.color;

    // Walk up the DOM to find the first non-transparent background
    let effectiveBg = "rgb(255, 255, 255)";
    let el = codeEl;
    while (el && el !== document.documentElement) {
      const bg = window.getComputedStyle(el).backgroundColor;
      if (!isTransparent(bg)) {
        effectiveBg = bg;
        break;
      }
      el = el.parentElement;
    }

    const textRgb = parseRgb(color);
    const bgRgb = parseRgb(effectiveBg);

    const textLum = getLuminance(textRgb || [255, 255, 255]);
    const bgLum = getLuminance(bgRgb || [255, 255, 255]);
    const lighter = Math.max(textLum, bgLum);
    const darker = Math.min(textLum, bgLum);
    const contrastRatio = (lighter + 0.05) / (darker + 0.05);

    const hasEnoughContrast = contrastRatio >= 3.0;

    return {
      visible: hasEnoughContrast,
      color,
      background: effectiveBg,
      contrast: contrastRatio.toFixed(2),
      reason: hasEnoughContrast ? "ok" : `insufficient contrast (${contrastRatio.toFixed(2)}:1, need 3:1)`,
    };
  });
}

test.describe(
  "Chat - Markdown Code Block CSS Rendering",
  { tag: ["@cnxchatRegression", "@feature=markdown-rendering"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ loginPage, assistantLibrary }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
      await assistantLibrary.selectAssistantFromLibrary("Hello");
    });

    test(
      "IXHS-9204: Verify response appears correctly with GPT-5.4 model",
      { tag: ["@IXHS-9203"] },
      async ({ page, header, prompt, chatWindow, assert }) => {
        // Select GPT-5.4 from the model dropdown in the chat header
        await header.switchModelInChatByLabel("GPT-5.4");

        // Send the training chatbot prompt and verify a response is received
        await prompt.fillAndClickSend(CODE_BLOCK_PROMPT);
        const response = await chatWindow.getAnyContentFromChatResponse("Hello");
        await assert.assertIsTruthy(response, "GPT-5.4 should return a non-empty response");

        // If the response contains a code block, verify its text is visible
        const hasCodeBlock = await page
          .locator(".text-message .markdown .markdown code")
          .first()
          .isVisible()
          .catch(() => false);

        if (hasCodeBlock) {
          const { visible, color, background, contrast, reason } = await checkCodeBlockTextVisibility(page);
          console.log(
            `IXHS-9204: code block color="${color}" background="${background}" contrast=${contrast}:1 visible=${visible} reason="${reason}"`
          );
          await assert.assertTrue(
            visible,
            `Code block text must be visible — got color=${color} on background=${background} contrast=${contrast}:1 (${reason})`
          );
        } else {
          console.log(
            "IXHS-9204: GPT-5.4 responded without a code block — response appearance verified, CSS rendering check not applicable"
          );
        }

        console.log("✅ IXHS-9204: Response appears correctly with GPT-5.4");
      }
    );

    test(
      "IXHS-9205: Verify markdown code block text is visible with Claude Sonnet 4.6 model",
      { tag: ["@IXHS-9203"] },
      async ({ page, header, prompt, chatWindow, assert }) => {
        // Select Claude Sonnet 4.6 from the model dropdown in the chat header
        await header.switchModelInChatByLabel("Claude Sonnet 4.6");

        // Send the training chatbot prompt
        await prompt.fillAndClickSend(CODE_BLOCK_PROMPT);
        await chatWindow.getAnyContentFromChatResponse("Hello");

        // If no code block in first response, send follow-up to request one
        const hasCodeBlockFirst = await page
          .locator(".text-message .markdown .markdown code")
          .first()
          .isVisible()
          .catch(() => false);
        if (!hasCodeBlockFirst) {
          console.log("IXHS-9205: No code block in first response — sending follow-up");
          await prompt.fillAndClickSend(CODE_BLOCK_FOLLOWUP);
          await chatWindow.getAnyContentFromChatResponse("Hello");
        }

        // Verify the response contains a code block
        const codeBlock = page.locator(".text-message .markdown .markdown code").first();
        const hasCodeBlock = await codeBlock.isVisible().catch(() => false);
        await assert.assertTrue(
          hasCodeBlock,
          "Claude Sonnet 4.6 response should contain a markdown code block (<code>)"
        );

        // Verify the code block text is visible against its background
        const { visible, color, background, contrast, reason } = await checkCodeBlockTextVisibility(page);
        console.log(
          `IXHS-9205: color="${color}" background="${background}" contrast=${contrast}:1 visible=${visible} reason="${reason}"`
        );
        await assert.assertTrue(
          visible,
          `Code block text must be visible — got color=${color} on background=${background} contrast=${contrast}:1 (${reason})`
        );

        console.log("✅ IXHS-9205: Markdown code block text is visible with Claude Sonnet 4.6");
      }
    );
  }
);

const GPT55_LABEL = "GPT-5.5";
const GPT55_MICROCOPY = "GPT-5.5 - Latest GPT-5 thinking model";
const GPT54_MICROCOPY = "GPT-5.4 - Latest GPT-5 instant model";

test.describe(
  "Chat - GPT-5.5 Model Support",
  { tag: ["@cnxchatRegression", "@feature=model-dropdown", "@IXHS-9226"] },
  () => {
    test.setTimeout(120000);

    test.beforeEach(async ({ loginPage, assistantLibrary }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
      await assistantLibrary.selectAssistantFromLibrary("Hello");
    });

    test(
      "IXHS-9258: Verify GPT-5.5 model appears in dropdown with correct microcopy",
      { tag: ["@IXHS-9226"] },
      async ({ page, header, assert }) => {
        // Open the model dropdown and read all option labels
        await header.chatModelDropdownButton.waitFor({ state: "visible" });
        await header.chatModelDropdownButton.click();

        const gpt55Option = page.locator('[data-testid^="model-option-"]').filter({ hasText: GPT55_LABEL }).first();
        await gpt55Option.waitFor({ state: "visible" });

        const optionText = (await gpt55Option.innerText()).trim();

        await assert.assertTrue(
          optionText.includes(GPT55_MICROCOPY),
          `GPT-5.5 microcopy should read "${GPT55_MICROCOPY}" — got: "${optionText}"`
        );

        // Close dropdown
        await header.chatModelDropdownButton.click();
        console.log("✅ IXHS-9258: GPT-5.5 appears in dropdown with correct microcopy");
      }
    );

    test(
      "IXHS-9259: Verify GPT-5.4 microcopy updated to 'GPT-5.4 - Latest GPT-5 instant model'",
      { tag: ["@IXHS-9226"] },
      async ({ page, header, assert }) => {
        // Open the model dropdown and read the GPT-5.4 option label
        await header.chatModelDropdownButton.waitFor({ state: "visible" });
        await header.chatModelDropdownButton.click();

        const gpt54Option = page.locator('[data-testid^="model-option-"]').filter({ hasText: "GPT-5.4" }).first();
        await gpt54Option.waitFor({ state: "visible" });

        const optionText = (await gpt54Option.innerText()).trim();

        await assert.assertTrue(
          optionText.includes(GPT54_MICROCOPY),
          `GPT-5.4 microcopy should read "${GPT54_MICROCOPY}" — got: "${optionText}"`
        );

        // Close dropdown
        await header.chatModelDropdownButton.click();
        console.log("✅ IXHS-9259: GPT-5.4 microcopy is updated correctly");
      }
    );

    test(
      "IXHS-9260: Verify GPT-5.5 is listed before GPT-5.4 in model dropdown order",
      { tag: ["@IXHS-9226"] },
      async ({ header, assert }) => {
        // getAvailableModelsInChatOrdered() returns labels in render order (no sort)
        const orderedModels = await header.getAvailableModelsInChatOrdered();

        const gpt55Index = orderedModels.findIndex((m) => m.includes(GPT55_LABEL));
        const gpt54Index = orderedModels.findIndex((m) => m.includes("GPT-5.4"));

        await assert.assertTrue(
          gpt55Index !== -1,
          `GPT-5.5 must be present in the model dropdown — found models: ${JSON.stringify(orderedModels)}`
        );
        await assert.assertTrue(
          gpt54Index !== -1,
          `GPT-5.4 must be present in the model dropdown — found models: ${JSON.stringify(orderedModels)}`
        );
        await assert.assertTrue(
          gpt55Index < gpt54Index,
          `GPT-5.5 (index ${gpt55Index}) must appear before GPT-5.4 (index ${gpt54Index}) in the dropdown`
        );

        console.log(`✅ IXHS-9260: GPT-5.5 (index ${gpt55Index}) is listed before GPT-5.4 (index ${gpt54Index})`);
      }
    );

    test(
      "IXHS-9261: Verify GPT-5.5 returns a valid response when selected",
      { tag: ["@IXHS-9226"] },
      async ({ header, prompt, chatWindow, assert }) => {
        // Select GPT-5.5 from the model dropdown in the chat header
        await header.switchModelInChatByLabel(GPT55_LABEL);

        // Send a message and verify a non-empty response is returned
        await prompt.fillAndClickSend("Say hello.");
        const response = await chatWindow.getAnyContentFromChatResponse("Hello");

        await assert.assertIsTruthy(response, `GPT-5.5 should return a non-empty response`);
        console.log("✅ IXHS-9261: GPT-5.5 returns a valid response when selected");
      }
    );
  }
);
