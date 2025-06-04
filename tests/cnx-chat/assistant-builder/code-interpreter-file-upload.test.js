import { test } from "@playwright/test";
import { PageFactory } from "../../../components/pageFactory";
import { AssertionsHelper } from "../../../utils/assertions-helper";
import { getRandomNumber } from "../../../utils/random-number-helper";

const filesToUploadGroup1 = ["code.php", "fileName.json", "hello_world.ts", "helloWorld.c", "linked_list.py"];

const filesToUploadGroup2 = [
  "list.rb",
  "Python_Data_Structures_Overview.pptx",
  "quickSort.js",
  "technology_impact.pdf",
];

const filesToUploadGroup3 = [
  "world.cpp",
  "vs-42.docx",
  "cucumber-report-html.html",
  "TracesPageObject.java",
  "hello_world.csv",
];

const filesToUploadGroup4 = ["scenario16.txt", "technology_overview.tex", "technology_styles.css"];

const filesToUploadGroup5 = ["hello_world.csv", "hello_world.tar", "cucumber.xml", "hello_world.xlsx"];

const filesToUploadSmokeTest = [
  "world.cpp",
  "vs-42.docx",
  "cucumber-report-html.html",
  "scenario16.txt",
  "technology_overview.tex",
  "technology_styles.css",
  "hello_world.csv",
  "hello_world.tar",
  "cucumber.xml",
  "hello_world.xlsx",
];

test.describe(
  "TC: assistant builder code interpreter Upload",
  { tag: ["@feature=cnxchat-code-interpreter-file-upload"] },
  () => {
    let page;
    let loginPage;
    let rightMenu;
    let factory;
    let assertionsHelper;
    let uploadCodeInterpreterBtn;
    let header;
    let assistantLibrary;
    let randomNum;
    let assistantName;

    test.beforeEach(async ({ page: p }) => {
      page = p;
      factory = new PageFactory(page);
      randomNum = getRandomNumber(100, 1000);
      assistantName = `automation-CodeInterpreter${randomNum}`;
      loginPage = factory.createComponent("login");
      rightMenu = factory.createComponent("rightMenu");
      header = factory.createComponent("header");
      assistantLibrary = factory.createComponent("assistantLibrary");
      assertionsHelper = new AssertionsHelper(page);
      uploadCodeInterpreterBtn = rightMenu.fileUploadCodeInterpreterBtn;
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("yes");

      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");
    });

    test.afterEach(async () => {
      await assistantLibrary.deleteAssistant(assistantName);
      await page.close();
    });

    test("TC: Code interpreter: Upload all files in Group 1", {}, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup1, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload all files in Group 2", {}, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup2, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload all files in Group 3", { tag: ["@cnxchatRegression"] }, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup3, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload all files in Group 4", {}, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup4, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload all files in Group 5", {}, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup5, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload 10 files", { tag: ["@productionSmoke"] }, async () => {
      await assertionsHelper.uploadAndVerifyFiles(filesToUploadSmokeTest, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload single file", { tag: ["@cnxchatSmoke"] }, async () => {
      await assertionsHelper.uploadAndVerifyFiles(["world.cpp"], assistantName, uploadCodeInterpreterBtn);
    });
  }
);
