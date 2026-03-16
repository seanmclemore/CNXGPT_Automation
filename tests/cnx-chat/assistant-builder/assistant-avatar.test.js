/**
 * @module Assistant Avatar Image
 *
 * IXHS-2879: Verify user is able to upload avatar image for an existing assistant
 * IXHS-2880: Verify user is able to edit avatar image for an existing assistant
 */
import { test } from "../../../fixtures/base.fixture";
import path from "path";

const AVATAR_IMAGE_PATH = path.resolve("test-data/img.png");
const AVATAR_EDIT_IMAGE_PATH = path.resolve("test-data/naturephoto.jpg");

let assistantName;

test.describe(
  "Assistant Avatar Image",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@IXHS-6473"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test.afterEach(async ({ assistantLibrary }) => {
      if (assistantName) {
        await assistantLibrary.deleteAssistant(assistantName);
      }
    });

    test(
      "IXHS-2879: Verify user is able to upload avatar image for an existing assistant",
      {},
      async ({ assistantLibrary, rightMenu, assert }) => {
        assistantName = `AvatarTest-${Date.now()}`;

        // Create a new assistant that the test user owns
        await rightMenu.openCreateAssistantForm();
        await rightMenu.fillAndSubmitAssistantForm({
          name: assistantName,
          description: "Avatar test assistant",
          instructions: "You are a helpful assistant",
        });
        console.log("Created test assistant for avatar upload");

        // Open the edit form via the library card menu
        await assistantLibrary.editAssistantFromLibrary(assistantName);

        // Upload an avatar image
        await rightMenu.uploadAvatarImage(AVATAR_IMAGE_PATH);

        // Save and verify success
        await rightMenu.saveBtn.waitFor({ state: "visible" });
        await rightMenu.saveBtn.click();

        const successAlert = rightMenu.alertMsg;
        await successAlert.waitFor({ state: "visible", timeout: 30000 });
        const alertText = await successAlert.textContent();
        await assert.assertTextToContain(
          alertText.toLowerCase(),
          "success",
          "Expected success alert after avatar upload"
        );
        console.log("Confirmed: avatar image uploaded successfully for existing assistant");
      }
    );

    test(
      "IXHS-2880: Verify user is able to edit avatar image for an existing assistant",
      {},
      async ({ assistantLibrary, rightMenu, assert }) => {
        assistantName = `AvatarEdit-${Date.now()}`;

        // Create a new assistant that the test user owns
        await rightMenu.openCreateAssistantForm();
        await rightMenu.fillAndSubmitAssistantForm({
          name: assistantName,
          description: "Avatar edit test",
          instructions: "You are a helpful assistant",
        });
        console.log("Created test assistant for avatar edit");

        // Open the edit form via the library card menu
        await assistantLibrary.editAssistantFromLibrary(assistantName);

        // Upload initial avatar
        await rightMenu.uploadAvatarImage(AVATAR_IMAGE_PATH);
        console.log("Uploaded initial avatar image");

        // Replace with a different avatar
        await rightMenu.uploadAvatarImage(AVATAR_EDIT_IMAGE_PATH);
        console.log("Uploaded replacement avatar image");

        // Save and verify success
        await rightMenu.saveBtn.waitFor({ state: "visible" });
        await rightMenu.saveBtn.click();

        const successAlert = rightMenu.alertMsg;
        await successAlert.waitFor({ state: "visible", timeout: 30000 });
        const alertText = await successAlert.textContent();
        await assert.assertTextToContain(
          alertText.toLowerCase(),
          "success",
          "Expected success alert after avatar edit"
        );
        console.log("Confirmed: avatar image edited successfully for existing assistant");
      }
    );
  }
);
