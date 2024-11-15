/**
 * @module Admin Center - Team
 * 
 * This module includes test cases of Add , Rename and Delete team 
 * 
 * The test suite includes:
 * 
 * 1. **Setup**: Initializes a session, pages and components before each test.
 * 
 * 2. **Test Cases Covered**:
 *    - **Team**: checks whether user is able to add , rename and delete team functionalities 
 * 
 * @author Lalitha
 */

import { test, expect } from '@playwright/test';
import { PageFactory } from '../../components/pageFactory';
import { Assertions } from "../../utils/assertions";


test.describe('Admin center - Teams module @smoke', async () => {
    let page;
    let adminCenterloginPage;
    let adminCenterTeamPage;
    let factory; 
    let assert;  
    const randomNum = Math.floor(Math.random() * 1000);
    const teamName = `QA-NewTeam${randomNum}`;
    const renameTeam = 'AdminTestTEAM';
    

    test.beforeEach(async ({ page: p }) => {
        page = p;
        factory = new PageFactory(page);
        adminCenterloginPage = factory.createPage('adminCenterlogin');
        adminCenterTeamPage = factory.createPage('adminCenterTeams');
        assert = new Assertions(page);
        
        await adminCenterloginPage.navigateToAdminLogin();
        
    //     // TC -'HGPT 116- Add team' 
         await adminCenterTeamPage.addTeam(teamName);        
         const teamVerify = page.locator('text=Team ' + teamName + ' created.');
         await assert.assertElementVisible(teamVerify);       
         await page.reload();
         const teamIsVisible = page.getByText(teamName, { exact: true });
         await assert.assertElementVisible(teamIsVisible);       
         await new Promise(resolve => setTimeout(resolve, 5000));       

    });

    test.afterEach(async () => {
        await adminCenterTeamPage.deleteTeam(renameTeam);
         const deleteVerify = page.getByText(renameTeam + ' was deleted.'); 
         await assert.assertElementVisible(deleteVerify);      
         const teamNotVisible = page.getByText(renameTeam, { exact: true });
         await assert.assertElementNotVisible(teamNotVisible);        
         await page.close();
    });

    test('HGPT 110- Rename team', async () => {              
        await adminCenterTeamPage.editTeam(teamName, renameTeam);
        const teamRenameVerify = page.getByText('Team ' + renameTeam + ' renamed.'); 
        await assert.assertElementVisible(teamRenameVerify);       
        const teamRenameIsVisible = page.getByText(renameTeam, { exact: true }); 
        await assert.assertElementVisible(teamRenameIsVisible);       
        
    });
 
});
