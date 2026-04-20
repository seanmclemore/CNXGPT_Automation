# AdminCenter Access Control (Part 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Automate 4 Admin Center access control test scenarios (IXHS-2870, IXHS-3064, IXHS-3067, IXHS-3069) covering edit admin and bulk role removal flows.

**Architecture:** Extend the existing `AccessControlPage` POM with edit and bulk-removal methods, then create two new test spec files following established serial-mode, fixture-based patterns. All tests use `admin-center.fixture`, clean up via `afterEach`, and are tagged `@feature=access-control` + `@adminCenterRegression`.

**Tech Stack:** Playwright Test, Node.js/ESM, custom admin-center.fixture, Assertions utility, FontAwesome icon selectors, XPath row locators.

---

## File Structure

| Action   | File                                                                           | Responsibility                                   |
|----------|--------------------------------------------------------------------------------|--------------------------------------------------|
| Modify   | `pages/admin-center/access-control-page.js`                                   | Add edit-by-email, edit-modal confirm/cancel, bulk-checkbox, bulk-remove methods |
| Create   | `tests/admin-app/Access Control/access-control-edit.test.js`                  | IXHS-3064, IXHS-3067, IXHS-3069 (edit modal)   |
| Create   | `tests/admin-app/Access Control/access-control-bulk-removal.test.js`          | IXHS-2870 (bulk role removal)                    |

---

### Task 1: Extend AccessControlPage POM with Edit & Bulk Methods

**Files:**
- Modify: `pages/admin-center/access-control-page.js`

- [ ] **Step 1: Add edit and bulk methods to the POM**

Add these methods to `AccessControlPage` after `deleteAdminByEmail`:

```javascript
/**
 * Clicks the edit (pencil) button for a given admin row.
 * @param {string} email
 */
async clickEditByEmail(email) {
  const editButtonSelector = `//div[contains(@class,"divTableRow")]//div[text()="${email}"]/following-sibling::div//i[contains(@class,"fa-pen")]`;
  const editButton = await this.page.waitForSelector(editButtonSelector, { state: "visible", timeout: 15000 });
  await editButton.click();
  console.log(`Clicked edit for admin: ${email}`);
}

/**
 * Returns true if the edit modal confirm button is visible.
 */
async isEditModalVisible() {
  const confirmBtn = this.page.locator('//button[contains(@data-testid, "modal-access-control-confirm-button")]');
  try {
    await confirmBtn.waitFor({ state: "visible", timeout: 5000 });
    return await confirmBtn.isVisible();
  } catch {
    return false;
  }
}

/**
 * Clicks the Confirm button in the edit modal.
 */
async confirmEditModal() {
  const confirmBtn = this.page.locator('//button[contains(@data-testid, "modal-access-control-confirm-button")]');
  await confirmBtn.waitFor({ state: "visible", timeout: 10000 });
  await confirmBtn.click();
  console.log("Clicked Confirm in edit modal");
}

/**
 * Clicks the Cancel button in the edit modal (reuses add-modal cancel data-testid).
 */
async cancelEditModal() {
  const cancelBtn = this.page.locator('//button[contains(@data-testid, "modal-access-control-cancel-button")]');
  await cancelBtn.waitFor({ state: "visible", timeout: 10000 });
  await cancelBtn.click();
  console.log("Clicked Cancel in edit modal");
}

/**
 * Selects the checkbox in the row for a given admin email.
 * @param {string} email
 */
async selectRowCheckboxByEmail(email) {
  const checkboxSelector = `//div[contains(@class,"divTableRow")]//div[text()="${email}"]/preceding-sibling::div//input[@type="checkbox"]`;
  const checkbox = await this.page.waitForSelector(checkboxSelector, { state: "visible", timeout: 15000 });
  await checkbox.click();
  console.log(`Selected checkbox for admin: ${email}`);
}

/**
 * Clicks the bulk-remove action button (visible after row checkboxes are selected).
 */
async clickBulkRemoveBtn() {
  const bulkRemoveBtn = this.page
    .locator('[data-testid="bulk-remove-button"]')
    .or(this.page.locator('button:has-text("Remove All Selected")'));
  await bulkRemoveBtn.waitFor({ state: "visible", timeout: 10000 });
  await bulkRemoveBtn.click();
  console.log("Clicked Bulk Remove button");
}

/**
 * Confirms the bulk-removal confirmation modal.
 */
async confirmBulkRemoval() {
  const confirmBtn = this.page.locator('[data-test-id="modal-confirmation-confirm-button"]');
  await confirmBtn.waitFor({ state: "visible", timeout: 10000 });
  await confirmBtn.click();
  console.log("Confirmed bulk removal");
}

/**
 * Selects multiple admin rows by email and bulk-removes them.
 * @param {string[]} emails
 */
async bulkRemoveAdminsByEmail(emails) {
  for (const email of emails) {
    await this.selectRowCheckboxByEmail(email);
  }
  await this.clickBulkRemoveBtn();
  await this.confirmBulkRemoval();
  for (const email of emails) {
    await this.page.waitForSelector(`text=${email}`, { state: "detached", timeout: 15000 });
    console.log(`Bulk removed admin: ${email}`);
  }
}
```

- [ ] **Step 2: Verify no syntax errors**

```bash
node --input-type=module < pages/admin-center/access-control-page.js
```
Expected: No errors (the file is ESM; if it errors on missing imports that's fine—just confirms parsing works).

- [ ] **Step 3: Commit POM changes**

```bash
git add pages/admin-center/access-control-page.js
git commit -m "feat: add edit and bulk-removal methods to AccessControlPage POM (IXHS-6413)"
```

---

### Task 2: Create Edit Admin Test File

**Files:**
- Create: `tests/admin-app/Access Control/access-control-edit.test.js`

- [ ] **Step 1: Create the test file**

```javascript
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Access Control - Edit Admins",
  { tag: ["@feature=access-control", "@adminCenterRegression"] },
  () => {
    test.describe.configure({ mode: "serial" });

    const generateEmail = (prefix) => `${prefix}.${Date.now()}@concentrix.com`;

    let createdEmail = null;
    let createdAdminType = null;

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
    });

    test.afterEach(async ({ accessControlPage }) => {
      if (!createdEmail) return;
      try {
        if (createdAdminType === "org") {
          await accessControlPage.orgAdminTab.click();
        }
        await accessControlPage.deleteAdminByEmail(createdEmail);
        console.log(`Cleanup: deleted admin "${createdEmail}"`);
      } catch (e) {
        console.warn(`Cleanup failed for "${createdEmail}": ${e.message}`);
      } finally {
        createdEmail = null;
        createdAdminType = null;
      }
    });

    test(
      "IXHS-3064: Edit a super admin user with Confirm button",
      { tag: ["@IXHS-6413"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create a super admin to edit
        createdEmail = generateEmail("edit-super");
        createdAdminType = "super";
        await accessControlPage.addNewAdmin(createdEmail, "super");
        const exists = await accessControlPage.verifyEmailExists(createdEmail);
        await assert.assertIsTruthy(exists, "Super admin should be created before editing");

        // ACT - open edit modal and confirm
        await accessControlPage.clickEditByEmail(createdEmail);
        const isModalVisible = await accessControlPage.isEditModalVisible();
        await assert.assertTrue(isModalVisible, "Edit modal should open after clicking edit");
        await accessControlPage.confirmEditModal();

        // ASSERT - admin still exists after confirm
        const stillExists = await accessControlPage.verifyEmailExists(createdEmail);
        await assert.assertIsTruthy(stillExists, "Super admin should still exist after confirming edit");
        console.log("✅ IXHS-3064: Edit super admin with Confirm verified");
      }
    );

    test(
      "IXHS-3067: Edit a org admin user",
      { tag: ["@IXHS-6413"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create an org admin to edit
        createdEmail = generateEmail("edit-org");
        createdAdminType = "org";
        await accessControlPage.orgAdminTab.click();
        await accessControlPage.addNewAdmin(createdEmail, "org");
        const exists = await accessControlPage.verifyEmailExists(createdEmail);
        await assert.assertIsTruthy(exists, "Org admin should be created before editing");

        // ACT - open edit modal and confirm
        await accessControlPage.clickEditByEmail(createdEmail);
        const isModalVisible = await accessControlPage.isEditModalVisible();
        await assert.assertTrue(isModalVisible, "Edit modal should open after clicking edit");
        await accessControlPage.confirmEditModal();

        // ASSERT - org admin still exists after edit
        const stillExists = await accessControlPage.verifyEmailExists(createdEmail);
        await assert.assertIsTruthy(stillExists, "Org admin should still exist after confirming edit");
        console.log("✅ IXHS-3067: Edit org admin verified");
      }
    );

    test(
      "IXHS-3069: Edit a super admin user with Cancel button",
      { tag: ["@IXHS-6413"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create a super admin to edit-and-cancel
        createdEmail = generateEmail("cancel-edit-super");
        createdAdminType = "super";
        await accessControlPage.addNewAdmin(createdEmail, "super");
        const exists = await accessControlPage.verifyEmailExists(createdEmail);
        await assert.assertIsTruthy(exists, "Super admin should be created before editing");

        // ACT - open edit modal and cancel
        await accessControlPage.clickEditByEmail(createdEmail);
        const isModalVisible = await accessControlPage.isEditModalVisible();
        await assert.assertTrue(isModalVisible, "Edit modal should open after clicking edit");
        await accessControlPage.cancelEditModal();

        // ASSERT - admin is unchanged after cancel
        const stillExists = await accessControlPage.verifyEmailExists(createdEmail);
        await assert.assertIsTruthy(stillExists, "Super admin should be unchanged after cancelling edit");
        console.log("✅ IXHS-3069: Edit super admin with Cancel verified");
      }
    );
  }
);
```

- [ ] **Step 2: Run test (dry-run / syntax check)**

```bash
npx playwright test "tests/admin-app/Access Control/access-control-edit.test.js" --list
```
Expected: 3 tests listed.

- [ ] **Step 3: Commit**

```bash
git add "tests/admin-app/Access Control/access-control-edit.test.js"
git commit -m "feat: add edit admin E2E tests IXHS-3064, IXHS-3067, IXHS-3069 (IXHS-6413)"
```

---

### Task 3: Create Bulk Removal Test File

**Files:**
- Create: `tests/admin-app/Access Control/access-control-bulk-removal.test.js`

- [ ] **Step 1: Create the test file**

```javascript
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Access Control - Bulk User Roles Removal",
  { tag: ["@feature=access-control", "@adminCenterRegression"] },
  () => {
    test.describe.configure({ mode: "serial" });

    const generateEmail = (prefix) => `${prefix}.${Date.now()}@concentrix.com`;

    let createdEmails = [];

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link", "Access Control");
    });

    test.afterEach(async ({ accessControlPage }) => {
      for (const email of createdEmails) {
        try {
          await accessControlPage.deleteAdminByEmail(email);
          console.log(`Cleanup: deleted admin "${email}"`);
        } catch (e) {
          console.warn(`Cleanup: "${email}" may already be removed — ${e.message}`);
        }
      }
      createdEmails = [];
    });

    test(
      "IXHS-2870: Allow Bulk User Roles removal for Super Admin",
      { tag: ["@IXHS-6413"] },
      async ({ assert, accessControlPage }) => {
        // ARRANGE - create 2 super admins
        const email1 = generateEmail("bulk-super-a");
        const email2 = generateEmail("bulk-super-b");
        createdEmails = [email1, email2];

        await accessControlPage.addNewAdmin(email1, "super");
        await accessControlPage.verifyEmailExists(email1);
        console.log(`Created super admin: ${email1}`);

        await accessControlPage.addNewAdmin(email2, "super");
        await accessControlPage.verifyEmailExists(email2);
        console.log(`Created super admin: ${email2}`);

        // ACT - select both rows and bulk remove
        await accessControlPage.bulkRemoveAdminsByEmail([email1, email2]);

        // ASSERT - both admins are no longer visible in the table
        const email1Visible = await accessControlPage.page
          .locator(`.divTableCell:has-text("${email1}")`)
          .isVisible()
          .catch(() => false);
        const email2Visible = await accessControlPage.page
          .locator(`.divTableCell:has-text("${email2}")`)
          .isVisible()
          .catch(() => false);

        await assert.assertFalse(email1Visible, `${email1} should not be visible after bulk removal`);
        await assert.assertFalse(email2Visible, `${email2} should not be visible after bulk removal`);

        createdEmails = []; // already removed — skip afterEach cleanup
        console.log("✅ IXHS-2870: Bulk User Roles removal verified");
      }
    );
  }
);
```

- [ ] **Step 2: Run test list (dry-run)**

```bash
npx playwright test "tests/admin-app/Access Control/access-control-bulk-removal.test.js" --list
```
Expected: 1 test listed.

- [ ] **Step 3: Commit**

```bash
git add "tests/admin-app/Access Control/access-control-bulk-removal.test.js"
git commit -m "feat: add bulk role removal E2E test IXHS-2870 (IXHS-6413)"
```

---

### Task 4: Run Full Suite Against QA

- [ ] **Step 1: Run all 4 new tests against QA**

```bash
npx playwright test --grep "IXHS-3064|IXHS-3067|IXHS-3069|IXHS-2870" --project=chrome
```
Expected: 4 tests pass.

- [ ] **Step 2: If selectors fail — inspect via Playwright inspector**

```bash
PWDEBUG=1 npx playwright test "tests/admin-app/Access Control/access-control-edit.test.js" --project=chrome
```
Use the inspector to verify actual icon classes (`fa-pen`, `fa-pencil`, etc.) and data-testids for the edit modal confirm/cancel buttons and bulk-remove button.

- [ ] **Step 3: Final commit after verified runs**

```bash
git add .
git commit -m "chore: verified IXHS-6413 access control tests pass on QA"
```

---

## Notes on Selector Verification

The following selectors are best guesses based on existing patterns and **must be verified against the live QA UI**:

| Selector | Used For | Pattern Source |
|----------|----------|----------------|
| `//i[contains(@class,"fa-pen")]` | Edit button | Same pattern as `fa-solid fa-trash icon-small` for delete |
| `modal-access-control-confirm-button` | Edit modal confirm | Mirrors `modal-access-control-cancel-button` used in add flow |
| `//input[@type="checkbox"]` in row | Bulk select | Standard checkbox pattern |
| `bulk-remove-button` data-testid | Bulk remove action | Common admin UI pattern |

If any selector is wrong, use `PWDEBUG=1` to inspect and update the POM method accordingly before committing.
