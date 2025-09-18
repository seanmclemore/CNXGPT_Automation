import { getRandomNumber } from "../../../utils/random-number-helper";
import { test } from "../../../fixtures/base.fixture";

const filesToUploadGroup1 = ["code.php", "fileName.json", "hello_world.ts", "helloWorld.c", "linked_list.py"];

const filesToUploadGroup2 = ["Python_Data_Structures_Overview.pptx", "quickSort.js", "technology_impact.pdf"];

const filesToUploadGroup3 = ["world.cpp", "vs-42.docx"];

const filesToUploadGroup4 = ["scenario16.txt", "technology_overview.tex", "technology_styles.css"];

const filesToUploadGroup5 = ["hello_world.csv", "hello_world.tar", "cucumber.xml", "hello_world.xlsx"];
const filesToUploadGroup6 = ["cucumber-report-html.html", "TracesPageObject.java", "hello_world.csv"];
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
    let uploadCodeInterpreterBtn;
    let randomNum;
    let assistantName;

    test.beforeEach(async ({ loginPage, rightMenu, header, assistantLibrary }) => {
      randomNum = getRandomNumber(100, 1000);
      assistantName = `automation-CodeInterpreter${randomNum}`;
      uploadCodeInterpreterBtn = rightMenu.fileUploadCodeInterpreterBtn;
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("yes");

      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");
    });

    test.afterEach(async ({ page, assistantLibrary }) => {
      await assistantLibrary.deleteAssistant(assistantName);
      await page.close();
    });

    test("TC: Code interpreter: Upload all files in Group 1", async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup1, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload all files in Group 2", {}, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup2, assistantName, uploadCodeInterpreterBtn);
    });

    test(
      "TC: Code interpreter: Upload all files in Group 3",
      { tag: ["@cnxchatRegression"] },
      async ({ assertionHelper }) => {
        await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup3, assistantName, uploadCodeInterpreterBtn);
      }
    );

    test("TC: Code interpreter: Upload all files in Group 4", {}, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup4, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload all files in Group 5", {}, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup5, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload all files in Group 6", {}, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadGroup6, assistantName, uploadCodeInterpreterBtn);
    });

    /*
    This test takes more than 2 minutes to execute, and exceeds the timeout limit defined in the config file.
    Increase the limit in the config file and run locally.
    */
    test.skip("TC: Code interpreter: Upload 10 files", { tag: ["@productionSmoke"] }, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(filesToUploadSmokeTest, assistantName, uploadCodeInterpreterBtn);
    });

    test("TC: Code interpreter: Upload single file", { tag: ["@cnxchatSmoke"] }, async ({ assertionHelper }) => {
      await assertionHelper.uploadAndVerifyFiles(["world.cpp"], assistantName, uploadCodeInterpreterBtn);
    });
  }
);
