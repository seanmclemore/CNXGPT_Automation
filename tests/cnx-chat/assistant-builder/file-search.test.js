import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";

const filesToUploadGroup1 = ["code.php", "fileName.json", "hello_world.ts", "helloWorld.c", "linked_list.py"];

const filesToUploadGroup2 = [
  "list.rb",
  "Python_Data_Structures_Overview.pptx",
  "quickSort.js",
  "README.md",
  "technology_impact.pdf",
];

const filesToUploadGroup3 = ["world.cpp", "vs-42.docx", "cucumber-report-html.html", "TracesPageObject.java"];

const filesToUploadGroup4 = ["scenario16.txt", "technology_overview.tex", "technology_styles.css"];

test.describe(
  "TC: assistant builder-Code interpreter file upload",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression"] },
  () => {
    let uploadFileSearchBtn;
    let randomNum;
    let assistantName;

    test.beforeEach(async ({ loginPage, rightMenu, header, assistantLibrary }) => {
      randomNum = getRandomNumber(100, 1000);
      assistantName = `automation-CodeInterpreter${randomNum}`;
      uploadFileSearchBtn = rightMenu.fileSearchuploadBtn;
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");
    });

    test.afterEach(async ({ page, assistantLibrary }) => {
      console.log("Refreshing page:::");
      await page.waitForTimeout(3000);
      await page.reload();
      await assistantLibrary.deleteAssistant(assistantName);
      console.log("Assistant deleted");
      await page.close();
    });

    test("TC: Upload all files in Group 1 and verify", { tag: ["@productionSmoke"] }, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup1, assistantName, uploadFileSearchBtn);
    });

    test("TC: Upload all files in Group 2 and verify", {}, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup2, assistantName, uploadFileSearchBtn);
    });

    test("TC: Upload all files in Group 3 and verify", {}, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup3, assistantName, uploadFileSearchBtn);
    });

    test("TC: Upload all files in Group 4 and verify", {}, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup4, assistantName, uploadFileSearchBtn);
    });

    test("File search: Upload single file", { tag: ["@cnxchatSmoke"] }, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(["world.cpp"], assistantName, uploadFileSearchBtn);
    });
  }
);
