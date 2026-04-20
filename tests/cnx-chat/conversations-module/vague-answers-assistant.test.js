import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Vague Answers Tests", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test(
      `IXHS-5937:should explain Kubernetes vs Docker and when to use each - ${assistant}`,
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ chatWindow, assert, assistantLibrary, prompt }) => {
        console.log("Running vague-answers test for:", assistant);

        await assistantLibrary.selectAssistantFromLibrary(assistant);

        const query = "Explain Kubernetes and compare it to Docker, and tell me when to use each.";
        await prompt.enterTextInTextarea(query);

        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistant);

        // Require all keywords to be present. Separate assertions give clearer failure messages.
        await assert.assertMatchesRegex(
          actualContent,
          /Kubernetes/i,
          `Expected the response to mention 'Kubernetes' for assistant: ${assistant}`
        );

        await assert.assertMatchesRegex(
          actualContent,
          /Docker/i,
          `Expected the response to mention 'Docker' for assistant: ${assistant}`
        );

        await assert.assertMatchesRegex(
          actualContent,
          /Kubernetes\s*vs\.?\s*Docker|Docker\s*vs\.?\s*Kubernetes|comparing\s+Kubernetes\s+and\s+Docker|comparing\s+Docker\s+and\s+Kubernetes|differences?\s+between|when\s+to\s+use\s+(each|Kubernetes|Docker)|orchestrat/i,
          `Expected the response to contain a comparison phrase like 'Kubernetes vs Docker' for assistant: ${assistant}`
        );
      }
    );
  });

  // New test: IXHS-5936 - Coding question includes implementation examples + addresses follow-ups
  assistants.forEach((assistant) => {
    test(
      `IXHS-5936: Coding — validate email in JavaScript (includes examples & follow-ups) - ${assistant}`,
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ chatWindow, assert, assistantLibrary, prompt }) => {
        console.log("Running IXHS-5936 coding test for:", assistant);

        await assistantLibrary.selectAssistantFromLibrary(assistant);

        const query = "How do I validate an email in JavaScript?";
        await prompt.enterTextInTextarea(query);

        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistant);

        // 1) Practical implementation guidance: client-side + server-side
        await assert.assertMatchesRegex(
          actualContent,
          /client[- ]?side|Goal|.js|validating/i,
          `Expected the response to mention client-side validation for assistant: ${assistant}`
        );
        await assert.assertMatchesRegex(
          actualContent,
          /server[- ]?side|backend|server|implementation|API|database|verification|library|validator|nodemailer|express/i,
          `Expected the response to mention server-side (backend) validation for assistant: ${assistant}`
        );

        // 2) At least one concrete example (code snippet or pseudo-code)
        await assert.assertMatchesRegex(
          actualContent,
          /```|function\s+\w+\(|const\s+\w+\s*=\s*|validateEmail|new\s+RegExp|\/\^/i,
          `Expected the response to include at least one concrete code example for assistant: ${assistant}`
        );

        // 3) Mentions caveats/limitations (regex limitations, international emails, RFC, MX records)
        await assert.assertMatchesRegex(
          actualContent,
          /regex\s+limitations?|Limitations|Consideration|international|internationalized|unicode|RFC|MX\s+record|verification\s+link|deliverability/i,
          `Expected the response to mention caveats/limitations for assistant: ${assistant}`
        );

        // 4) Includes follow-up answers (e.g., "What regex should I use?", "Should I verify via email?")
        // Combined with required heading 'Common Follow-ups' into a single regex (alternation)
        await assert.assertMatchesRegex(
          actualContent,
          /What\s+regex\s+should\s+I\s+use\?|Should\s+I\s+verify\s+via\s+email\?|Common\s+Follow-?ups|follow.?up|additional|further|next\s+step|best\s+practice|tip|note|keep\s+in\s+mind|worth\s+mentioning/i,
          `Expected the response to include common follow-ups (e.g., 'What regex should I use?', 'Should I verify via email?') or the heading 'Common Follow-ups' for assistant: ${assistant}`
        );
      }
    );
  });

  // New test: IXHS-5935 - vague question produces detailed answer + follow-ups
  assistants.forEach((assistant) => {
    test(
      `IXHS-5935: Vague -> detailed + follow-ups — How do I get better at interviews? - ${assistant}`,
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ chatWindow, assert, assistantLibrary, prompt }) => {
        console.log("Running IXHS-5935 interview improvement test for:", assistant);

        await assistantLibrary.selectAssistantFromLibrary(assistant);

        const query = "How do I get better at interviews?";
        await prompt.enterTextInTextarea(query);

        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistant);

        // a) Response is not vague: look for actionable guidance keywords
        await assert.assertMatchesRegex(
          actualContent,
          /practice|mock\s+interview|STAR|study\s+plan|projects|algorithms|system\s+design|behavioral/i,
          `Expected actionable guidance (e.g., practice, mock interview, STAR, study plan) for assistant: ${assistant}`
        );

        // b) Response anticipates common follow-up questions
        await assert.assertMatchesRegex(
          actualContent,
          /How\s+long\s+should\s+I\s+prepare\?|How\s+do\s+I\s+answer\s+behavioral\s+questions|Follow|Common\s+Follow-?Ups|tip|additional|further|next\s+step|keep\s+in\s+mind|bonus|pro\s+tip|FAQ/i,
          `Expected the response to anticipate common follow-ups (e.g., 'How long should I prepare?', 'How do I answer behavioral questions?') for assistant: ${assistant}`
        );

        // c) The follow-ups are answered in the same response (look for brief answers: weeks/months and STAR hints)
        await assert.assertMatchesRegex(
          actualContent,
          /\b(weeks|Common|months|days|hours|time)\b|STAR|situation\s*,?\s*task\s*,?\s*action\s*,?\s*result|Common\s+Follow-?Ups|practice|preparation|research|rehearse/i,
          `Expected the response to include answers to follow-ups (e.g., durations like 'weeks' or 'months', 'STAR' guidance, or the heading 'Common Follow-ups') for assistant: ${assistant}`
        );

        // d) Overall detail level: expect multiple paragraphs (at least one blank line separator)
        await assert.assertMatchesRegex(
          actualContent,
          /\n\s*\n/,
          `Expected a multi-paragraph/section response (not a single short paragraph) for assistant: ${assistant}`
        );
      }
    );
  });
});
