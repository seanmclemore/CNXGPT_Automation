import { getRandomNumber } from "../../../utils/random-number-helper";
import { test } from "../../../fixtures/base.fixture";

// Original groups
const group1 = ["code.php", "fileName.json", "hello_world.ts", "helloWorld.c", "linked_list.py"];
const group2 = ["Python_Data_Structures_Overview.pptx", "quickSort.js", "technology_impact.pdf"];
const group3 = ["world.cpp", "vs-42.docx", "list.rb"];
const group4 = ["scenario16.txt", "technology_overview.tex", "technology_styles.css"];
const group5 = ["hello_world.csv", "hello_world.tar", "cucumber.xml", "hello_world.xlsx"];
const group6 = ["cucumber-report-html.html", "TracesPageObject.java", "hello_world.csv"];

// Single file (original separate test)
const singleSmoke = "world.cpp";

// Build file -> tags map (merge tags, dedupe files)
const fileTagMap = new Map();

function addFiles(files, tags = []) {
  for (const f of files) {
    if (!fileTagMap.has(f)) {
      fileTagMap.set(f, new Set());
    }
    tags.forEach((t) => fileTagMap.get(f).add(t));
  }
}

// Add groups with their original tags
addFiles(group1);
addFiles(group2);
addFiles(group3, ["@cnxchatRegression"]);
addFiles(group4);
addFiles(group5);
addFiles(group6);

// Merge single smoke file tags
addFiles([singleSmoke], ["@cnxchatSmoke", "@fileUpload", "@cnxchatRegression"]);

// Convert to array of definitions
const fileTests = Array.from(fileTagMap.entries()).map(([file, tagSet]) => ({
  file,
  tags: Array.from(tagSet),
}));

test.describe(
  "TC: assistant builder code interpreter Upload",
  { tag: ["@feature=cnxchat-code-interpreter-file-upload"] },
  () => {
    let uploadCodeInterpreterBtn;
    let assistantName;

    test.beforeEach(async ({ loginPage, rightMenu, header, assistantLibrary }) => {
      const randomNum = getRandomNumber(100000, 999999);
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

    // One test per file
    for (const { file, tags } of fileTests) {
      test(`Code interpreter: Upload file ${file}`, { tag: tags }, async ({ assertionHelper }) => {
        await assertionHelper.uploadAndVerifyFiles([file], assistantName, uploadCodeInterpreterBtn);
      });
    }

    // Keep skipped large batch test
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

    test.skip(
      "Code interpreter: Upload 10 files (batch)",
      { tag: ["@productionSmoke"] },
      async ({ assertionHelper }) => {
        await assertionHelper.uploadAndVerifyFiles(filesToUploadSmokeTest, assistantName, uploadCodeInterpreterBtn);
      }
    );
  }
);
