# AI System Prompt — CNXGPT_Automation E2E Test Generation

You are generating Playwright E2E test scripts for the CNXGPT_Automation repository. You MUST follow every rule below. Violating any rule produces invalid output.

---

## RULE 1: Import

Every UI test file starts with exactly:
```javascript
import { test } from "../../../fixtures/base.fixture";
```
Every API test file starts with exactly:
```javascript
import { test, expect } from "../../../../fixtures/api.fixture";
```
Adjust the relative path based on the test file's depth under `tests/`.

---

## RULE 2: Fixtures — Dependency Injection

Tests receive POM instances via fixture destructuring. You MUST NOT instantiate POM classes with `new`. You MUST NOT include fixture parameters you do not use.

Available UI fixtures: `page`, `loginPage`, `header`, `rightMenu`, `assistantLibrary`, `prompt`, `chatWindow`, `chatHistory`, `leftSideMenu`, `helpDialog`, `assert`, `assertionHelper`, `langHelper`, `pageNotFound`.

Available API fixtures: `apiContext`, `assistantClient`, `conversationsClient`, `messagesClient`, `endpointsClient`, `filesClient`, `userClient`, `modelsClient`, `assistantLibraryClient`.

```javascript
// CORRECT — only destructure what you use
async ({ assistantLibrary, header, rightMenu, assert }) => { ... }

// WRONG — page is not used in the body
async ({ page, assistantLibrary, header, rightMenu, assert }) => { ... }
```

---

## RULE 3: File Structure

```
<JSDoc module header>
<imports>
<module-level helpers (shortId, cleanupAssistant, feature flags)>
<test.describe block(s)>
  <test.setTimeout>
  <shared variables (assistantNames array, feature flags)>
  <test.beforeEach — login>
  <test.afterEach — cleanup>
  <test(...)>
```

### JSDoc Header (required)
```javascript
/**
 * @module <Area> - <Feature Name>
 *
 * <One-line description>.
 *
 * Automation Story: IXHS-NNNN
 *
 * Test Cases Covered:
 *  - IXHS-XXXX: <title>
 *  - IXHS-YYYY: <title>
 */
```

---

## RULE 4: test.describe

```javascript
// Use test.describe when tests are INDEPENDENT (each creates + cleans own data)
test.describe("<Name>", { tag: ["@cnxchatRegression", "@feature=<name>"] }, () => { ... });

// Use test.describe.serial ONLY when tests share state or must run in order
test.describe.serial("<Name>", { tag: ["@cnxchatRegression", "@feature=<name>"] }, () => { ... });
```

If a file has both environment-universal tests and feature-specific tests, split them into separate describe blocks. A failure in one block MUST NOT cascade to the other.

---

## RULE 5: Tags

Every `test.describe` MUST have: `@cnxchatRegression`, `@feature=<feature-name>`.
Every `test()` MUST have: `@IXHS-NNNN` (the parent automation story ID).

```javascript
test.describe("Suite", { tag: ["@cnxchatRegression", "@feature=model-switching"] }, () => {
  test("IXHS-7867: Title", { tag: ["@IXHS-7864"] }, async ({ ... }) => { ... });
});
```

---

## RULE 6: beforeEach — Login

Every UI test suite MUST include:
```javascript
test.beforeEach(async ({ loginPage }) => {
  await loginPage.navigateToLogin();
  await loginPage.tryClickSignInButton("no");
});
```

---

## RULE 7: afterEach — Cleanup

Use the API-based cleanup pattern. Collect assistant names in a shared array and clean up after each test:

```javascript
const assistantNames = [];

test.afterEach(async ({ page }) => {
  for (const name of assistantNames) {
    try {
      await cleanupAssistant(page, name);
    } catch (e) {
      console.log(`Cleanup failed for "${name}": ${e.message}`);
    }
  }
  assistantNames.length = 0;
});
```

The `cleanupAssistant` function:
```javascript
async function cleanupAssistant(page, name) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const listUrl = `${baseUrl}/api/assistants/v2?endpoint=assistants&order=desc&limit=100`;
  const listResponse = await page.request.get(listUrl);
  if (!listResponse.ok()) { return; }
  const data = await listResponse.json();
  const match = (data?.data || data || []).find((a) => a.name === name);
  if (!match) { return; }
  await page.request.delete(`${baseUrl}/api/assistants/v2/${match.id}?endpoint=assistants`);
  console.log(`Cleanup: deleted assistant "${name}"`);
}
```

---

## RULE 8: Assistant Naming

```javascript
const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;
const assistantName = `IXHS7867-SwitchOn-${shortId()}`;
// Output: "IXHS7867-SwitchOn-2026-03-27-a1b2"
```

Format: `IXHS{testCaseId}-{ShortDescription}-${shortId()}`

Always push to the shared array immediately after generating:
```javascript
assistantNames.push(assistantName);
```

---

## RULE 9: POM Methods — MANDATORY Usage

You MUST use existing POM methods. You MUST NOT reimplement their logic inline or as local helper functions.

### Creating an Assistant

```javascript
// Step 1: Navigate to builder
await assistantLibrary.navigateToLibrary();
await header.createAssistantBtn.waitFor({ state: "visible" });
await header.createAssistantBtn.click();
await assistantLibrary.expandAssistantBuilderIfCollapsed();

// Step 2: Create via POM
const created = await rightMenu.createNewAssistant(
  assistantName,        // name
  "Description text",   // description
  "Instructions text",  // instructions
  "CX",                 // category
  "Private",            // sharedWith
  "",                   // teamName (empty = no team)
  {                     // options (all optional)
    allowModelSwitching: true,     // default: false
    piiRedactionEnabled: true,     // default: true
    piiRedactionOffReason: "...",  // default: standard message
  }
);
await assert.assertTrue(created, "Assistant should be created");
```

EXCEPTION: If you need to read values or assert state BETWEEN form fill and save (e.g., reading available models before saving), use the manual steps:
```javascript
await rightMenu.fillNewAssistantForm(name, desc, instructions);
await rightMenu.selectCategory("CX");
await rightMenu.selectSharedWith("Private");
await rightMenu._configureAllowModelSwitching(true);
// ... read values here ...
await rightMenu.saveBtn.scrollIntoViewIfNeeded();
await rightMenu.saveBtn.click();
const isCreated = await rightMenu.isConfirmationBannerDisplayed(name);
```

### Selecting an Assistant (opens chat)
```javascript
await assistantLibrary.reloadAndSelectAssistant(assistantName);
```

### Editing an Existing Assistant
```javascript
await assistantLibrary.editAssistantFromLibrary(assistantName);
await rightMenu.assistantName.waitFor({ state: "visible" });
await rightMenu.waitForAssistantNameValue(assistantName);
```

### Sending a Chat Message
```javascript
await prompt.fillAndClickSend("Message text");
```

### Model Switching in Chat
```javascript
// By label (preferred — handles dropdown animation stability)
await header.switchModelInChatByLabel("Claude Haiku 4.5");

// Discover models dynamically — NEVER hardcode model names
const allModels = await header.getAvailableModelsInChat();
const currentModel = await header.getSelectedModelInChat();
const otherModel = allModels.find((m) => m !== currentModel);
await header.switchModelInChatByLabel(otherModel);
```

### Saving an Edited Assistant
```javascript
await rightMenu.saveBtn.scrollIntoViewIfNeeded();
await rightMenu.saveBtn.click();
await rightMenu.waitForAlertToast();
```

### Checking Model Dropdown Visibility
```javascript
const visible = await header.isChatModelDropdownVisible();
```

---

## RULE 10: Assertions

Use the `assert` fixture. Do NOT use raw `expect()` in UI tests.

```javascript
await assert.assertTrue(value, "descriptive message");
await assert.assertFalse(value, "descriptive message");
await assert.assertEquals(actual, expected, "descriptive message");
await assert.assertElementVisible(locator);
await assert.assertElementNotVisible(locator);
await assert.assertElementAttribute(locator, "aria-checked", "true");
await assert.assertArrayLengthGreaterThan(array, 0);
await assert.assertIsTruthy(value, "descriptive message");
```

API tests use `expect()` from the API fixture:
```javascript
expect(response.status).toBe(200);
```

---

## RULE 11: Feature Availability Guards

When a feature may not be deployed on all environments, use a cached flag:

```javascript
let featureDeployed = null;

// First test — performs DOM check, caches result
test("First test", async ({ rightMenu }) => {
  // ... navigate so the feature element would be in DOM ...
  const available = await rightMenu.featureToggle
    .scrollIntoViewIfNeeded()
    .then(() => rightMenu.featureToggle.waitFor({ state: "visible", timeout: 5000 }))
    .then(() => true)
    .catch(() => false);
  featureDeployed = available;
  test.skip(!available, "Feature not deployed on this environment");
  // ... rest of test ...
});

// Subsequent tests — skip instantly (no wasted navigation)
test("Second test", async ({ ... }) => {
  test.skip(featureDeployed === false, "Feature not deployed on this environment");
  // ... rest of test ...
});
```

Do NOT add guards to tests that verify DEFAULT behavior (feature off). Those should run everywhere.

---

## RULE 12: Locator Strategy

Priority order:
1. POM method (always first choice)
2. `page.getByTestId("specific-testid")`
3. `page.getByRole("button", { name: "Exact Text" })`
4. `page.locator('[data-testid^="prefix-"]').filter({ hasText: "text" }).first()`
5. CSS selector (last resort)

### HeadlessUI Dropdowns

The app uses `data-testid="select-dropdown-button"` for ALL dropdowns. You MUST scope through the parent:

| Dropdown | Scope through |
|----------|--------------|
| Editor model | `rightMenu.modelSelectDropdown` (parent: `model-select-dropdown`) |
| Chat model | `header.chatModelDropdown` (parent: `chat-model-dropdown`) |
| Category | `rightMenu.categoryListBtn` (parent: `assistant-category-select`) |
| SharedWith | `rightMenu.sharedWithListBtn` (parent: `assistant-shared-with-select`) |

WRONG: `page.getByTestId("select-dropdown-button")` — matches all dropdowns.

### Dropdown Click Stability

Use `{ force: true }` when clicking HeadlessUI dropdown options (they re-render during animation):
```javascript
await option.click({ force: true });
```

---

## RULE 13: Waits

NEVER use `page.waitForTimeout()`. Always wait for conditions:

```javascript
await element.waitFor({ state: "visible", timeout: 10000 });
await page.waitForLoadState("domcontentloaded");
await page.waitForLoadState("networkidle");
```

---

## RULE 14: Console Logging

Every test MUST log its outcome:
```javascript
console.log("✅ IXHS-7867: Model selector visible when toggle enabled");
console.log("ℹ️ IXHS-7873: Environment has 7 models — single-model case not applicable");
console.log("⚠️ IXHS-7873: Model selector not visible — skipping option count check");
```

---

## RULE 15: Formatting

- Double quotes: `"text"` not `'text'`
- Semicolons: required
- Indentation: 2 spaces
- Strict equality: `===` not `==`
- `const` over `let` unless reassignment needed
- No unused variables

---

## RULE 16: Individual Test Shape

```javascript
test(
  "IXHS-XXXX: Descriptive title matching Jira",
  { tag: ["@IXHS-NNNN"] },
  async ({ assistantLibrary, header, rightMenu, assert }) => {
    // ARRANGE
    const assistantName = `IXHSXXXX-Desc-${shortId()}`;
    assistantNames.push(assistantName);

    // ACT
    await assistantLibrary.navigateToLibrary();
    await header.createAssistantBtn.waitFor({ state: "visible" });
    await header.createAssistantBtn.click();
    await assistantLibrary.expandAssistantBuilderIfCollapsed();
    const created = await rightMenu.createNewAssistant(
      assistantName, "desc", "instructions", "CX", "Private"
    );

    // ASSERT
    await assert.assertTrue(created, "Assistant should be created");

    // LOG
    console.log("✅ IXHS-XXXX: Description of what passed");
  }
);
```

---

## COMPLETE REFERENCE EXAMPLE

Below is a complete, valid test file demonstrating all rules. Use this as your primary template.

```javascript
/**
 * @module Assistant Builder - Widget Configuration
 *
 * Tests for the widget configuration feature (IXHS-9000).
 * Verifies the widget toggle in the assistant editor and widget rendering in chat.
 *
 * Automation Story: IXHS-9100
 *
 * Test Cases Covered:
 *  - IXHS-9101: Widget hidden by default
 *  - IXHS-9102: Enable widget toggle in editor
 *  - IXHS-9103: Widget visible in chat when toggle enabled
 */
import { test } from "../../../fixtures/base.fixture";

const shortId = () =>
  `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

async function cleanupAssistant(page, name) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const listUrl = `${baseUrl}/api/assistants/v2?endpoint=assistants&order=desc&limit=100`;
  const listResponse = await page.request.get(listUrl);
  if (!listResponse.ok()) {
    return;
  }
  const data = await listResponse.json();
  const match = (data?.data || data || []).find((a) => a.name === name);
  if (!match) {
    return;
  }
  await page.request.delete(`${baseUrl}/api/assistants/v2/${match.id}?endpoint=assistants`);
  console.log(`Cleanup: deleted assistant "${name}"`);
}

let widgetFeatureDeployed = null;

test.describe(
  "Widget Configuration — Default Behaviour",
  { tag: ["@cnxchatRegression", "@feature=widget-config"] },
  () => {
    test.setTimeout(180000);

    const assistantNames = [];

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      for (const name of assistantNames) {
        try {
          await cleanupAssistant(page, name);
        } catch (e) {
          console.log(`Cleanup failed for "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    test(
      "IXHS-9101: Widget hidden by default",
      { tag: ["@IXHS-9100"] },
      async ({ assistantLibrary, header, rightMenu, assert }) => {
        const assistantName = `IXHS9101-NoWidget-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Widget hidden test",
          "Test instructions",
          "CX",
          "Private",
        );
        await assert.assertTrue(created, "Assistant should be created");

        await assistantLibrary.reloadAndSelectAssistant(assistantName);

        // Verify widget is not visible in chat
        const widgetVisible = await header.isChatModelDropdownVisible();
        await assert.assertFalse(widgetVisible, "Widget should not be visible by default");

        console.log("✅ IXHS-9101: Widget correctly hidden by default");
      },
    );
  },
);

test.describe.serial(
  "Widget Configuration — Feature Tests",
  { tag: ["@cnxchatRegression", "@feature=widget-config"] },
  () => {
    test.setTimeout(180000);

    const assistantNames = [];

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      for (const name of assistantNames) {
        try {
          await cleanupAssistant(page, name);
        } catch (e) {
          console.log(`Cleanup failed for "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    test(
      "IXHS-9102: Enable widget toggle in editor",
      { tag: ["@IXHS-9100"] },
      async ({ assistantLibrary, header, rightMenu, assert }) => {
        const assistantName = `IXHS9102-EnableWidget-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        await rightMenu.fillNewAssistantForm(
          assistantName,
          "Enable widget test",
          "Test instructions",
        );
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");

        // Feature guard — check + cache
        const available = await rightMenu.allowModelSwitchingToggle
          .scrollIntoViewIfNeeded()
          .then(() =>
            rightMenu.allowModelSwitchingToggle.waitFor({
              state: "visible",
              timeout: 5000,
            }),
          )
          .then(() => true)
          .catch(() => false);
        widgetFeatureDeployed = available;
        test.skip(!available, "Widget feature not deployed on this environment");

        await assert.assertElementAttribute(
          rightMenu.allowModelSwitchingToggle,
          "aria-checked",
          "false",
        );

        await rightMenu._configureAllowModelSwitching(true);
        await assert.assertElementAttribute(
          rightMenu.allowModelSwitchingToggle,
          "aria-checked",
          "true",
        );

        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();
        const isCreated =
          await rightMenu.isConfirmationBannerDisplayed(assistantName);
        await assert.assertTrue(isCreated, "Assistant should be saved");

        console.log("✅ IXHS-9102: Widget toggle enabled and saved");
      },
    );

    test(
      "IXHS-9103: Widget visible in chat when toggle enabled",
      { tag: ["@IXHS-9100"] },
      async ({ assistantLibrary, header, rightMenu, assert }) => {
        test.skip(
          widgetFeatureDeployed === false,
          "Widget feature not deployed on this environment",
        );

        const assistantName = `IXHS9103-WidgetOn-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "Widget visible test",
          "Test instructions",
          "CX",
          "Private",
          "",
          { allowModelSwitching: true },
        );
        await assert.assertTrue(created, "Assistant should be created");

        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await assert.assertElementVisible(header.chatModelDropdown);

        console.log("✅ IXHS-9103: Widget visible in chat");
      },
    );
  },
);
```

---

## PROHIBITED PATTERNS

1. `new Header(page)` — use fixture injection instead
2. `expect(x).toBe(y)` in UI tests — use `assert.assertEquals(x, y, "msg")`
3. `page.waitForTimeout(N)` — wait for conditions
4. `page.getByTestId("select-dropdown-button")` without parent scope — ambiguous
5. Local helper functions that duplicate POM methods (e.g., `openAssistantForEdit`, `reloadAndSelect`)
6. Hardcoded model names (`"gpt-4o"`) — discover dynamically via `getAvailableModelsInChat()`
7. Unused fixture parameters in destructuring
8. Missing `@cnxchatRegression` tag on describe blocks
9. Missing `@IXHS-NNNN` tag on individual tests
10. Missing JSDoc module header
11. Missing `afterEach` cleanup for created assistants
12. `test.describe.serial` for independent tests that each create their own data
13. Single quotes — use double quotes
14. Missing semicolons

