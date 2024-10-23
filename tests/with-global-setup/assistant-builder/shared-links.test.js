/**
 * @module Sharedlinks
 * 
 * This module tests the shared links carries the same conversation as in chat window.
 * 
 * The test suite includes:
 * 
 * 1. **Setup**: Initializes a session and page components before each test.
 * 
 * 2. **Test Cases Covered**:
 *    - **Sharedlinks**: checks the same conversation in left side panel, settings and export/share menu 
 *       as initiated by existing assitant.
 * 
 * @author Lalitha
 */

import { test,expect} from '@playwright/test';
import { Assertions } from '../../../utils/assertions';
import {PageFactory} from '../../../components/pageFactory';


test.describe('Shared Links', () => {
    let loginPage;
    let assert;
    let header;
    let prompt;
    let page;
    let chatWindow;
    let leftSideMenu;   
    let factory;

    test.beforeEach(async ({ page: p }) => {
        page = p;
        factory = new PageFactory(page);
        loginPage = factory.createComponent('login');
        leftSideMenu = factory.createComponent('leftMenu');  
        prompt = factory.createComponent('prompt'); 
        chatWindow = factory.createComponent('chatWindow');   
        header = factory.createComponent('header');      
        assert = new Assertions(page);    
        
        await loginPage.navigateToLogin();
        await loginPage.tryClickSignInButton();
    });

    test.afterEach(async () => {
        await page.close();
    });

    test.only('TC-122-Shared Links through left panel', async () => {
        // console.log('Running test for:', assistant);
        const promptMessage = 'Can you tell me a fun fact?';
        await leftSideMenu.newChatWindow();
        test.setTimeout( 60 * 1000);
        await header.selectAssistant("SmartDev");
        await prompt.enterTextInTextarea(promptMessage);
        test.setTimeout(1 * 60 * 1000);
        const chatResponse = await chatWindow.captureResponse(promptMessage);
        console.log(chatResponse);
        test.setTimeout(1 * 60 * 1000);
        await leftSideMenu.leftPanelShareLink();
        test.setTimeout(2 * 60 * 1000);
        const linkResponse = await leftSideMenu.sharedLinkSteps(promptMessage);              
        console.log(linkResponse);
        if(await expect(chatResponse).toContain(linkResponse))
            {
                console.log("The content matches")
            } else {
                console.log("The content does not match")
            }
    });


    test('TC-123-Shared Links through Export Menu', async () => {

        const promptMessage = 'Can you tell me a fun fact?';
        await leftSideMenu.newChatWindow();
        await header.selectAssistant("SmartDev");
        await prompt.enterTextInTextarea(promptMessage);
        test.setTimeout(1 * 60 * 1000);
        const chatResponse = await chatWindow.captureResponse(promptMessage);
        console.log(chatResponse);
        test.setTimeout(1 * 60 * 1000);        
        await leftSideMenu.headerShareLink();
        test.setTimeout(2 * 60 * 1000);       
        const linkResponse = await leftSideMenu.sharedLinkSteps();       
        console.log(linkResponse);
        if(await expect(chatResponse).toContain(linkResponse))
            {
                console.log("The content matches")
            } else {
                console.log("The content does not match")
            }
    });

    test('TC-119,120-Shared Links through Profile settings', async () => {
        const promptMessage = 'Can you tell me a fun fact?';
        await leftSideMenu.newChatWindow();
        await header.selectAssistant("SmartDev");
        await prompt.enterTextInTextarea(promptMessage);
        test.setTimeout(1* 60 * 1000);
        const chatResponse = await chatWindow.captureResponse(promptMessage);
        console.log(chatResponse);
        test.setTimeout(2 *60 * 1000);
        const linkResponse = await leftSideMenu.profileSharedLinkSteps();        
        console.log(linkResponse);
        test.setTimeout(2 * 60 * 1000);
        if(await expect(chatResponse).toContain(linkResponse))
        {
            console.log("The content matches")
        } else {
            console.log("The content does not match")
        }
    });

});
