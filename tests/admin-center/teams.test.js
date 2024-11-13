// @ts-check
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


test.describe('TC: Admin center - Teams module @smoke', async () => {
    let page;
    let adminCenterloginPage;
    let adminCenterTeamPage;
    let factory;
    const teamName = 'AdminTestQA';
    const renameTeam = 'AdminTestTEAM';

    test.beforeEach(async ({ page: p }) => {
        page = p;
        factory = new PageFactory(page);
        adminCenterloginPage = factory.createPage('adminCenterlogin');
        adminCenterTeamPage = factory.createPage('adminCenterTeams');

        // @ts-ignore
        await adminCenterloginPage.navigateToAdminLogin();
    });

    test.afterEach(async () => {
        await page.close();
    });

    test('HGPT 116- Add team', async () => {
        test.setTimeout(2 * 60 * 1000);
        await adminCenterTeamPage.AddTeam(teamName);
        await expect(page.getByText('Team ' + teamName + ' created.')).toBeVisible();
        await page.reload();
        await expect(page.getByText(teamName, { exact: true })).toBeVisible();
        await new Promise(resolve => setTimeout(resolve, 5000));
        console.log("Add team Test Completed");
    });

    test('HGPT 110- Rename team', async () => {
        test.setTimeout(2 * 60 * 1000);
        await adminCenterTeamPage.EditTeam(teamName, renameTeam);
        await expect(page.getByText('Team ' + renameTeam + ' renamed.')).toBeVisible();
        await expect(page.getByText(renameTeam, { exact: true })).toBeVisible();
        console.log("Rename team Test Completed");
    });

    test('HGPT 113- Delete team', async () => {
        test.setTimeout(2 * 60 * 1000);
        await adminCenterTeamPage.DeleteTeam(renameTeam);
        await expect(page.getByText(renameTeam + ' was deleted.')).toBeVisible();
        await expect(page.getByText(renameTeam, { exact: true })).not.toBeVisible();
        console.log("Delete team Test Completed");
    });

    
 
});


