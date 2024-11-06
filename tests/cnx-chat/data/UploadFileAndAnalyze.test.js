//@ts-check
/**
 * @module Data - Chat with Files
 * 
 * This module tests the generate code using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **Chat with files: Attach .csv file and ask to analyze it**: - Test Case 
 * **Chat with files: Attach .py file and ask to analyze it** - Test Case HGPT-344
 * **Chat with files: Attach .docx file and ask to analyze it** - Test Case 
 * **Chat with files: Attach .html file and ask to analyze it** - test Case 
 * **Chat with files: Attach image file and ask to analyze it** - Test Case 
 * **Chat with files: Attach .java file and ask to analyze it** - Test Case 
 * **Chat with files: Attach .json file and ask to analyze it** - Test Case 
 * **Chat with files: Attach .pdf file and ask to analyze it ** - Test Case
 * **Chat with files: Attach .xlsx file and ask to analyze it** - Test Case
 * **Chat with files: Attach .xml file and ask to analyze it** - Test Case
 * **Chat with files: Attach .zip file and ask to analyze it** - Test Case
 * @author Sumit Agrawal
 */

import { test, expect } from '@playwright/test';
import { Assertions } from '../../../utils/assertions';
import { join, resolve } from 'path';
import { readFileSync } from 'fs';
import { PageFactory } from '../../../components/pageFactory';

const assistantsFilePath = join(__dirname, '../../../test-data/assistants.json');

const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe('Data @regression', () => {
    let loginPage;
    let assert;
    let header;
    let prompt;
    let chatWindow;
    let page;
    let factory;

    test.beforeEach(async ({ page: p }) => {
        page = p;
        factory = new PageFactory(page)
        header = factory.createComponent('header');
        prompt = factory.createComponent('prompt');
        loginPage = factory.createComponent('login');
        chatWindow = factory.createComponent('chatWindow');
        assert = new Assertions(page);
        // @ts-ignore
        await loginPage.navigateToLogin();
         // @ts-ignore
        await loginPage.tryClickSignInButton();
    });

    test.afterEach(async () => {
        await page.close();
    });

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .csv file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/customer_information.csv');
            const code = "Read and analyse the data in the attached csv file";
            console.log(filePath);
            const searchText = /name|age|email/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .py file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/linked_list.py');
            const code = "Read and analyse the data in the attached .py file";
            console.log(filePath);
            const searchText = /Linked List|python/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .cpp file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/world.cpp');
            const code = "Read and analyse the data in the attached .cpp file";
            console.log(filePath);
            const searchText = /name|age|email/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .docx file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/Developing_a_Growth_Mindset.docx');
            const code = "Read and analyse the data in the attached .docx file";
            console.log(filePath);
            const searchText = /./i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .html file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/cucumber-report-html.html');
            const code = "Read and analyse the data in the attached .html file";
            console.log(filePath);
            const searchText = /name|age|email/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach image file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/istockphoto.jpg');
            const code = "Read and analyse the data in the attached .jpg file";
            console.log(filePath);
            const searchText = /name|age|email/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .java file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/TracesPageObject.java');
            const code = "Read and analyse the data in the attached .java file";
            console.log(filePath);
            const searchText = /page object|Selenium|Java code/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .json file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/user_details.json');
            const code = "Read and analyse the data in the attached .json file";
            console.log(filePath);
            const searchText = /name|age|location|address|city/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .pdf file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/technology_impact.pdf');
            const code = "Read and extract the data from the attached PDF file";
            console.log(filePath);
            const searchText = / impact of technology|Access to Information/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .php file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/code.php');
            const code = "Read and extract the data in the attached php file";
            console.log(filePath);
            const searchText = /MySQL database|servername|mysqli library/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .xlsx file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/AICOP_timebooking.xlsx');
            const code = "Read and analyse the data in the attached xlsx file";
            console.log(filePath);
            const searchText = /Employee Name|Daily work hours/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .xml file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/cucumber.xml');
            const code = "Read and analyse the data in the attached xml file";
            console.log(filePath);
            const searchText = /name|age|email/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })

    assistants.forEach(assistant => {
        test(`Chat with files: Attach .zip file and ask to analyze it ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const filePath = resolve(__dirname, '../../../test-data/htmlReport.zip');
            const code = "Read and analyse the data in the attached zip file";
            console.log(filePath);
            const searchText = /Playwright Test Report|content in the HTML report/i;
            await header.selectAssistant(assistant);
            await chatWindow.uploadFileOnChat(filePath);
            await page.waitForTimeout(3000);
            await prompt.enterTextInTextarea(code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant, searchText);
            assert.assertMatchesRegex(actualText,searchText, `Search text doesn't match for ${assistant}`);
        });
    })
});