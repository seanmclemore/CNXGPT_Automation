import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";

// File groups
const group1 = ["hello_world.php", "small_object.json", "list.rb"];
const group2 = ["Python_Data_Structures_Overview.pptx", "quickSort.js", "README.md", "technology_impact.pdf"];
const group3 = ["vs-42.docx", "cucumber-report-html.html", "TracesPageObject.java"];
const group4 = ["scenario16.txt", "technology_overview.tex", "technology_styles.css"];
const singleSmoke = ["world.cpp"];

const fileTests = [
  ...group1.map((f) => ({ file: f, tags: ["@productionSmoke", "@fileUpload"] })),
  ...group2.map((f) => ({ file: f, tags: ["@fileUpload"] })),
  ...group3.map((f) => ({ file: f, tags: ["@fileUpload"] })),
  ...group4.map((f) => ({ file: f, tags: ["@fileUpload"] })),
  ...singleSmoke.map((f) => ({ file: f, tags: ["@cnxchatSmoke"] })),
];

test.describe(
  "TC: assistant builder-Code interpreter file upload",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression"] },
  () => {
    let uploadFileSearchBtn;
    let assistantName;

    test.beforeEach(async ({ loginPage, rightMenu, header, assistantLibrary }) => {
      const randomNum = getRandomNumber(100000, 999999);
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
      await page.waitForTimeout(3000);
      await page.reload();
      await assistantLibrary.deleteAssistant(assistantName);
      await page.close();
    });

    for (const { file, tags } of fileTests) {
      test(`Upload and verify file: ${file}`, { tag: tags }, async ({ assertionHelper }) => {
        await assertionHelper.uploadAndVerifyFiles([file], assistantName, uploadFileSearchBtn);
      });
    }
  }
);
