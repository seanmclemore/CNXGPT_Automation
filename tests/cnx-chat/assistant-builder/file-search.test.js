import { test } from "@playwright/test";
import { PageFactory } from "../../../components/pageFactory";
import { AssertionsHelper } from "../../../utils/assertions-helper";

const randomNum = Math.floor(Math.random() * 1000);
const assistantName = `automation-FileSearch${randomNum}`;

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
    let page;
    let loginPage;
    let rightMenu;
    let factory;
    let assertionsHelper;
    let uploadFileSearchBtn;

    test.beforeEach(async ({ page: p }) => {
      page = p;
      factory = new PageFactory(page);
      loginPage = factory.createComponent("login");
      rightMenu = factory.createComponent("rightMenu");
      uploadFileSearchBtn = rightMenu.fileSearchuploadBtn;
      assertionsHelper = new AssertionsHelper(page);
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");
    });

    test.afterEach(async () => {
      await page.waitForTimeout(3000);
      await rightMenu.clickDeleteButton(assistantName);
      console.log("Assistant deleted");
      await page.close();
    });

    test("TC: Upload all files in Group 1 and verify", { tag: ["@productionSmoke"] }, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup1, assistantName, uploadFileSearchBtn);
    });

    test("TC: Upload all files in Group 2 and verify", {}, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup2, assistantName, uploadFileSearchBtn);
    });

    test("TC: Upload all files in Group 3 and verify", {}, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup3, assistantName, uploadFileSearchBtn);
    });

    test("TC: Upload all files in Group 4 and verify", {}, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup4, assistantName, uploadFileSearchBtn);
    });

    test("File search: Upload single file", { tag: ["@cnxchatSmoke"] }, async () => {
      await assertionsHelper.uploadAndVerifyFiles(["world.cpp"], assistantName, uploadFileSearchBtn);
    });
  }
);
