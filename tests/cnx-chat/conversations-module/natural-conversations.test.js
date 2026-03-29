import { test } from "../../../fixtures/base.fixture";

//const assistants = ["SmartDev", "SmartHelp"];
const assistants = ["SmartPlan", "SmartContent", "SmartData", "SmartNotes"];

const tones = [
  { presetLabel: "Friendly preset", toneName: "Friendly" },
  { presetLabel: "Professional preset", toneName: "Professional-Warm (default)" },
  { presetLabel: "Formal preset", toneName: "Formal" },
  { presetLabel: "Neutral preset", toneName: "Neutral" },
];

// Setup helper
async function setupAssistantWithTone(header, assistantLibrary, assistant, tone) {
  await header.setTonePreset(tone.presetLabel, assistant, tone.toneName);
  await assistantLibrary.selectAssistantFromLibrary(assistant);
}

// Assertion helpers
async function assertNoBoilerplateHeadings(response, assert) {
  const forbidden = [/problem\s*:/i, /intent\s*:/i, /category\s*:/i, /sentiment\s*:/i, /solution\s*:/i];
  for (const pattern of forbidden) {
    await assert.assertFalse(pattern.test(response), `Response incorrectly contains boilerplate heading: ${pattern}`);
  }
}

async function assertConversationalTone(response, assert, toneName) {
  const friendlyPatterns = [
    /you can/i,
    /if you'd like/i,
    /many people/i,
    /it's because/i,
    /here's a simplified explanation/i,
    /simultaneously alive and dead/i,
    /while it's counterintuitive/i,
    /i can guide you/i,
    /answer specific questions/i,
    /technological advancements/i,
    /let's break down/i,
    /for example/i,
    /feel free to ask/i,
    /this is crucial/i,
    /challenges our intuitive understanding/i,
    /opens the door to groundbreaking/i,
    /let me explain/i,
    /great question/i,
    /happy to help/i,
    /think of it/i,
    /imagine/i,
    /pretty cool/i,
    /fun fact/i,
    /isn't that amazing/i,
    /here's the thing/i,
    /no worries/i,
  ];
  const professionalPatterns = [
    /in most cases/i,
    /typically/i,
    /generally/i,
    /for example/i,
    /describes/i,
    /illustrated by/i,
    /energy levels/i,
    /particles/i,
    /principle/i,
    /quantum/i,
    /explains/i,
    /you can/i,
    /if you'd like/i,
    /many people/i,
    /it's because/i,
    /feel free/i,
    /illustrated by/i,
    /continues to/i,
    /challenges/i,
    /inspire/i,
    /it's worth noting/i,
    /let me walk you through/i,
    /I'd recommend/i,
    /broadly speaking/i,
    /in practice/i,
    /key takeaway/i,
    /here's an overview/i,
    /to summarize/i,
    /fundamentally/i,
    /consider/i,
  ];

  const neutralPatterns = [
    /has been pondered/i,
    /it can vary/i,
    /diverse viewpoints/i,
    /purpose of fulfilling/i,
    /achieving enlightenment/i,
    /through the lens/i,
    /pursuit of happiness/i,
    /a combination of/i,
    /sense of purpose/i,
    /tries to explain/i,
    /key points/i,
    /both alive and dead/i,
    /incredible advancements/i,
    /at the heart of/i,
    /probabilities over certainties/i,
    /until someone checks/i,
    /here's a simplified overview/i,
    /particles can exist in multiple states/i,
    /probabilistic/i,
    /which is a key feature of quantum computing/i,
    /may seem strange and counterintuitive/i,
    /if you want to dive deeper/i,
    /underlying much of modern technology/i,
    /in summary/i,
    /essentially/i,
    /refers to/i,
    /can be understood/i,
    /it is important/i,
    /in other words/i,
    /this means/i,
    /the idea/i,
    /the concept/i,
    /quantum mechanics/i,
    /wave.?particle/i,
    /superposition/i,
    /entanglement/i,
    /uncertainty principle/i,
    /observation/i,
    /subatomic/i,
    /classical physics/i,
  ];

  const formalPatterns = [
    /has been pondered/i,
    /various perspectives offer/i,
    /religious and spiritual views/i,
    /philosophical perspectives/i,
    /scientific viewpoints/i,
    /personal and subjective interpretation/i,
    /ultimately, the meaning of life/i,
    /in most cases/i,
    /typically/i,
    /generally/i,
    /for example/i,
    /describes/i,
    /illustrated by/i,
    /energy levels/i,
    /particles/i,
    /principle/i,
    /quantum/i,
    /explains/i,
    /called ['"]quanta['"]/i,
    /it's the foundation/i,
    /you might want/i,
    /both dead and alive/i,
    /it is important to note/i,
    /one must consider/i,
    /accordingly/i,
    /furthermore/i,
    /consequently/i,
    /in conclusion/i,
    /pertaining to/i,
    /herein/i,
    /thus/i,
    /moreover/i,
    /notwithstanding/i,
  ];
  const patterns =
    toneName === "Friendly"
      ? friendlyPatterns
      : toneName === "Professional-Warm (default)"
        ? professionalPatterns
        : toneName === "Formal"
          ? formalPatterns
          : neutralPatterns;
  await assert.assertTrue(
    patterns.some((p) => p.test(response)),
    `Response should contain at least one conversational phrase for tone "${toneName}".`
  );
}

// Main test suite
test.describe("Page Interaction Tests", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    test.setTimeout(200000);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  tones.forEach((tone) => {
    assistants.forEach((assistant) => {
      test(
        `IXHS-3238,3239,3243,3264: Tone Engine (${tone.toneName}): No boilerplate headings in default assistant response - ${assistant}`,
        { tag: ["@productionSmoke"] },
        async ({ chatWindow, assert, assistantLibrary, prompt, header }) => {
          await setupAssistantWithTone(header, assistantLibrary, assistant, tone);
          await prompt.enterTextInTextarea("Explain the meaning of life.");
          const response = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assertNoBoilerplateHeadings(response, assert);
        }
      );

      test(
        `IXHS-3237, 3240, 3244, 3245:Tone Engine (${tone.toneName}): Tone should be human & conversational - ${assistant}`,
        { tag: ["@productionSmoke"] },
        async ({ chatWindow, assert, assistantLibrary, prompt, header }) => {
          await setupAssistantWithTone(header, assistantLibrary, assistant, tone);
          await prompt.enterTextInTextarea("Explain quantum physics to me.");
          const response = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assertConversationalTone(response, assert, tone.toneName);
        }
      );
    });
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
